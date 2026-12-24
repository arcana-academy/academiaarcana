import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ArcanaBreadcrumbs from "../../../../../../breadcrumbs";
import BotaoImprimir from "../../../../../../botao-imprimir";
import {
  carregarSequencia,
  carregarSequenciaCapitulos,
} from "../../../../../../sequencia-paginas";
import LeitorPagina from "../../../../../../../../../components/editor/leitor-pagina";
import { listarImagensConteudo } from "../../../../../../../../../lib/editor/image-storage";
import { listarImagensArmazenadas } from "../../../../../../../../../lib/editor/image-storage-server";
import { ordenarPelaLista } from "../../../../../../../../../lib/ordem-paginas";
import { createClient } from "../../../../../../../../../lib/supabase/server";

type Props = {
  params: Promise<{ id: string; cadernoId: string; capituloId: string }>;
  searchParams: Promise<{ parte?: string | string[] }>;
};

const PAGINAS_POR_PARTE = 10;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function LerCapitulo({ params, searchParams }: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { parte: parteParam } = await searchParams;
  const parte =
    typeof parteParam === "string" && /^[1-9]\d{0,4}$/.test(parteParam)
      ? Number(parteParam)
      : 1;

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

  const [sequencia, capitulos] = await Promise.all([
    carregarSequencia(supabase, user.id, capituloId),
    carregarSequenciaCapitulos(supabase, user.id, cadernoId),
  ]);

  if (!sequencia) throw new Error("Não foi possível carregar as páginas.");

  const partes = Math.max(1, Math.ceil(sequencia.length / PAGINAS_POR_PARTE));

  if (parte > partes) notFound();

  const inicio = (parte - 1) * PAGINAS_POR_PARTE;

  const ids = sequencia
    .slice(inicio, inicio + PAGINAS_POR_PARTE)
    .map((pagina) => pagina.id);

  const { data, error } = await supabase
    .from("pages")
    .select("id, title, content")
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .in("id", ids);

  if (error) throw new Error("Não foi possível carregar as páginas.");

  const paginas = ordenarPelaLista(data, ids);

  const imagens = await Promise.all(
    paginas.map(async (pagina) =>
      listarImagensConteudo(pagina.content).length
        ? Array.from(
            (await listarImagensArmazenadas(supabase, user.id, pagina.id)) ?? []
          )
        : []
    )
  );

  const urlCapitulos = `/grimorios/${id}/cadernos/${cadernoId}/capitulos`;
  const base = `${urlCapitulos}/${capituloId}`;
  const posicao =
    capitulos?.findIndex((item) => item.id === capituloId) ?? -1;
  const anterior = capitulos?.[posicao - 1];
  const proximo = posicao >= 0 ? capitulos?.[posicao + 1] : undefined;

  return (
    <div className="portal-dashboard arcana-library arcana-leitura">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          {
            label: caderno.title,
            href: `/grimorios/${id}/cadernos/${cadernoId}`,
          },
          { label: capitulo.title, href: base },
          { label: "Leitura" },
        ]}
      />

      <p className="arcana-leitura-controle">
        <Link href={base} className="arcana-back-link">
          Voltar ao capítulo
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>{capitulo.title}</h1>
        <p>
          Caderno: {caderno.title}
          {partes > 1 && ` · Parte ${parte} de ${partes}`}
        </p>
      </header>

      {paginas.length ? (
        <>
          <div className="arcana-leitura-controle">
            <BotaoImprimir />
            {partes > 1 && (
              <p>Cada parte mostra até {PAGINAS_POR_PARTE} páginas e é impressa separadamente.</p>
            )}
          </div>

          {paginas.map((pagina, indice) => (
            <article key={pagina.id} className="arcana-leitura-pagina">
              <header>
                <h2>{pagina.title}</h2>
                <Link
                  href={`${base}/paginas/${pagina.id}`}
                  className="arcana-link-secundario arcana-leitura-controle"
                  aria-label={`Editar página: ${pagina.title}`}
                >
                  Editar
                </Link>
              </header>
              <LeitorPagina
                paginaId={pagina.id}
                titulo={pagina.title}
                conteudo={pagina.content}
                imagensArmazenadas={imagens[indice]}
              />
            </article>
          ))}
        </>
      ) : (
        <section className="portal-panel">
          <p>Este capítulo ainda não tem páginas para ler.</p>
        </section>
      )}

      {partes > 1 && (
        <nav
          className="arcana-quick-nav arcana-leitura-controle"
          aria-label="Partes do capítulo"
        >
          {parte > 1 && (
            <a href={`${base}/ler?parte=${parte - 1}`}>← Parte anterior</a>
          )}
          {parte < partes && (
            <a href={`${base}/ler?parte=${parte + 1}`}>Próxima parte →</a>
          )}
        </nav>
      )}

      {(anterior || proximo) && (
        <nav
          className="arcana-page-sequence arcana-leitura-controle"
          aria-label="Navegação entre capítulos na ordem do caderno"
        >
          {anterior ? (
            <a
              href={`${urlCapitulos}/${anterior.id}/ler`}
              className="arcana-page-sequence-link"
            >
              <span>← Capítulo anterior</span>
              <strong>{anterior.title}</strong>
            </a>
          ) : (
            <span className="arcana-page-sequence-empty">
              Primeiro capítulo do caderno
            </span>
          )}
          {proximo ? (
            <a
              href={`${urlCapitulos}/${proximo.id}/ler`}
              className="arcana-page-sequence-link"
            >
              <span>Próximo capítulo →</span>
              <strong>{proximo.title}</strong>
            </a>
          ) : (
            <span className="arcana-page-sequence-empty">
              Último capítulo do caderno
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
