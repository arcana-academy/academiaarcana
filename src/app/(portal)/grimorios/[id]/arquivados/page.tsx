import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../lib/supabase/server";
import ArquivadosLista, { LIMITE_ARQUIVADOS } from "../../arquivados-lista";
import { restaurarCaderno } from "../../arquivar-actions";
import ArcanaBreadcrumbs from "../../breadcrumbs";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CadernosArquivados({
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

  const { data: cadernos, count } = await supabase
    .from("notebooks")
    .select("id, title", { count: "exact" })
    .eq("grimoire_id", id)
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE_ARQUIVADOS);

  const base = `/grimorios/${id}`;

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: grimorio.title, href: base },
          { label: "Cadernos arquivados" },
        ]}
      />

      <p>
        <Link href={base} className="arcana-back-link">
          Voltar ao grimório
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>Cadernos arquivados</h1>
        <p>Grimório: {grimorio.title}</p>
      </header>

      <ArquivadosLista
        tipo="caderno"
        itens={cadernos}
        total={count}
        estado={estado}
        vazio="Nenhum caderno arquivado neste grimório."
        endereco={(cadernoId) => `${base}/cadernos/${cadernoId}`}
        campos={(cadernoId) => ({
          grimoire_id: id,
          notebook_id: cadernoId,
        })}
        restaurar={restaurarCaderno}
      />
    </div>
  );
}
