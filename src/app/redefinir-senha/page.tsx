import Link from "next/link";
import CampoSenha from "../../components/campo-senha";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { redefinirSenha } from "../auth/password-actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function RedefinirSenhaPage({
  searchParams,
}: Props) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/recuperar-senha?estado=sessao-invalida");
  }

  const { estado } = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Redefinir senha</h1>

        <p>Conta: {user.email}</p>

        <p>
          Escolha uma nova senha com pelo menos 12 caracteres.
        </p>

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            A senha deve ter entre 12 e 128 caracteres.
          </p>
        )}

        {estado === "diferente" && (
          <p role="alert" className="auth-error">
            As senhas informadas não correspondem.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível atualizar a senha.
            Escolha outra senha ou solicite um novo link.
          </p>
        )}

        <form action={redefinirSenha} className="auth-form">
          <label htmlFor="password">Nova senha</label>

          <CampoSenha
            id="password"
            name="password"
            descricao="nova senha"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />

          <label htmlFor="confirmation">
            Confirmar nova senha
          </label>

          <CampoSenha
            id="confirmation"
            name="confirmation"
            descricao="confirmação"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />

          <button type="submit">Salvar nova senha</button>
        </form>

        <Link href="/login">Voltar ao login</Link>
      </section>
    </main>
  );
}