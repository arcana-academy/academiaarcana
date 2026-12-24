import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LIMITE_ORDEM } from "../../../../../lib/ordem-paginas";
import { createClient } from "../../../../../lib/supabase/server";
import ArcanaBreadcrumbs from "../../breadcrumbs";
import { salvarOrdemCadernos } from "../../ordem-actions";
import OrdenarForm from "../../ordenar-form";
import { carregarSequenciaCadernos } from "../../sequencia-paginas";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrdenarCadernos({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const { estado } = await searchParams;

  if (!uuidPattern.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: grimorio, error } = await supabase
    .from("grimoires")
    .select("title")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw new Error("Não foi possível carregar o grimório.");

  if (!grimorio) notFound();

  const cadernos = await carregarSequenciaCadernos(supabase, user.id, id);
  const base = `/grimorios/${id}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: grimorio.title, href: base },
          { label: "Organizar cadernos" },
        ]}
      />

      <header className="portal-page-header">
        <h1>Organizar cadernos</h1>
        <p>Grimório: {grimorio.title}</p>
      </header>

      <section className="portal-panel arcana-form-panel">
        <p>
          Esta ordem vale para a lista do grimório. Cadernos novos entram no
          fim.
        </p>

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar a ordem. Nada foi alterado.
          </p>
        )}

        {!cadernos ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar os cadernos.
          </p>
        ) : cadernos.length > LIMITE_ORDEM ? (
          <p role="alert" className="auth-error">
            É possível organizar até {LIMITE_ORDEM} cadernos por grimório.
            Arquive alguns para organizar os demais.
          </p>
        ) : cadernos.length < 2 ? (
          <p>O grimório precisa de pelo menos dois cadernos para organizar.</p>
        ) : (
          <OrdenarForm
            action={salvarOrdemCadernos}
            campos={{ grimoire_id: id }}
            itens={cadernos}
          />
        )}

        <p>
          <Link href={base} className="arcana-link-secundario">Cancelar</Link>
        </p>
      </section>
    </div>
  );
}
