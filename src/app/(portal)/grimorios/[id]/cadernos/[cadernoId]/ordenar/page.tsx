import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LIMITE_ORDEM } from "../../../../../../../lib/ordem-paginas";
import { createClient } from "../../../../../../../lib/supabase/server";
import ArcanaBreadcrumbs from "../../../../breadcrumbs";
import { salvarOrdemCapitulos } from "../../../../ordem-actions";
import OrdenarForm from "../../../../ordenar-form";
import { carregarSequenciaCapitulos } from "../../../../sequencia-paginas";

type Props = {
  params: Promise<{ id: string; cadernoId: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrdenarCapitulos({
  params,
  searchParams,
}: Props) {
  const { id, cadernoId } = await params;
  const { estado } = await searchParams;

  if (!uuidPattern.test(id) || !uuidPattern.test(cadernoId)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: caderno, error } = await supabase
    .from("notebooks")
    .select("title")
    .eq("id", cadernoId)
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error("Não foi possível carregar o caderno.");

  if (!caderno) notFound();

  const capitulos =
    await carregarSequenciaCapitulos(supabase, user.id, cadernoId);
  const base = `/grimorios/${id}/cadernos/${cadernoId}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimório", href: `/grimorios/${id}` },
          { label: caderno.title, href: base },
          { label: "Organizar capítulos" },
        ]}
      />

      <header className="portal-page-header">
        <h1>Organizar capítulos</h1>
        <p>Caderno: {caderno.title}</p>
      </header>

      <section className="portal-panel arcana-form-panel">
        <p>
          Esta ordem vale para a lista do caderno e para passar de um capítulo
          a outro na leitura. Capítulos novos entram no fim.
        </p>

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar a ordem. Nada foi alterado.
          </p>
        )}

        {!capitulos ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar os capítulos.
          </p>
        ) : capitulos.length > LIMITE_ORDEM ? (
          <p role="alert" className="auth-error">
            É possível organizar até {LIMITE_ORDEM} capítulos por caderno. Mova
            alguns para outro caderno.
          </p>
        ) : capitulos.length < 2 ? (
          <p>O caderno precisa de pelo menos dois capítulos para organizar.</p>
        ) : (
          <OrdenarForm
            action={salvarOrdemCapitulos}
            campos={{ grimoire_id: id, notebook_id: cadernoId }}
            itens={capitulos}
          />
        )}

        <p>
          <Link href={base} className="arcana-link-secundario">Cancelar</Link>
        </p>
      </section>
    </div>
  );
}
