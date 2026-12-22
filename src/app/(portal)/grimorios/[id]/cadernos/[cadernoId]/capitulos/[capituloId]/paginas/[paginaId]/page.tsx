import Link from "next/link";
import ArcanaBreadcrumbs from "../../../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../../lib/supabase/server";
import EditorPaginaForm from "../../../../../../../editor-pagina-form";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
    paginaId: string;
  }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditorPagina({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId, paginaId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId, capituloId, paginaId].every(
    (value) => uuidPattern.test(value)
  )) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: caderno } = await supabase
    .from("notebooks")
    .select("id, title")
    .eq("id", cadernoId)
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!caderno) notFound();

  const { data: capitulo } = await supabase
    .from("chapters")
    .select("id, title")
    .eq("id", capituloId)
    .eq("notebook_id", cadernoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!capitulo) notFound();

  const { data: pagina, error } = await supabase
    .from("pages")
    .select("id, title, content, updated_at")
    .eq("id", paginaId)
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Não foi possível carregar a página.");
  }

  if (!pagina) notFound();

  const base =
    `/grimorios/${id}/cadernos/${cadernoId}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-page-editor">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          {
            label: caderno.title,
            href: `/grimorios/${id}/cadernos/${cadernoId}`,
          },
          {
            label: capitulo.title,
            href: base,
          },
          { label: pagina.title },
        ]}
      />
      <p>
        <Link href={base} className="arcana-back-link">Voltar ao capítulo</Link>
      </p>

      <section className="portal-panel">
        <h1>Editor de página</h1>
        <p>Capítulo: {capitulo.title}</p>

        {estado === "salvo" && (
          <p role="status" className="auth-success">
            Página salva com sucesso.
          </p>
        )}

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Verifique o título e o tamanho do conteúdo.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar a página.
          </p>
        )}

        <EditorPaginaForm
          key={`${pagina.id}:${pagina.updated_at}`}
          grimoireId={id}
          notebookId={cadernoId}
          chapterId={capituloId}
          pageId={paginaId}
          initialTitle={pagina.title}
          initialContent={pagina.content}
        />

      </section>
    </div>
  );
}
