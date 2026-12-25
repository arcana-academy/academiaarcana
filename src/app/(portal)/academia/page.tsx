import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { listarPaginasRecentes } from "./paginas-recentes";

export default async function AcademiaPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", user.id)
      .maybeSingle();

  const recentes = await listarPaginasRecentes(supabase, user.id);

  return (
    <div className="portal-dashboard arcana-library">
      <header className="portal-page-header">
        <h1>
          {profile?.display_name
            ? `Boas-vindas, ${profile.display_name}!`
            : "Boas-vindas à Academia Arcana"}
        </h1>
      </header>

      {profileError && (
        <p role="alert" className="auth-error">
          Não foi possível carregar seu perfil.
        </p>
      )}

      <section
        className="arcana-collection"
        aria-labelledby="continuar-titulo"
      >
        <h2 id="continuar-titulo">Continuar de onde parou</h2>

        {!recentes ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar suas páginas recentes.
          </p>
        ) : recentes.length ? (
          <div className="grimorios-grid">
            {recentes.map((pagina, indice) => (
              <article
                key={pagina.id}
                className="portal-panel grimorio-card arcana-item-card"
              >
                <h3>{pagina.titulo}</h3>
                <p>{pagina.local}</p>

                <Link
                  href={pagina.href}
                  className={
                    indice ? "auth-button arcana-botao-discreto" : "auth-button"
                  }
                  aria-label={`Continuar página: ${pagina.titulo}`}
                >
                  Continuar
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="portal-panel">
            <p>
              Você ainda não tem páginas. Abra um grimório, escolha um
              caderno e um capítulo e crie a primeira.
            </p>

            <Link href="/grimorios" className="auth-button">
              Ir para os grimórios
            </Link>
          </div>
        )}
      </section>

      <section className="portal-panel">
        <h2>Meu perfil</h2>

        <p>
          {profile
            ? "Gerencie seus dados de perfil."
            : "Complete seu perfil na Academia."}
        </p>

        <Link href="/perfil" className="auth-button arcana-botao-discreto">
          {profile ? "Editar perfil" : "Criar perfil"}
        </Link>
      </section>
    </div>
  );
}