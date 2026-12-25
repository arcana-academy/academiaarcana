import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { arquivarGrimorio } from "./arquivar-actions";
import { buscarPaginas, lerBusca } from "./buscar-paginas";
import { localizarPaginas } from "./localizar-paginas";
import PaginaAcaoForm from "./pagina-acao-form";
import ResultadosBusca from "./resultados-busca";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
    busca?: string | string[];
  }>;
};

export default async function GrimoriosPage({
  searchParams,
}: Props) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { estado, busca: buscaParam } = await searchParams;
  const busca = lerBusca(buscaParam);

  const { data: grimorios, error } = await supabase
    .from("grimoires")
    .select("id, title, description, created_at")
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  const { count: arquivados, error: erroArquivo } = await supabase
    .from("grimoires")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .not("archived_at", "is", null);

  const encontradas = busca
    ? await buscarPaginas(supabase, user.id, busca)
    : null;
  const locais = encontradas
    ? await localizarPaginas(supabase, user.id, encontradas.resultados)
    : null;

  return (
    <div className="portal-dashboard arcana-library">

      <header className="grimorios-header">

        <div className="portal-page-header">
          <h1>Meus Grimórios</h1>

          <p>
            Organize seus cadernos, capítulos e páginas.
          </p>
        </div>

        <Link
          href="/grimorios/novo"
          className="auth-button"
        >
          + Novo grimório
        </Link>

      </header>

      {estado === "criado" && !error && (
        <p role="status" className="auth-success">
          Grimório criado com sucesso.
        </p>
      )}

      {(busca || Boolean(grimorios?.length)) && (
        <section
          id="buscar-paginas"
          className="portal-panel arcana-search-panel"
        >
          <h2>Buscar em todos os grimórios</h2>
          <p>Pesquise pelo título ou pelo texto de uma página.</p>
          <form
            method="get"
            action="/grimorios"
            className="arcana-page-filter-form"
            role="search"
          >
            <div className="arcana-filter-field">
              <label htmlFor="busca-geral">Título ou conteúdo</label>
              <input
                id="busca-geral"
                type="search"
                name="busca"
                defaultValue={busca}
                maxLength={80}
                placeholder="Ex.: Anotações"
                required
              />
            </div>
            <button type="submit">Buscar páginas</button>
            {busca && (
              <Link className="arcana-filter-reset" href="/grimorios">
                Limpar busca
              </Link>
            )}
          </form>

          {encontradas && (
            <ResultadosBusca
              itens={encontradas.resultados.flatMap((pagina) => {
                const local = locais?.get(pagina.id);
                return local
                  ? [{
                      id: pagina.id,
                      titulo: pagina.title,
                      trecho: pagina.trecho,
                      ...local,
                    }]
                  : [];
              })}
              limitada={encontradas.limitada}
              erro={encontradas.erro || !locais}
            />
          )}
        </section>
      )}

      <div id="lista-grimorios">
      {estado === "arquivado" && (
        <p role="status" className="auth-success">
          Grimório arquivado. Você pode restaurá-lo em &quot;Grimórios
          arquivados&quot;.
        </p>
      )}

      {estado === "arquivar-erro" && (
        <p role="alert" className="auth-error">
          Não foi possível arquivar o grimório.
        </p>
      )}

      {erroArquivo && (
        <p role="alert" className="auth-error">
          Não foi possível verificar se há grimórios arquivados.
        </p>
      )}

      {!!arquivados && (
        <p>
          <Link href="/grimorios/arquivados" className="arcana-link-secundario">
            Grimórios arquivados ({arquivados})
          </Link>
        </p>
      )}
      </div>

      {error ? (
        <p role="alert" className="auth-error">
          Não foi possível carregar seus grimórios.
        </p>
      ) : grimorios?.length ? (
        <div className="grimorios-grid">

          {grimorios.map((grimorio) => (
            <article
              key={grimorio.id}
              className="portal-panel grimorio-card arcana-item-card arcana-livro"
            >
              <span className="arcana-card-kind">Grimório</span>
              <h2>{grimorio.title}</h2>

              {grimorio.description && (
                <p className="arcana-descricao">{grimorio.description}</p>
              )}
              <Link
                href={`/grimorios/${grimorio.id}`}
                className="auth-button"
                aria-label={`Abrir grimório: ${grimorio.title}`}
              >
                Abrir grimório
              </Link>

              <PaginaAcaoForm
                action={arquivarGrimorio}
                campos={{ grimoire_id: grimorio.id }}
                acao="Arquivar"
                enviando="Arquivando..."
                titulo={grimorio.title}
                tipo="grimório"
              />
            </article>
          ))}

        </div>
      ) : (
        <section className="portal-panel">
          <h2>Seus grimórios</h2>

          <p>
            {arquivados
              ? "Todos os seus grimórios estão arquivados."
              : erroArquivo
                ? "Nenhum grimório para mostrar."
                : "Você ainda não possui nenhum grimório. Crie o primeiro para organizar seus estudos."}
          </p>
        </section>
      )}

    </div>
  );
}
