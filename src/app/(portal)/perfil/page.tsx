import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { salvarPerfil } from "./actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function PerfilPage({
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

  const { data: profile, error: profileError } =
    await supabase
      .from("profiles")
      .select("display_name")
      .eq("user_id", user.id)
      .maybeSingle();

  return (
    <div className="portal-content arcana-library">
      <section className="auth-card portal-panel">
        <h1>Meu perfil</h1>

        <p>
          E-mail da conta:
          <br />
          {user.email}
        </p>

        {estado === "salvo" && !profileError && (
          <p role="status" className="auth-success">
            Perfil salvo com sucesso.
          </p>
        )}

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            O nome deve ter entre 2 e 80 caracteres.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível salvar o perfil.
            Tente novamente.
          </p>
        )}

        {profileError ? (
          <p role="alert" className="auth-error">
            Não foi possível carregar o perfil.
            Tente novamente mais tarde.
          </p>
        ) : (
          <form action={salvarPerfil} className="auth-form">
            <label htmlFor="display_name">
              Nome de exibição
            </label>

            <input
              id="display_name"
              name="display_name"
              type="text"
              autoComplete="nickname"
              defaultValue={profile?.display_name ?? ""}
              minLength={2}
              maxLength={80}
              required
            />

            <button type="submit">
              Salvar perfil
            </button>
          </form>
        )}

        <Link href="/academia" className="arcana-link-secundario">
          Voltar ao Início
        </Link>
        <p>
          <Link href="/privacidade" className="arcana-link-secundario">
            Privacidade
          </Link>
        </p>
      </section>
    </div>
  );
}

