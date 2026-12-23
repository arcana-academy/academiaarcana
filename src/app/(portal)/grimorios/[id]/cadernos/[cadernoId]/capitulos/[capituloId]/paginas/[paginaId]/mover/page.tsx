import ArcanaBreadcrumbs from "../../../../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../../../lib/supabase/server";
import { listarCapitulosDestino } from "../../../../../../../../destinos";
import { moverPagina } from "../../../../../../../../mover-actions";
import MoverForm from "../../../../../../../../mover-form";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
    paginaId: string;
  }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MoverPaginaPage({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId, paginaId } = await params;
  const { estado } = await searchParams;

  if (![id, cadernoId, capituloId, paginaId].every(
    (value) => uuidPattern.test(value)
  )) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: caderno } = await supabase
    .from("notebooks")
    .select("id, title")
    .eq("id", cadernoId)
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!caderno) notFound();

  const { data: capitulo } = await supabase
    .from("chapters")
    .select("id, title")
    .eq("id", capituloId)
    .eq("notebook_id", cadernoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!capitulo) notFound();

  const { data: pagina } = await supabase
    .from("pages")
    .select("id, title")
    .eq("id", paginaId)
    .eq("chapter_id", capituloId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!pagina) notFound();

  const grupos = await listarCapitulosDestino(supabase, user.id, capitulo.id);
  const urlCaderno = `/grimorios/${id}/cadernos/${cadernoId}`;
  const urlCapitulo = `${urlCaderno}/capitulos/${capituloId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: urlCaderno },
          { label: capitulo.title, href: urlCapitulo },
          { label: "Mover página" },
        ]}
      />

      <header className="portal-page-header">
        <h1>Mover página</h1>
        <p>Página: {pagina.title}</p>
      </header>

      <section className="portal-panel arcana-form-panel">
        <p>
          O texto e as imagens da página não mudam. Se ela estiver aberta
          em outra aba, salve antes de mover.
        </p>

        <MoverForm
          action={moverPagina}
          campos={{
            grimoire_id: id,
            notebook_id: cadernoId,
            chapter_id: capituloId,
            page_id: paginaId,
          }}
          rotulo="Capítulo de destino"
          botao="Mover página"
          semDestino="Não há outro capítulo. Crie um capítulo antes de mover a página."
          grupos={grupos}
          estado={estado}
          voltar={urlCapitulo}
        />
      </section>
    </div>
  );
}
