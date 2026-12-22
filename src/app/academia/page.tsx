import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { sair } from "../auth/actions";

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

  return (
    <main className="auth-page">
      <section className="auth-card">

        <h1>
          {profile?.display_name
            ? `Bem-vinda, ${profile.display_name}!`
            : "Bem-vinda à Academia Arcana"}
        </h1>

        <p>Sessão autenticada.</p>

        <p>{user.email}</p>

        {profileError && (
          <p role="alert" className="auth-error">
            Não foi possível carregar seu perfil.
          </p>
        )}

        {!profileError && !profile && (
          <p>
            Complete seu perfil para personalizar
            sua experiência na Academia.
          </p>
        )}

        <p>
          <Link href="/perfil">
            Meu perfil
          </Link>
        </p>

        <form action={sair} className="auth-form">
          <button type="submit">
            Sair da conta
          </button>
        </form>

      </section>
    </main>
  );
}