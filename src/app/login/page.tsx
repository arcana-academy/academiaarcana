import Link from "next/link";
import CampoSenha from "../../components/campo-senha";
import { login } from "../auth/actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function LoginPage({
  searchParams,
}: Props) {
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

        {estado === "senha-alterada" && (
          <p role="status" className="auth-success">
            Sua senha foi atualizada.
            Entre utilizando a nova senha.
          </p>
        )}

        {estado === "senha-alterada-sessao" && (
          <p role="alert" className="auth-error">
            Sua senha foi atualizada, mas não foi possível
            confirmar o encerramento de todas as sessões.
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

          <CampoSenha
            id="password"
            name="password"
            autoComplete="current-password"
            required
          />

          <button type="submit">Entrar</button>
        </form>

        <p>
          <Link href="/recuperar-senha">
            Esqueci minha senha
          </Link>
        </p>

        <p>
          Ainda não possui uma conta?{" "}
          <Link href="/cadastro">Criar conta</Link>
        </p>

        <p>
          <Link href="/privacidade">Privacidade</Link>
        </p>

        <Link href="/">Voltar ao início</Link>
      </section>
    </main>
  );
}