import Link from "next/link";
import ArcanaBreadcrumbs from "../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../lib/supabase/server";
import { criarCapitulo, editarCaderno } from "../../../workspace-actions";
import {
  extrairTexto,
  extrairTrecho,
  partesDaBusca,
  type TrechoBusca,
} from "../../../busca-conteudo";

type Props = {
  params: Promise<{ id: string; cadernoId: string }>;
  searchParams: Promise<{
    estado?: string | string[];
    busca?: string | string[];
  }>;
};

type ResultadoBusca = {
  id: string;
  title: string;
  chapter_id: string;
  trecho: TrechoBusca | null;
};

const LIMITE_TITULO = 100;
const LIMITE_CONTEUDO = 30;
const LOTE_CONTEUDO = 50;
const MAXIMO_LOTES = 4;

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

  let resultadosBusca: ResultadoBusca[] = [];
  let buscaLimitada = false;
  let erroBusca = false;
  const capitulosPorId = new Map(
    (capitulos ?? []).map((capitulo) => [capitulo.id, capitulo.title])
  );

  if (busca && !capitulosError && capitulos?.length) {
    const termoSeguro = busca.replace(/[\\%_]/g, "\\$&");
    const idsCapitulos = capitulos.map((capitulo) => capitulo.id);
    const porTitulo = await supabase
      .from("pages")
      .select("id, title, chapter_id")
      .eq("user_id", user.id)
      .in("chapter_id", idsCapitulos)
      .ilike("title", `%${termoSeguro}%`)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(LIMITE_TITULO);

    erroBusca = Boolean(porTitulo.error);
    buscaLimitada = porTitulo.data?.length === LIMITE_TITULO;

    const encontrados = new Map<string, ResultadoBusca>();
    for (const pagina of porTitulo.data ?? []) {
      encontrados.set(pagina.id, { ...pagina, trecho: null });
    }

    // O banco indica as páginas candidatas; a confirmação usa só o texto visível,
    // porque o Documento V2 também guarda nomes de formatação no conteúdo.
    const partes = partesDaBusca(busca);
    let confirmadas = 0;

    for (let lote = 0; partes.length && !erroBusca; lote++) {
      if (lote === MAXIMO_LOTES || confirmadas >= LIMITE_CONTEUDO) {
        buscaLimitada = true;
        break;
      }

      let consulta = supabase
        .from("pages")
        .select("id, title, chapter_id, content")
        .eq("user_id", user.id)
        .in("chapter_id", idsCapitulos);

      for (const parte of partes) {
        const parteSegura = parte.replace(/[%_]/g, "\\$&");
        consulta = consulta.ilike("content", `%${parteSegura}%`);
      }

      const { data, error } = await consulta
        .order("updated_at", { ascending: false })
        .order("id", { ascending: false })
        .range(lote * LOTE_CONTEUDO, (lote + 1) * LOTE_CONTEUDO - 1);

      if (error) {
        erroBusca = true;
        break;
      }

      for (const { content, ...pagina } of data) {
        const trecho = extrairTrecho(extrairTexto(content), busca);
        if (!trecho) continue;

        confirmadas++;
        encontrados.set(pagina.id, { ...pagina, trecho });
      }

      if (data.length < LOTE_CONTEUDO) break;
    }

    resultadosBusca = [...encontrados.values()];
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
          <p className="arcana-descricao">{caderno.description}</p>
        )}
      </header>

      <nav className="arcana-quick-nav" aria-label="Atalhos do caderno">
        <a href="#lista-capitulos">Ver capítulos</a>
        <a href="#novo-capitulo">+ Criar capítulo</a>
        <a href="#buscar-paginas">Buscar páginas</a>
        <a href="#editar-caderno">Editar caderno</a>
      </nav>

      <section id="buscar-paginas" className="portal-panel arcana-search-panel">
        <h2>Buscar páginas neste caderno</h2>
        <p>Pesquise pelo título ou pelo texto de uma página, em qualquer capítulo deste caderno.</p>
        <form method="get" action={`/grimorios/${id}/cadernos/${cadernoId}`}
          className="arcana-page-filter-form" role="search">
          <div className="arcana-filter-field">
            <label htmlFor="busca-no-caderno">Título ou conteúdo</label>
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
                <p>
                  {resultadosBusca.length} resultado(s) exibido(s).
                  {buscaLimitada && " Pode haver outros; refine a busca para localizá-los."}
                </p>
                <ul className="arcana-search-result-list">
                  {resultadosBusca.map((resultado) => (
                    <li key={resultado.id}>
                      <Link href={`/grimorios/${id}/cadernos/${cadernoId}/capitulos/${resultado.chapter_id}/paginas/${resultado.id}`}>
                        {resultado.title}
                      </Link>
                      <span>Capítulo: {capitulosPorId.get(resultado.chapter_id) ?? "Sem título"}</span>
                      {resultado.trecho && (
                        <p className="arcana-search-excerpt">
                          {resultado.trecho.antes}
                          <mark>{resultado.trecho.termo}</mark>
                          {resultado.trecho.depois}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>Nenhuma página encontrada com este título ou conteúdo.</p>
            )}
          </div>
        )}
      </section>

      <section
        id="editar-caderno"
        className="portal-panel arcana-form-panel"
      >
        <h2>Editar caderno</h2>

        {estado === "caderno-editado" && (
          <p role="status" className="auth-success">
            Alterações do caderno salvas.
          </p>
        )}

        {estado === "caderno-invalido" && (
          <p role="alert" className="auth-error">
            Use um nome de 2 a 120 caracteres e uma
            descrição de até 2000 caracteres.
          </p>
        )}

        {estado === "caderno-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar as alterações do caderno.
          </p>
        )}

        <form action={editarCaderno} className="auth-form">
          <input type="hidden" name="grimoire_id" value={id} />
          <input type="hidden" name="notebook_id" value={cadernoId} />

          <label htmlFor="editar-caderno-nome">
            Nome do caderno
          </label>

          <input
            id="editar-caderno-nome"
            name="title"
            key={`nome-${caderno.title}`}
            defaultValue={caderno.title}
            minLength={2}
            maxLength={120}
            pattern=".*\S.*\S.*"
            title="Use pelo menos 2 caracteres"
            required
          />

          <label htmlFor="editar-caderno-descricao">
            Descrição (opcional)
          </label>

          <textarea
            id="editar-caderno-descricao"
            name="description"
            key={`descricao-${caderno.description}`}
            defaultValue={caderno.description}
            rows={4}
            maxLength={2000}
          />

          <button type="submit">Salvar alterações</button>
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

        {estado === "capitulo-movido" && (
          <p role="status" className="auth-success">
            Capítulo movido para este caderno.
          </p>
        )}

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
