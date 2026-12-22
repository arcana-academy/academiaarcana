import Link from "next/link";
import ArcanaBreadcrumbs from "../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../lib/supabase/server";
import { criarCapitulo, renomearCaderno } from "../../../workspace-actions";

type Props = {
  params: Promise<{ id: string; cadernoId: string }>;
  searchParams: Promise<{
    estado?: string | string[];
    busca?: string | string[];
  }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CadernoPage({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId } = await params;
  const { estado, busca: buscaParam } = await searchParams;
  const busca = typeof buscaParam === "string"
    ? buscaParam.trim().slice(0, 80)
    : "";

  if (!uuidPattern.test(id) || !uuidPattern.test(cadernoId)) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: caderno, error: cadernoError } =
    await supabase
      .from("notebooks")
      .select("id, title, description")
      .eq("id", cadernoId)
      .eq("grimoire_id", id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (cadernoError) {
    throw new Error("Erro ao carregar o caderno.");
  }

  if (!caderno) {
    notFound();
  }

  const { data: capitulos, error: capitulosError } =
    await supabase
      .from("chapters")
      .select("id, title, created_at")
      .eq("notebook_id", cadernoId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

  let resultadosBusca: { id: string; title: string; chapter_id: string }[] = [];
  let erroBusca = false;
  const capitulosPorId = new Map(
    (capitulos ?? []).map((capitulo) => [capitulo.id, capitulo.title])
  );

  if (busca && !capitulosError && capitulos?.length) {
    const termoSeguro = busca.replace(/[\\%_]/g, "\\$&");
    const { data, error } = await supabase
      .from("pages")
      .select("id, title, chapter_id")
      .eq("user_id", user.id)
      .in("chapter_id", capitulos.map((capitulo) => capitulo.id))
      .ilike("title", `%${termoSeguro}%`)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100);
    resultadosBusca = data ?? [];
    erroBusca = Boolean(error);
  }

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title },
        ]}
      />
      <p>
        <Link href={`/grimorios/${id}`} className="arcana-back-link">
          Voltar ao grimório
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>{caderno.title}</h1>

        {caderno.description && (
          <p>{caderno.description}</p>
        )}
      </header>

      <nav className="arcana-quick-nav" aria-label="Atalhos do caderno">
        <a href="#lista-capitulos">Ver capítulos</a>
        <a href="#novo-capitulo">+ Criar capítulo</a>
        <a href="#buscar-paginas">Buscar páginas</a>
      </nav>

      <section id="buscar-paginas" className="portal-panel arcana-search-panel">
        <h2>Buscar páginas neste caderno</h2>
        <p>Pesquise pelo título de uma página, em qualquer capítulo deste caderno.</p>
        <form method="get" action={`/grimorios/${id}/cadernos/${cadernoId}`}
          className="arcana-page-filter-form" role="search">
          <div className="arcana-filter-field">
            <label htmlFor="busca-no-caderno">Título da página</label>
            <input id="busca-no-caderno" type="search" name="busca"
              defaultValue={busca} maxLength={80} placeholder="Ex.: Anotações" required />
          </div>
          <button type="submit">Buscar páginas</button>
          {busca && (
            <Link className="arcana-filter-reset"
              href={`/grimorios/${id}/cadernos/${cadernoId}#buscar-paginas`}>
              Limpar busca
            </Link>
          )}
        </form>

        {busca && (
          <div className="arcana-search-results" role="status">
            <h3>Resultados da busca</h3>
            {capitulosError || erroBusca ? (
              <p className="auth-error">Não foi possível buscar as páginas.</p>
            ) : resultadosBusca.length ? (
              <>
                <p>{resultadosBusca.length} resultado(s) exibido(s), até o máximo de 100.</p>
                <ul className="arcana-search-result-list">
                  {resultadosBusca.map((resultado) => (
                    <li key={resultado.id}>
                      <Link href={`/grimorios/${id}/cadernos/${cadernoId}/capitulos/${resultado.chapter_id}/paginas/${resultado.id}`}>
                        {resultado.title}
                      </Link>
                      <span>Capítulo: {capitulosPorId.get(resultado.chapter_id) ?? "Sem título"}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Nenhuma página encontrada com este título.</p>
            )}
          </div>
        )}
      </section>

      <section className="portal-panel arcana-form-panel">
        <h2>Renomear caderno</h2>

        {estado === "caderno-renomeado" && (
          <p role="status" className="auth-success">
            Caderno renomeado com sucesso.
          </p>
        )}

        {estado === "caderno-invalido" && (
          <p role="alert" className="auth-error">
            Use um nome de 2 a 120 caracteres.
          </p>
        )}

        {estado === "caderno-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível renomear o caderno.
          </p>
        )}

        <form action={renomearCaderno} className="auth-form">
          <input type="hidden" name="grimoire_id" value={id} />
          <input type="hidden" name="notebook_id" value={cadernoId} />

          <label htmlFor="rename-notebook-title">
            Nome do caderno
          </label>

          <input
            id="rename-notebook-title"
            name="title"
            defaultValue={caderno.title}
            minLength={2}
            maxLength={120}
            required
          />

          <button type="submit">Salvar nome do caderno</button>
        </form>
      </section>

      <section id="novo-capitulo" className="portal-panel arcana-form-panel">
        <h2>Novo capítulo</h2>

        {estado === "capitulo-criado" && (
          <p role="status" className="auth-success">
            Capítulo criado com sucesso.
          </p>
        )}

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Informe um título de 2 a 120 caracteres.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível criar o capítulo.
          </p>
        )}

        <form action={criarCapitulo} className="auth-form">
          <input
            type="hidden"
            name="grimoire_id"
            value={id}
          />

          <input
            type="hidden"
            name="notebook_id"
            value={cadernoId}
          />

          <label htmlFor="title">
            Nome do capítulo
          </label>

          <input
            id="title"
            name="title"
            placeholder="Ex.: Minhas primeiras anotações"
            minLength={2}
            maxLength={120}
            required
          />

          <button type="submit">
            Criar capítulo
          </button>
        </form>
      </section>

      <section id="lista-capitulos" className="arcana-collection">
        <h2>Capítulos do caderno</h2>

        {capitulosError ? (
          <p role="alert" className="auth-error">
            Erro ao carregar os capítulos.
          </p>
        ) : capitulos?.length ? (
          <div className="grimorios-grid">
            {capitulos.map((capitulo) => (
              <article
                key={capitulo.id}
                className="portal-panel grimorio-card arcana-item-card"
              >
                <span className="arcana-card-kind">Capítulo</span>
                <h3>{capitulo.title}</h3>

                <Link
                  href={`/grimorios/${id}/cadernos/${cadernoId}/capitulos/${capitulo.id}`}
                  className="auth-button"
                  aria-label={`Abrir capítulo: ${capitulo.title}`}
                >
                  Abrir capítulo
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="portal-panel">
            <p>
              Nenhum capítulo criado ainda.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
