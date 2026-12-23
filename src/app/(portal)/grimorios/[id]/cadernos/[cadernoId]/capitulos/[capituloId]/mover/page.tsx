import ArcanaBreadcrumbs from "../../../../../../breadcrumbs";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../../../../lib/supabase/server";
import { listarCadernosDestino } from "../../../../../../destinos";
import { moverCapitulo } from "../../../../../../mover-actions";
import MoverForm from "../../../../../../mover-form";

type Props = {
  params: Promise<{
    id: string;
    cadernoId: string;
    capituloId: string;
  }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function MoverCapituloPage({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId, capituloId } = await params;
  const { estado } = await searchParams;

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

  const grupos = await listarCadernosDestino(supabase, user.id, caderno.id);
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
          { label: "Mover capítulo" },
        ]}
      />

      <header className="portal-page-header">
        <h1>Mover capítulo</h1>
        <p>Capítulo: {capitulo.title}</p>
      </header>

      <section className="portal-panel arcana-form-panel">
        <p>
          Todas as páginas do capítulo vão junto. Se alguma estiver aberta
          em outra aba, salve antes de mover.
        </p>

        <MoverForm
          action={moverCapitulo}
          campos={{
            grimoire_id: id,
            notebook_id: cadernoId,
            chapter_id: capituloId,
          }}
          rotulo="Caderno de destino"
          botao="Mover capítulo"
          semDestino="Não há outro caderno. Crie um caderno antes de mover o capítulo."
          grupos={grupos}
          estado={estado}
          voltar={urlCapitulo}
        />
      </section>
    </div>
  );
}
