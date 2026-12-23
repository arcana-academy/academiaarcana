import Link from "next/link";
import ArcanaBreadcrumbs from "../../../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../../lib/supabase/server";
import { listarImagensArmazenadas } from "../../../../../../../../../../lib/editor/image-storage-server";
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
    .select("id, title, content, created_at, updated_at")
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

  const [respostaAnterior, respostaProxima, imagensArmazenadas] = await Promise.all([
    supabase.from("pages").select("id, title")
      .eq("chapter_id", capituloId).eq("user_id", user.id)
      .or(`created_at.lt.${pagina.created_at},and(created_at.eq.${pagina.created_at},id.lt.${paginaId})`)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }).limit(1),
    supabase.from("pages").select("id, title")
      .eq("chapter_id", capituloId).eq("user_id", user.id)
      .or(`created_at.gt.${pagina.created_at},and(created_at.eq.${pagina.created_at},id.gt.${paginaId})`)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }).limit(1),
    listarImagensArmazenadas(supabase, user.id, pagina.id),
  ]);
  const anterior = respostaAnterior.error ? null : (respostaAnterior.data?.[0] ?? null);
  const proxima = respostaProxima.error ? null : (respostaProxima.data?.[0] ?? null);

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

      <nav className="arcana-page-sequence" aria-label="Navegação entre páginas na ordem de criação">
        {anterior ? (
          <a href={`${base}/paginas/${anterior.id}`} className="arcana-page-sequence-link">
            <span>← Página anterior</span><strong>{anterior.title}</strong>
          </a>
        ) : (
          <span className="arcana-page-sequence-empty">Primeira página do capítulo</span>
        )}
        {proxima ? (
          <a href={`${base}/paginas/${proxima.id}`} className="arcana-page-sequence-link">
            <span>Próxima página →</span><strong>{proxima.title}</strong>
          </a>
        ) : (
          <span className="arcana-page-sequence-empty">Última página do capítulo</span>
        )}
      </nav>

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
          initialUpdatedAt={pagina.updated_at}
          imagensArmazenadas={Array.from(imagensArmazenadas ?? [])}
        />

      </section>
    </div>
  );
}
