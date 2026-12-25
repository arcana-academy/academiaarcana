import Link from "next/link";
import { recuperarSenha } from "../auth/password-actions";
import AbrirLink from "./abrir-link";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function RecuperarSenhaPage({
  searchParams,
}: Props) {
  const { estado } = await searchParams;

  if (estado === "conferindo") {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Recuperar senha</h1>
          <AbrirLink />
        </section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Recuperar senha</h1>

        <p>
          Informe o e-mail cadastrado na Academia Arcana.
        </p>

        {estado === "enviado" && (
          <p role="status" className="auth-success">
            Se o e-mail estiver cadastrado e o envio estiver
            disponível, você receberá um link para redefinir sua senha.
            Verifique também a caixa de spam. Se não chegar, espere
            alguns minutos antes de pedir de novo e use sempre o
            e-mail mais recente.
          </p>
        )}

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Informe um e-mail válido.
          </p>
        )}

        {estado === "link-invalido" && (
          <p role="alert" className="auth-error">
            O link é inválido ou expirou.
            Solicite uma nova recuperação.
          </p>
        )}

        {estado === "sessao-invalida" && (
          <p role="alert" className="auth-error">
            Sua sessão não é válida.
            Solicite um novo link de recuperação.
          </p>
        )}

        <form action={recuperarSenha} className="auth-form">
          <label htmlFor="email">E-mail</label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />

          <button type="submit">
            Enviar link de recuperação
          </button>
        </form>

        <Link href="/login">Voltar ao login</Link>
      </section>
    </main>
  );
}