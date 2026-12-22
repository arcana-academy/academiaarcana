import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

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
    <div className="portal-dashboard">
      <header className="portal-page-header">
        <h1>
          {profile?.display_name
            ? `Bem-vinda, ${profile.display_name}!`
            : "Bem-vinda à Academia Arcana"}
        </h1>
      </header>

      {profileError && (
        <p role="alert" className="auth-error">
          Não foi possível carregar seu perfil.
        </p>
      )}

      <section className="portal-panel">
        <h2>Meu perfil</h2>

        <p>
          {profile
            ? "Gerencie seus dados de perfil."
            : "Complete seu perfil na Academia."}
        </p>

        <Link href="/perfil" className="auth-button">
          {profile ? "Editar perfil" : "Criar perfil"}
        </Link>
      </section>
    </div>
  );
}