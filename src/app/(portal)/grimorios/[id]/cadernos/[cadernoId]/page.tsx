import Link from "next/link";
import ArcanaBreadcrumbs from "../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../lib/supabase/server";
import { arquivarCapitulo, restaurarCaderno } from "../../../arquivar-actions";
import AvisoPaisArquivados from "../../../aviso-pais-arquivados";
import BaixarCaderno from "../../../baixar-caderno";
import PaginaAcaoForm from "../../../pagina-acao-form";
import { criarCapitulo, editarCaderno } from "../../../workspace-actions";
import { buscarPaginas, lerBusca } from "../../../buscar-paginas";
import ResultadosBusca from "../../../resultados-busca";
import { ordenarPelaLista } from "../../../../../../lib/ordem-paginas";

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
  const busca = lerBusca(buscaParam);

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
      .select(
        "id, title, description, chapter_order, archived_at, grimorio:grimoires!inner(archived_at)"
      )
      .eq("id", cadernoId)
      .eq("grimoire_id", id)
      .eq("user_id", user.id)
      .maybeSingle<{
        id: string;
        title: string;
        description: string;
        chapter_order: string[];
        archived_at: string | null;
        grimorio: { archived_at: string | null };
      }>();

  if (cadernoError) {
    throw new Error("Erro ao carregar o caderno.");
  }

  if (!caderno) {
    notFound();
  }

  const { data: recentes, error: capitulosError } =
    await supabase
      .from("chapters")
      .select("id, title, created_at")
      .eq("notebook_id", cadernoId)
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: false });

  const { count: arquivados, error: erroArquivo } = await supabase
    .from("chapters")
    .select("id", { count: "exact", head: true })
    .eq("notebook_id", cadernoId)
    .eq("user_id", user.id)
    .not("archived_at", "is", null);

  const ordemManual = caderno.chapter_order;
  // Com ordem manual, capítulos novos entram no fim, do mais antigo ao mais novo.
  const capitulos = ordemManual.length
    ? recentes && ordenarPelaLista([...recentes].reverse(), ordemManual)
    : recentes;

  const capitulosPorId = new Map(
    (capitulos ?? []).map((capitulo) => [capitulo.id, capitulo.title])
  );
  const encontradas =
    busca && capitulos?.length
      ? await buscarPaginas(supabase, user.id, busca, cadernoId)
      : { resultados: [], limitada: false, erro: Boolean(capitulosError) };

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

      <AvisoPaisArquivados
        grimorioId={id}
        grimorioArquivado={Boolean(caderno.grimorio.archived_at)}
      />

      {caderno.archived_at && (
        <section className="arcana-aviso-arquivada">
          <p>
            Este caderno está arquivado: ele e tudo o que está dentro dele não
            aparecem nas listas nem na busca. Tudo continua guardado.
          </p>
          <PaginaAcaoForm
            action={restaurarCaderno}
            campos={{ grimoire_id: id, notebook_id: cadernoId }}
            acao="Restaurar"
            enviando="Restaurando..."
            titulo={caderno.title}
            tipo="caderno"
          />
        </section>
      )}

      <nav className="arcana-quick-nav" aria-label="Atalhos do caderno">
        <a href="#lista-capitulos">Ver capítulos</a>
        <a href="#novo-capitulo">+ Criar capítulo</a>
        <Link href={`/grimorios/${id}/cadernos/${cadernoId}/ordenar`}>
          Organizar capítulos
        </Link>
        <a href="#buscar-paginas">Buscar páginas</a>
        <a href="#editar-caderno">Editar caderno</a>
        <a href="#copia-caderno">Baixar cópia</a>
      </nav>

      <section id="lista-capitulos" className="arcana-collection">
        <h2>Capítulos do caderno</h2>

        {estado === "capitulo-movido" && (
          <p role="status" className="auth-success">
            Capítulo movido para este caderno.
          </p>
        )}

        {estado === "ordem-salva" && (
          <p role="status" className="auth-success">
            Ordem dos capítulos salva.
          </p>
        )}

        {estado === "capitulo-arquivado" && (
          <p role="status" className="auth-success">
            Capítulo arquivado. Você pode restaurá-lo em &quot;Capítulos
            arquivados&quot;.
          </p>
        )}

        {estado === "arquivar-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível arquivar o capítulo.
          </p>
        )}

        {erroArquivo && (
          <p role="alert" className="auth-error">
            Não foi possível verificar se há capítulos arquivados.
          </p>
        )}

        {!!arquivados && (
          <p>
            <Link
              href={`/grimorios/${id}/cadernos/${cadernoId}/arquivados`}
              className="arcana-link-secundario"
            >
              Capítulos arquivados ({arquivados})
            </Link>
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

                <PaginaAcaoForm
                  action={arquivarCapitulo}
                  campos={{
                    grimoire_id: id,
                    notebook_id: cadernoId,
                    chapter_id: capitulo.id,
                  }}
                  acao="Arquivar"
                  enviando="Arquivando..."
                  titulo={capitulo.title}
                  tipo="capítulo"
                />
              </article>
            ))}
          </div>
        ) : (
          <div className="portal-panel">
            <p>
              {arquivados
                ? "Todos os capítulos deste caderno estão arquivados."
                : erroArquivo
                  ? "Nenhum capítulo para mostrar."
                  : "Nenhum capítulo criado ainda."}
            </p>
          </div>
        )}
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
          <ResultadosBusca
            itens={encontradas.resultados.map((pagina) => ({
              id: pagina.id,
              titulo: pagina.title,
              local: `Capítulo: ${capitulosPorId.get(pagina.chapter_id) ?? "Sem título"}`,
              href: `/grimorios/${id}/cadernos/${cadernoId}/capitulos/${pagina.chapter_id}/paginas/${pagina.id}`,
              trecho: pagina.trecho,
            }))}
            limitada={encontradas.limitada}
            erro={encontradas.erro}
          />
        )}
      </section>

      <section
        id="copia-caderno"
        className="portal-panel arcana-form-panel arcana-painel-largo"
      >
        <h2>Cópia de segurança</h2>
        <p>
          Baixe este caderno em um arquivo ZIP, com todos os capítulos, páginas
          e imagens, inclusive os arquivados. Nada muda no caderno. Para usar a
          cópia, abra um grimório e escolha &quot;Recuperar caderno&quot;.
        </p>
        <BaixarCaderno cadernoId={cadernoId} />
      </section>
    </div>
  );
}
