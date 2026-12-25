import Link from "next/link";
import AvisoPaisArquivados from "../../../../../../../aviso-pais-arquivados";
import ArcanaBreadcrumbs from "../../../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../../lib/supabase/server";
import { listarImagensArmazenadas } from "../../../../../../../../../../lib/editor/image-storage-server";
import { carregarSequencia } from "../../../../../../../sequencia-paginas";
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
    .select("id, title, archived_at, grimorio:grimoires!inner(archived_at)")
    .eq("id", cadernoId)
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .maybeSingle<{
      id: string;
      title: string;
      archived_at: string | null;
      grimorio: { archived_at: string | null };
    }>();

  if (!caderno) notFound();

  const { data: capitulo } = await supabase
    .from("chapters")
    .select("id, title, archived_at")
    .eq("id", capituloId)
    .eq("notebook_id", cadernoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!capitulo) notFound();

  const { data: pagina, error } = await supabase
    .from("pages")
    .select("id, title, content, updated_at, archived_at")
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

  const [sequencia, imagensArmazenadas] = await Promise.all([
    carregarSequencia(supabase, user.id, capituloId),
    listarImagensArmazenadas(supabase, user.id, pagina.id),
  ]);
  const posicao = sequencia?.findIndex((item) => item.id === pagina.id) ?? -1;
  const anterior = posicao > 0 ? sequencia?.[posicao - 1] : undefined;
  const proxima = posicao >= 0 ? sequencia?.[posicao + 1] : undefined;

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

      {(anterior || proxima) && (
      <nav className="arcana-page-sequence" aria-label="Navegação entre páginas na ordem do capítulo">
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
      )}

      <section className="portal-panel">
        <h1>Editor de página</h1>
        <p>Capítulo: {capitulo.title}</p>
        <p>
          <a
            href={`${base}/paginas/${pagina.id}/versoes`}
            className="arcana-link-secundario"
          >
            Versões anteriores
          </a>
        </p>

        <AvisoPaisArquivados
          grimorioId={id}
          grimorioArquivado={Boolean(caderno.grimorio.archived_at)}
          cadernoId={cadernoId}
          cadernoArquivado={Boolean(caderno.archived_at)}
        />

        {pagina.archived_at && (
          <p className="arcana-aviso-arquivada">
            Esta página está arquivada.{" "}
            <Link href={`${base}/arquivadas`}>
              Ver páginas arquivadas para restaurar
            </Link>
          </p>
        )}

        {capitulo.archived_at && (
          <p className="arcana-aviso-arquivada">
            O capítulo desta página está arquivado.{" "}
            <a href={base}>Abrir o capítulo para restaurar</a>
          </p>
        )}

        {estado === "salvo" && (
          <p role="status" className="auth-success">
            Página salva com sucesso.
          </p>
        )}

        {estado === "versao-recuperada" && (
          <p role="status" className="auth-success">
            Versão recuperada. O texto que estava aqui foi para &quot;Versões
            anteriores&quot;.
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
