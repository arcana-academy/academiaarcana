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

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Bem-vinda à Academia Arcana</h1>

        <p>Sessão autenticada.</p>
        <p>{user.email}</p>

        <form action={sair} className="auth-form">
          <button type="submit">Sair da conta</button>
        </form>
      </section>
    </main>
  );
}