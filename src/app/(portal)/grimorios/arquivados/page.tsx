import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import ArquivadosLista, { LIMITE_ARQUIVADOS } from "../arquivados-lista";
import { restaurarGrimorio } from "../arquivar-actions";
import ArcanaBreadcrumbs from "../breadcrumbs";

type Props = {
  searchParams: Promise<{ estado?: string | string[] }>;
};

export default async function GrimoriosArquivados({ searchParams }: Props) {
  const { estado } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: grimorios, count } = await supabase
    .from("grimoires")
    .select("id, title", { count: "exact" })
    .eq("user_id", user.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE_ARQUIVADOS);

  return (
    <div className="portal-dashboard arcana-library arcana-workspace">
      <ArcanaBreadcrumbs
        items={[
          { label: "Grimórios", href: "/grimorios" },
          { label: "Grimórios arquivados" },
        ]}
      />

      <p>
        <Link href="/grimorios" className="arcana-back-link">
          Voltar aos grimórios
        </Link>
      </p>

      <header className="portal-page-header">
        <h1>Grimórios arquivados</h1>
      </header>

      <ArquivadosLista
        tipo="grimório"
        itens={grimorios}
        total={count}
        estado={estado}
        vazio="Nenhum grimório arquivado."
        endereco={(id) => `/grimorios/${id}`}
        campos={(id) => ({ grimoire_id: id })}
        restaurar={restaurarGrimorio}
      />
    </div>
  );
}
