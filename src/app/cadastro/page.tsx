import Link from "next/link";
import CampoSenha from "../../components/campo-senha";
import { cadastrar } from "../auth/actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function CadastroPage({ searchParams }: Props) {
  const { estado } = await searchParams;

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Criar conta</h1>

        {estado === "verifique-email" && (
          <p className="auth-success" role="status">
            Verifique sua caixa de entrada e o spam para confirmar o
            cadastro. Se nada chegar em alguns minutos, o limite de
            envios pode ter sido atingido: espere cerca de uma hora e
            tente de novo. Se este e-mail já tiver uma conta, nenhuma
            mensagem será enviada: <Link href="/login">entre</Link> ou{" "}
            <Link href="/recuperar-senha">recupere a senha</Link>.
          </p>
        )}

        {(estado === "erro" || estado === "invalido") && (
          <p className="auth-error" role="alert">
            Não foi possível concluir o cadastro. Verifique seus dados.
          </p>
        )}

        {estado === "configuracao" && (
          <p className="auth-error" role="alert">
            A confirmação de e-mail precisa ser habilitada.
          </p>
        )}

        <form action={cadastrar} className="auth-form">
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
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />

          <small>Utilize pelo menos 12 caracteres.</small>

          <button type="submit">Criar conta</button>
        </form>

        <p>
          Nesta fase, o cadastro é para maiores de 18 anos. Antes de criar,
          veja{" "}
          <Link href="/privacidade">como seus dados são guardados</Link>.
        </p>

        <p>
          Já possui uma conta?{" "}
          <Link href="/login">Entrar</Link>
        </p>
      </section>
    </main>
  );
}