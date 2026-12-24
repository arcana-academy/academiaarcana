import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LIMITE_ORDEM } from "../../../../../../../../../lib/ordem-paginas";
import { createClient } from "../../../../../../../../../lib/supabase/server";
import ArcanaBreadcrumbs from "../../../../../../breadcrumbs";
import { salvarOrdemPaginas } from "../../../../../../ordem-actions";
import OrdenarForm from "../../../../../../ordenar-form";
import { carregarSequencia } from "../../../../../../sequencia-paginas";

type Props = {
  params: Promise<{ id: string; cadernoId: string; capituloId: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrdenarPaginas({ params, searchParams }: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId, capituloId].every((valor) => uuidPattern.test(valor))) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [{ data: caderno }, { data: capitulo }] = await Promise.all([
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

  if (!caderno || !capitulo) notFound();

  const paginas = await carregarSequencia(supabase, user.id, capituloId);
  const urlCaderno = `/grimorios/${id}/cadernos/${cadernoId}`;
  const base = `${urlCaderno}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: urlCaderno },
          { label: capitulo.title, href: base },
          { label: "Organizar páginas" },
        ]}
      />

      <header className="portal-page-header">
        <h1>Organizar páginas</h1>
        <p>Capítulo: {capitulo.title}</p>
      </header>

      <section className="portal-panel arcana-form-panel">
        <p>
          Esta ordem vale para a leitura do capítulo e para os botões de página
          anterior e próxima. Páginas novas entram no fim.
        </p>

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar a ordem. Nada foi alterado.
          </p>
        )}

        {!paginas ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar as páginas.
          </p>
        ) : paginas.length > LIMITE_ORDEM ? (
          <p role="alert" className="auth-error">
            É possível organizar até {LIMITE_ORDEM} páginas por capítulo. Mova
            algumas para outro capítulo.
          </p>
        ) : paginas.length < 2 ? (
          <p>O capítulo precisa de pelo menos duas páginas para organizar.</p>
        ) : (
          <OrdenarForm
            action={salvarOrdemPaginas}
            campos={{
              grimoire_id: id,
              notebook_id: cadernoId,
              chapter_id: capituloId,
            }}
            paginas={paginas}
          />
        )}

        <p>
          <Link href={base} className="arcana-link-secundario">Cancelar</Link>
        </p>
      </section>
    </div>
  );
}
