import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../lib/supabase/server";
import { restaurarCapitulo } from "../../../../arquivar-actions";
import ArcanaBreadcrumbs from "../../../../breadcrumbs";
import PaginaAcaoForm from "../../../../pagina-acao-form";

type Props = {
  params: Promise<{ id: string; cadernoId: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const LIMITE = 100;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CapitulosArquivados({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId].every((valor) => uuidPattern.test(valor))) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: caderno, error: erroCaderno } = await supabase
    .from("notebooks")
    .select("title")
    .eq("id", cadernoId)
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (erroCaderno) throw new Error("Não foi possível carregar o caderno.");
  if (!caderno) notFound();

  const { data: capitulos, error, count } = await supabase
    .from("chapters")
    .select("id, title", { count: "exact" })
    .eq("notebook_id", cadernoId)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE);

  const base = `/grimorios/${id}/cadernos/${cadernoId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: base },
          { label: "Capítulos arquivados" },
        ]}
      />

      <p>
        <Link href={base} className="arcana-back-link">
          Voltar ao caderno
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>Capítulos arquivados</h1>
        <p>Caderno: {caderno.title}</p>
      </header>

      <section className="arcana-collection">
        <p>
          Capítulos arquivados e suas páginas não aparecem nas listas nem na
          busca. Os textos e as imagens continuam guardados.
        </p>

        {estado === "restaurado" && (
          <p role="status" className="auth-success">
            Capítulo restaurado. Ele voltou para o caderno com suas páginas.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível restaurar o capítulo.
          </p>
        )}

        {error ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar os capítulos arquivados.
          </p>
        ) : capitulos.length ? (
          <>
            {count !== null && count > LIMITE && (
              <p className="arcana-page-count">
                Mostrando os {LIMITE} arquivados mais recentes, de {count}.
              </p>
            )}
            <div className="grimorios-grid">
              {capitulos.map((capitulo) => (
                <article
                  key={capitulo.id}
                  className="portal-panel grimorio-card arcana-item-card"
                >
                  <span className="arcana-card-kind">Capítulo arquivado</span>
                  <h3>{capitulo.title}</h3>

                  <Link
                    href={`${base}/capitulos/${capitulo.id}`}
                    className="auth-button"
                    aria-label={`Abrir capítulo: ${capitulo.title}`}
                  >
                    Abrir capítulo
                  </Link>

                  <PaginaAcaoForm
                    action={restaurarCapitulo}
                    campos={{
                      grimoire_id: id,
                      notebook_id: cadernoId,
                      chapter_id: capitulo.id,
                    }}
                    acao="Restaurar"
                    enviando="Restaurando..."
                    titulo={capitulo.title}
                    tipo="capítulo"
                  />
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="portal-panel">
            <p>Nenhum capítulo arquivado neste caderno.</p>
          </div>
        )}
      </section>
    </div>
  );
}
