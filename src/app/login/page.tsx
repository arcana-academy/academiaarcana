import Link from "next/link";
import { login } from "../auth/actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { estado } = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Entrar na Academia</h1>

        {(estado === "erro" || estado === "invalido") && (
          <p role="alert" className="auth-error">
            Não foi possível entrar. Verifique seus dados.
          </p>
        )}

        {estado === "confirmacao-invalida" && (
          <p role="alert" className="auth-error">
            O link de confirmação é inválido ou expirou.
          </p>
        )}

        <form action={login} className="auth-form">
          <label htmlFor="email">E-mail</label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />

          <label htmlFor="password">Senha</label>

          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />

          <button type="submit">Entrar</button>
        </form>

        <p>
          Ainda não possui uma conta?{" "}
          <Link href="/cadastro">Criar conta</Link>
        </p>

        <Link href="/">Voltar ao início</Link>
      </section>
    </main>
  );
}