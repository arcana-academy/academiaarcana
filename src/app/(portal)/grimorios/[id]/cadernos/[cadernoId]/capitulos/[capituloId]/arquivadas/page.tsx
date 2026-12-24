import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../lib/supabase/server";
import { restaurarPagina } from "../../../../../../arquivar-actions";
import ArcanaBreadcrumbs from "../../../../../../breadcrumbs";
import PaginaAcaoForm from "../../../../../../pagina-acao-form";

type Props = {
  params: Promise<{ id: string; cadernoId: string; capituloId: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const LIMITE = 100;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PaginasArquivadas({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId, capituloId].every((valor) => uuidPattern.test(valor))) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [respostaCaderno, respostaCapitulo] = await Promise.all([
    supabase
      .from("notebooks")
      .select("title")
      .eq("id", cadernoId)
      .eq("grimoire_id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("chapters")
      .select("title")
      .eq("id", capituloId)
      .eq("notebook_id", cadernoId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (respostaCaderno.error || respostaCapitulo.error) {
    throw new Error("Não foi possível carregar o capítulo.");
  }

  const caderno = respostaCaderno.data;
  const capitulo = respostaCapitulo.data;

  if (!caderno || !capitulo) notFound();

  const { data: paginas, error, count } = await supabase
    .from("pages")
    .select("id, title", { count: "exact" })
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE);

  const urlCaderno = `/grimorios/${id}/cadernos/${cadernoId}`;
  const base = `${urlCaderno}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: urlCaderno },
          { label: capitulo.title, href: base },
          { label: "Páginas arquivadas" },
        ]}
      />

      <p>
        <Link href={base} className="arcana-back-link">
          Voltar ao capítulo
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>Páginas arquivadas</h1>
        <p>Capítulo: {capitulo.title}</p>
      </header>

      <section className="arcana-collection">
        <p>
          Páginas arquivadas não aparecem nas listas, na busca nem na leitura.
          O texto e as imagens continuam guardados.
        </p>

        {estado === "restaurada" && (
          <p role="status" className="auth-success">
            Página restaurada. Ela voltou para o capítulo.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível restaurar a página.
          </p>
        )}

        {error ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar as páginas arquivadas.
          </p>
        ) : paginas.length ? (
          <>
            {count !== null && count > LIMITE && (
              <p className="arcana-page-count">
                Mostrando as {LIMITE} arquivadas mais recentes, de {count}.
              </p>
            )}
            <div className="grimorios-grid">
              {paginas.map((pagina) => (
                <article
                  key={pagina.id}
                  className="portal-panel grimorio-card arcana-item-card"
                >
                  <span className="arcana-card-kind">Página arquivada</span>
                  <h3>{pagina.title}</h3>

                  <Link
                    href={`${base}/paginas/${pagina.id}`}
                    className="auth-button"
                    aria-label={`Abrir página: ${pagina.title}`}
                  >
                    Abrir página
                  </Link>

                  <PaginaAcaoForm
                    action={restaurarPagina}
                    campos={{
                      grimoire_id: id,
                      notebook_id: cadernoId,
                      chapter_id: capituloId,
                      page_id: pagina.id,
                    }}
                    acao="Restaurar"
                    enviando="Restaurando..."
                    titulo={pagina.title}
                  />
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="portal-panel">
            <p>Nenhuma página arquivada neste capítulo.</p>
          </div>
        )}
      </section>
    </div>
  );
}
