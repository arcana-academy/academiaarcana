import Link from "next/link";
import ArcanaBreadcrumbs from "../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { ordenarPelaLista } from "../../../../lib/ordem-paginas";
import { createClient } from "../../../../lib/supabase/server";
import { editarGrimorio } from "../actions";
import { arquivarCaderno, restaurarGrimorio } from "../arquivar-actions";
import PaginaAcaoForm from "../pagina-acao-form";
import RecuperarCaderno from "../recuperar-caderno";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function GrimorioPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const { estado } = await searchParams;

  if (!uuidPattern.test(id)) {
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

  const { data: grimorio, error: grimorioError } =
    await supabase
      .from("grimoires")
      .select("id, title, description, notebook_order, archived_at")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (grimorioError) {
    throw new Error("Não foi possível carregar o grimório.");
  }

  if (!grimorio) {
    notFound();
  }

  const { data: recentes, error: cadernosError } =
    await supabase
      .from("notebooks")
      .select("id, title, description, created_at")
      .eq("grimoire_id", id)
      .eq("user_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: false });

  const { count: arquivados, error: erroArquivo } = await supabase
    .from("notebooks")
    .select("id", { count: "exact", head: true })
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .not("archived_at", "is", null);

  const ordemManual: string[] = grimorio.notebook_order;
  // Com ordem manual, cadernos novos entram no fim, do mais antigo ao mais novo.
  const cadernos = ordemManual.length
    ? recentes && ordenarPelaLista([...recentes].reverse(), ordemManual)
    : recentes;

  return (
    <div className="portal-dashboard arcana-library">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: grimorio.title },
        ]}
      />
      <p>
        <Link href="/grimorios" className="arcana-back-link">
          Voltar aos grimórios
        </Link>
      </p>

      <header className="grimorios-header">
        <div className="portal-page-header">
          <h1>{grimorio.title}</h1>

          {grimorio.description && (
            <p className="arcana-descricao">{grimorio.description}</p>
          )}
        </div>

        <Link
          href={`/grimorios/${id}/cadernos/novo`}
          className="auth-button"
        >
          + Novo caderno
        </Link>
      </header>

      {grimorio.archived_at && (
        <section className="arcana-aviso-arquivada">
          <p>
            Este grimório está arquivado: ele e tudo o que está dentro dele não
            aparecem nas listas nem na busca. Tudo continua guardado.
          </p>
          <PaginaAcaoForm
            action={restaurarGrimorio}
            campos={{ grimoire_id: id }}
            acao="Restaurar"
            enviando="Restaurando..."
            titulo={grimorio.title}
            tipo="grimório"
          />
        </section>
      )}

      {estado === "caderno-criado" && !cadernosError && (
        <p role="status" className="auth-success">
          Caderno criado com sucesso.
        </p>
      )}

      <div id="lista-cadernos">
      {estado === "ordem-salva" && (
        <p role="status" className="auth-success">
          Ordem dos cadernos salva.
        </p>
      )}

      {estado === "caderno-arquivado" && (
        <p role="status" className="auth-success">
          Caderno arquivado. Você pode restaurá-lo em &quot;Cadernos
          arquivados&quot;.
        </p>
      )}

      {estado === "arquivar-erro" && (
        <p role="alert" className="auth-error">
          Não foi possível arquivar o caderno.
        </p>
      )}

      {erroArquivo && (
        <p role="alert" className="auth-error">
          Não foi possível verificar se há cadernos arquivados.
        </p>
      )}

      {(cadernos?.length ?? 0) > 1 && (
        <p>
          <Link href={`/grimorios/${id}/ordenar`} className="arcana-link-secundario">
            Organizar cadernos
          </Link>
        </p>
      )}

      {!!arquivados && (
        <p>
          <Link href={`/grimorios/${id}/arquivados`} className="arcana-link-secundario">
            Cadernos arquivados ({arquivados})
          </Link>
        </p>
      )}
      </div>

      {cadernosError ? (
        <p role="alert" className="auth-error">
          Não foi possível carregar seus cadernos.
        </p>
      ) : cadernos?.length ? (
        <div className="grimorios-grid">
          {cadernos.map((caderno) => (
            <article
              key={caderno.id}
              className="portal-panel grimorio-card arcana-item-card"
            >
              <span className="arcana-card-kind">Caderno</span>
              <h2>{caderno.title}</h2>

              {caderno.description && (
                <p className="arcana-descricao">{caderno.description}</p>
              )}

              <Link
                href={`/grimorios/${id}/cadernos/${caderno.id}`}
                className="auth-button"
                aria-label={`Abrir caderno: ${caderno.title}`}
              >
                Abrir caderno
              </Link>

              <PaginaAcaoForm
                action={arquivarCaderno}
                campos={{ grimoire_id: id, notebook_id: caderno.id }}
                acao="Arquivar"
                enviando="Arquivando..."
                titulo={caderno.title}
                tipo="caderno"
              />
            </article>
          ))}
        </div>
      ) : (
        <section className="portal-panel">
          <h2>Cadernos</h2>
          <p>
            {arquivados
              ? "Todos os cadernos deste grimório estão arquivados."
              : erroArquivo
                ? "Nenhum caderno para mostrar."
                : "Este grimório ainda não possui cadernos. Crie o primeiro para organizar seus estudos."}
          </p>
        </section>
      )}

      <section
        id="editar-grimorio"
        className="portal-panel arcana-form-panel"
      >
        <h2>Editar grimório</h2>

        {estado === "grimorio-editado" && (
          <p role="status" className="auth-success">
            Alterações do grimório salvas.
          </p>
        )}

        {estado === "grimorio-invalido" && (
          <p role="alert" className="auth-error">
            Use um nome de 2 a 120 caracteres e uma
            descrição de até 2000 caracteres.
          </p>
        )}

        {estado === "grimorio-erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar as alterações do grimório.
          </p>
        )}

        <form action={editarGrimorio} className="auth-form">
          <input type="hidden" name="grimoire_id" value={id} />

          <label htmlFor="editar-grimorio-nome">
            Nome do grimório
          </label>

          <input
            id="editar-grimorio-nome"
            name="title"
            key={`nome-${grimorio.title}`}
            defaultValue={grimorio.title}
            minLength={2}
            maxLength={120}
            pattern=".*\S.*\S.*"
            title="Use pelo menos 2 caracteres"
            required
          />

          <label htmlFor="editar-grimorio-descricao">
            Descrição (opcional)
          </label>

          <textarea
            id="editar-grimorio-descricao"
            name="description"
            key={`descricao-${grimorio.description}`}
            defaultValue={grimorio.description}
            rows={4}
            maxLength={2000}
          />

          <button type="submit">Salvar alterações</button>
        </form>
      </section>

      <section
        id="recuperar-caderno"
        className="portal-panel arcana-form-panel"
      >
        <h2>Recuperar caderno</h2>
        <p>
          Use o arquivo ZIP baixado em &quot;Baixar caderno completo&quot;. Um
          caderno novo é criado neste grimório, e os que já existem não mudam.
        </p>
        <RecuperarCaderno grimorioId={id} />
      </section>
    </div>
  );
}
