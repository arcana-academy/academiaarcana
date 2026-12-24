import Link from "next/link";
import AvisoPaisArquivados from "../../../../../aviso-pais-arquivados";
import ArcanaBreadcrumbs from "../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../lib/supabase/server";
import { arquivarPagina, restaurarCapitulo } from "../../../../../arquivar-actions";
import PaginaAcaoForm from "../../../../../pagina-acao-form";
import { carregarSequencia } from "../../../../../sequencia-paginas";
import { criarPagina, renomearCapitulo } from "../../../../../workspace-actions";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
  }>;
  searchParams: Promise<{
    estado?: string | string[];
    busca?: string | string[];
    ordem?: string | string[];
  }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CapituloPage({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { estado, busca: buscaParam, ordem: ordemParam } = await searchParams;
  const busca = typeof buscaParam === "string"
    ? buscaParam.trim().slice(0, 80)
    : "";
  const ordem = typeof ordemParam === "string" &&
    ["capitulo", "recentes", "antigas", "alfabetica", "atualizadas"].includes(ordemParam)
    ? ordemParam
    : "recentes";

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

  let consultaPaginas = supabase
    .from("pages")
    .select("id, title, updated_at, created_at", { count: "exact" })
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .is("archived_at", null);

  if (busca) {
    const termoSeguro = busca.replace(/[\\%_]/g, "\\$&");
    consultaPaginas = consultaPaginas.ilike("title", `%${termoSeguro}%`);
  }

  const colunaOrdem = ordem === "alfabetica" ? "title"
    : ordem === "atualizadas" ? "updated_at"
    : "created_at";

  async function listarNaOrdemDoCapitulo(userId: string) {
    const sequencia = await carregarSequencia(supabase, userId, capituloId);
    const termo = busca.toLowerCase();
    const encontradas = sequencia?.filter(
      (pagina) => pagina.title.toLowerCase().includes(termo)
    );

    return {
      data: encontradas?.slice(0, 100) ?? null,
      error: !encontradas,
      count: encontradas?.length ?? null,
    };
  }

  const { data: paginas, error, count } = ordem === "capitulo"
    ? await listarNaOrdemDoCapitulo(user.id)
    : await consultaPaginas
        .order(colunaOrdem, { ascending: ordem === "antigas" || ordem === "alfabetica" })
        .order("id", { ascending: false })
        .limit(100);

  const { count: arquivadas, error: erroArquivo } = await supabase
    .from("pages")
    .select("id", { count: "exact", head: true })
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .not("archived_at", "is", null);

  const base =
    `/grimorios/${id}/cadernos/${cadernoId}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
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
        <Link href={`/grimorios/${id}/cadernos/${cadernoId}`} className="arcana-back-link">
          Voltar ao caderno
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>{capitulo.title}</h1>
        <p>Caderno: {caderno.title}</p>
      </header>

      <AvisoPaisArquivados
        grimorioId={id}
        grimorioArquivado={Boolean(caderno.grimorio.archived_at)}
        cadernoId={cadernoId}
        cadernoArquivado={Boolean(caderno.archived_at)}
      />

      {capitulo.archived_at && (
        <section className="arcana-aviso-arquivada">
          <p>
            Este capítulo está arquivado: ele e suas páginas não aparecem nas
            listas nem na busca. Tudo continua guardado.
          </p>
          <PaginaAcaoForm
            action={restaurarCapitulo}
            campos={{
              grimoire_id: id,
              notebook_id: cadernoId,
              chapter_id: capituloId,
            }}
            acao="Restaurar"
            enviando="Restaurando..."
            titulo={capitulo.title}
            tipo="capítulo"
          />
        </section>
      )}

      <nav className="arcana-quick-nav" aria-label="Atalhos do capítulo">
        <a href="#lista-paginas">Ver páginas</a>
        <a href="#nova-pagina">+ Criar página</a>
        <Link href={`${base}/ler`}>Ler capítulo</Link>
        <Link href={`${base}/ordenar`}>Organizar páginas</Link>
        {!capitulo.archived_at && (
          <Link href={`${base}/mover`}>Mover capítulo</Link>
        )}
      </nav>

      <section className="portal-panel arcana-form-panel">
        <h2>Renomear capítulo</h2>

        {estado === "capitulo-renomeado" && (
          <p role="status" className="auth-success">
            Capítulo renomeado com sucesso.
          </p>
        )}

        {estado === "capitulo-invalido" && (
          <p role="alert" className="auth-error">
            Use um nome de 2 a 120 caracteres.
          </p>
        )}

        {estado === "capitulo-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível renomear o capítulo.
          </p>
        )}

        <form action={renomearCapitulo} className="auth-form">
          <input type="hidden" name="grimoire_id" value={id} />
          <input type="hidden" name="notebook_id" value={cadernoId} />
          <input type="hidden" name="chapter_id" value={capituloId} />

          <label htmlFor="rename-chapter-title">
            Nome do capítulo
          </label>

          <input
            id="rename-chapter-title"
            name="title"
            defaultValue={capitulo.title}
            minLength={2}
            maxLength={120}
            required
          />

          <button type="submit">Salvar nome do capítulo</button>
        </form>
      </section>

      <section id="nova-pagina" className="portal-panel arcana-form-panel">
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

      <section id="lista-paginas" className="arcana-collection">
        <h2>Páginas do capítulo</h2>

        {estado === "pagina-movida" && (
          <p role="status" className="auth-success">
            Página movida para este capítulo.
          </p>
        )}

        {estado === "ordem-salva" && (
          <p role="status" className="auth-success">
            Ordem das páginas salva.
          </p>
        )}

        {estado === "pagina-arquivada" && (
          <p role="status" className="auth-success">
            Página arquivada. Você pode restaurá-la em &quot;Páginas
            arquivadas&quot;.
          </p>
        )}

        {estado === "arquivar-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível arquivar a página.
          </p>
        )}

        {erroArquivo && (
          <p role="alert" className="auth-error">
            Não foi possível verificar se há páginas arquivadas.
          </p>
        )}

        {!!arquivadas && (
          <p>
            <Link
              href={`${base}/arquivadas`}
              className="arcana-link-secundario"
            >
              Páginas arquivadas ({arquivadas})
            </Link>
          </p>
        )}

        <form method="get" action={base} className="arcana-page-filter-form" role="search">
          <div className="arcana-filter-field">
            <label htmlFor="buscar-pagina-capitulo">Buscar por título</label>
            <input id="buscar-pagina-capitulo" type="search" name="busca"
              defaultValue={busca} placeholder="Pesquisar páginas" maxLength={80} />
          </div>
          <div className="arcana-filter-field">
            <label htmlFor="ordenar-pagina-capitulo">Ordenar páginas</label>
            <select id="ordenar-pagina-capitulo" name="ordem" defaultValue={ordem}>
              <option value="capitulo">Ordem do capítulo</option>
              <option value="recentes">Criação: mais recentes</option>
              <option value="antigas">Criação: mais antigas</option>
              <option value="alfabetica">Título: A–Z</option>
              <option value="atualizadas">Última edição</option>
            </select>
          </div>
          <button type="submit">Aplicar filtros</button>
          {(busca || ordem !== "recentes") && (
            <Link href={`${base}#lista-paginas`} className="arcana-filter-reset">
              Limpar
            </Link>
          )}
        </form>

        {!error && (
          <p role="status" className="arcana-page-count">
            Exibindo {paginas?.length ?? 0}{count !== null ? ` de ${count}` : ""} páginas.
            {count !== null && count > 100 && " Mostrando as primeiras 100; refine a busca para localizar outras."}
          </p>
        )}

        {error ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar as páginas.
          </p>
        ) : paginas?.length ? (
          <div className="grimorios-grid">
            {paginas.map((pagina) => (
              <article
                key={pagina.id}
                className="portal-panel grimorio-card arcana-item-card"
              >
                <span className="arcana-card-kind">Página</span>
                <h3>{pagina.title}</h3>

                <Link
                  href={`${base}/paginas/${pagina.id}`}
                  className="auth-button"
                  aria-label={`Abrir página: ${pagina.title}`}
                >
                  Abrir página
                </Link>

                <Link
                  href={`${base}/paginas/${pagina.id}/mover`}
                  className="arcana-link-secundario"
                  aria-label={`Mover página: ${pagina.title}`}
                >
                  Mover
                </Link>

                <PaginaAcaoForm
                  action={arquivarPagina}
                  campos={{
                    grimoire_id: id,
                    notebook_id: cadernoId,
                    chapter_id: capituloId,
                    page_id: pagina.id,
                  }}
                  acao="Arquivar"
                  enviando="Arquivando..."
                  titulo={pagina.title}
                />
              </article>
            ))}
          </div>
        ) : (
          <div className="portal-panel">
            <p>
              {busca ? "Nenhuma página corresponde à busca." : "Nenhuma página ainda. Crie a primeira acima."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
