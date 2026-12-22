import Link from "next/link";
import ArcanaBreadcrumbs from "../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../lib/supabase/server";
import { criarPagina } from "../../../../../workspace-actions";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
  }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CapituloPage({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId, capituloId].every(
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

  const { data: paginas, error } = await supabase
    .from("pages")
    .select("id, title, updated_at")
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const base =
    `/grimorios/${id}/cadernos/${cadernoId}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          {
            label: caderno.title,
            href: `/grimorios/${id}/cadernos/${cadernoId}`,
          },
          { label: capitulo.title },
        ]}
      />
      <p>
        <Link href={`/grimorios/${id}/cadernos/${cadernoId}`}>
          Voltar ao caderno
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>{capitulo.title}</h1>
        <p>Caderno: {caderno.title}</p>
      </header>

      <section className="portal-panel">
        <h2>Nova página</h2>

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Informe um título de 1 a 160 caracteres.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível criar a página.
          </p>
        )}

        <form action={criarPagina} className="auth-form">
          <input type="hidden" name="grimoire_id" value={id} />
          <input type="hidden" name="notebook_id" value={cadernoId} />
          <input type="hidden" name="chapter_id" value={capituloId} />

          <label htmlFor="title">Título da página</label>

          <input
            id="title"
            name="title"
            placeholder="Ex.: Minha primeira página"
            minLength={1}
            maxLength={160}
            required
          />

          <button type="submit">+ Nova página</button>
        </form>
      </section>

      <section>
        <h2>Páginas do capítulo</h2>

        {error ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar as páginas.
          </p>
        ) : paginas?.length ? (
          <div className="grimorios-grid">
            {paginas.map((pagina) => (
              <article
                key={pagina.id}
                className="portal-panel grimorio-card"
              >
                <h3>{pagina.title}</h3>

                <Link
                  href={`${base}/paginas/${pagina.id}`}
                  className="auth-button"
                >
                  Abrir página
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="portal-panel">
            <p>
              Nenhuma página ainda. Crie a primeira acima.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
