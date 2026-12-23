import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function GrimoriosPage({
  searchParams,
}: Props) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { estado } = await searchParams;

  const { data: grimorios, error } = await supabase
    .from("grimoires")
    .select("id, title, description, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  return (
    <div className="portal-dashboard arcana-library">

      <header className="grimorios-header">

        <div className="portal-page-header">
          <h1>Meus Grimórios</h1>

          <p>
            Organize seus cadernos, capítulos e páginas.
          </p>
        </div>

        <Link
          href="/grimorios/novo"
          className="auth-button"
        >
          + Novo grimório
        </Link>

      </header>

      {estado === "criado" && !error && (
        <p role="status" className="auth-success">
          Grimório criado com sucesso.
        </p>
      )}

      {error ? (
        <p role="alert" className="auth-error">
          Não foi possível carregar seus grimórios.
        </p>
      ) : grimorios?.length ? (
        <div className="grimorios-grid">

          {grimorios.map((grimorio) => (
            <article
              key={grimorio.id}
              className="portal-panel grimorio-card arcana-item-card"
            >
              <span className="arcana-card-kind">Grimório</span>
              <h2>{grimorio.title}</h2>

              {grimorio.description && (
                <p className="arcana-descricao">{grimorio.description}</p>
              )}
              <Link
                href={`/grimorios/${grimorio.id}`}
                className="auth-button"
                aria-label={`Abrir grimório: ${grimorio.title}`}
              >
                Abrir grimório
              </Link>
            </article>
          ))}

        </div>
      ) : (
        <section className="portal-panel">
          <h2>Seus grimórios</h2>

          <p>
            Você ainda não possui nenhum grimório.
            Crie o primeiro para organizar seus estudos.
          </p>
        </section>
      )}

    </div>
  );
}
