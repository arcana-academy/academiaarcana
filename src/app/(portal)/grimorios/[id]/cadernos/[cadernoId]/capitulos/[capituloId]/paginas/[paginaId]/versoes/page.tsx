import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import LeitorPagina from "../../../../../../../../../../../components/editor/leitor-pagina";
import { listarImagensConteudo } from "../../../../../../../../../../../lib/editor/image-storage";
import { listarImagensArmazenadas } from "../../../../../../../../../../../lib/editor/image-storage-server";
import { createClient } from "../../../../../../../../../../../lib/supabase/server";
import BotaoEnvio from "../../../../../../../../botao-envio";
import ArcanaBreadcrumbs from "../../../../../../../../breadcrumbs";
import DataLocal from "../../../../../../../../data-local";
import { recuperarVersao } from "../../../../../../../../versao-actions";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
    paginaId: string;
  }>;
  searchParams: Promise<{
    versao?: string | string[];
    estado?: string | string[];
  }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function VersoesPagina({ params, searchParams }: Props) {
  const { id, cadernoId, capituloId, paginaId } = await params;
  const { versao: versaoParam, estado } = await searchParams;

  if (![id, cadernoId, capituloId, paginaId].every(
    (valor) => uuidPattern.test(valor)
  )) {
    notFound();
  }

  if (
    versaoParam !== undefined &&
    (typeof versaoParam !== "string" || !uuidPattern.test(versaoParam))
  ) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [respostaCaderno, respostaCapitulo, respostaPagina] =
    await Promise.all([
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
      supabase
        .from("pages")
        .select("title, updated_at")
        .eq("id", paginaId)
        .eq("chapter_id", capituloId)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

  if (respostaCaderno.error || respostaCapitulo.error || respostaPagina.error) {
    throw new Error("Não foi possível carregar a página.");
  }

  const caderno = respostaCaderno.data;
  const capitulo = respostaCapitulo.data;
  const pagina = respostaPagina.data;

  if (!caderno || !capitulo || !pagina) notFound();

  const urlCaderno = `/grimorios/${id}/cadernos/${cadernoId}`;
  const urlCapitulo = `${urlCaderno}/capitulos/${capituloId}`;
  const urlPagina = `${urlCapitulo}/paginas/${paginaId}`;
  const base = `${urlPagina}/versoes`;

  const { data: versoes, error } = await supabase
    .from("page_versions")
    .select("id, title, replaced_at")
    .eq("page_id", paginaId)
    .eq("user_id", user.id)
    .order("replaced_at", { ascending: false })
    .order("id", { ascending: false });

  const { data: aberta, error: erroAberta } = versaoParam
    ? await supabase
        .from("page_versions")
        .select("id, title, content, replaced_at")
        .eq("id", versaoParam)
        .eq("page_id", paginaId)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null, error: null };

  if (erroAberta) throw new Error("Não foi possível carregar a versão.");
  if (versaoParam && !aberta) notFound();

  const imagens =
    aberta && listarImagensConteudo(aberta.content).length
      ? Array.from(
          (await listarImagensArmazenadas(supabase, user.id, paginaId)) ?? []
        )
      : [];

  return (
    <div className="portal-dashboard arcana-library">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: urlCaderno },
          { label: capitulo.title, href: urlCapitulo },
          { label: pagina.title, href: urlPagina },
          { label: "Versões anteriores" },
        ]}
      />

      <p>
        <Link href={urlPagina} className="arcana-back-link">
          Voltar à página
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>Versões anteriores</h1>
        <p>Página: {pagina.title}</p>
      </header>

      {estado === "erro" && (
        <p role="alert" className="auth-error">
          Não foi possível recuperar a versão. A página não foi alterada.
        </p>
      )}

      {estado === "conflito" && (
        <p role="alert" className="auth-error">
          A página mudou depois que você abriu esta tela, e nada foi alterado.
          Confira o texto atual antes de recuperar a versão.
        </p>
      )}

      {aberta && (
        <section className="arcana-versao-aberta" aria-label="Versão aberta">
          <h2>{aberta.title}</h2>
          <p>
            Texto usado até <DataLocal iso={aberta.replaced_at} />
          </p>

          <form action={recuperarVersao} className="auth-form">
            {Object.entries({
              grimoire_id: id,
              notebook_id: cadernoId,
              chapter_id: capituloId,
              page_id: paginaId,
              version_id: aberta.id,
              expected_updated_at: pagina.updated_at,
            }).map(([nome, valor]) => (
              <input key={nome} type="hidden" name={nome} value={valor} />
            ))}
            <p>O texto atual não se perde: ele entra nesta lista.</p>
            <BotaoEnvio enviando="Recuperando...">
              Recuperar esta versão
            </BotaoEnvio>
          </form>

          <LeitorPagina
            key={aberta.id}
            paginaId={paginaId}
            titulo={aberta.title}
            conteudo={aberta.content}
            imagensArmazenadas={imagens}
          />
        </section>
      )}

      <section className="portal-panel">
        <h2>Versões guardadas</h2>
        <p>
          Ao salvar, o texto anterior fica guardado aqui. Salvamentos seguidos,
          em até 5 minutos, contam como uma edição só. Ficam as 30 versões mais
          recentes.
        </p>

        {error ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar as versões.
          </p>
        ) : versoes.length ? (
          <ul className="arcana-versoes-lista">
            {versoes.map((versao) => (
              <li key={versao.id}>
                <Link
                  href={`${base}?versao=${versao.id}`}
                  aria-current={versao.id === aberta?.id ? "true" : undefined}
                >
                  Usada até <DataLocal iso={versao.replaced_at} />
                </Link>
                <span>{versao.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma versão guardada ainda.</p>
        )}
      </section>
    </div>
  );
}
