import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ArcanaBreadcrumbs from "../../../../../../breadcrumbs";
import BotaoImprimir from "../../../../../../botao-imprimir";
import LeitorPagina from "../../../../../../../../../components/editor/leitor-pagina";
import { listarImagensConteudo } from "../../../../../../../../../lib/editor/image-storage";
import { listarImagensArmazenadas } from "../../../../../../../../../lib/editor/image-storage-server";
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

  const { count, error: erroTotal } = await supabase
    .from("pages")
    .select("id", { count: "exact", head: true })
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id);

  if (erroTotal) throw new Error("Não foi possível carregar as páginas.");

  const total = count ?? 0;
  const partes = Math.max(1, Math.ceil(total / PAGINAS_POR_PARTE));

  if (parte > partes) notFound();

  const inicio = (parte - 1) * PAGINAS_POR_PARTE;

  // Mesma ordem dos botões de página anterior e próxima do editor.
  const { data: paginas, error } = await supabase
    .from("pages")
    .select("id, title, content")
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .range(inicio, inicio + PAGINAS_POR_PARTE - 1);

  if (error) throw new Error("Não foi possível carregar as páginas.");

  const imagens = await Promise.all(
    paginas.map(async (pagina) =>
      listarImagensConteudo(pagina.content).length
        ? Array.from(
            (await listarImagensArmazenadas(supabase, user.id, pagina.id)) ?? []
          )
        : []
    )
  );

  const base =
    `/grimorios/${id}/cadernos/${cadernoId}/capitulos/${capituloId}`;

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
    </div>
  );
}
