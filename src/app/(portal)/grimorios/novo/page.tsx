import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import { criarGrimorio } from "../actions";

type Props = {
  searchParams: Promise<{
    estado?: string | string[];
  }>;
};

export default async function NovoGrimorioPage({
  searchParams,
}: Props) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { estado } = await searchParams;

  return (
    <div className="portal-content arcana-library">

      <section className="auth-card portal-panel">

        <h1>Novo grimório</h1>

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Informe um título entre 2 e 120 caracteres
            e uma descrição de até 2000 caracteres.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível criar o grimório.
            Tente novamente.
          </p>
        )}

        <form
          action={criarGrimorio}
          className="auth-form"
        >
          <label htmlFor="title">
            Título do grimório
          </label>

          <input
            id="title"
            name="title"
            type="text"
            placeholder="Ex.: Estudos e descobertas"
            minLength={2}
            maxLength={120}
            required
          />

          <label htmlFor="description">
            Descrição (opcional)
          </label>

          <textarea
            id="description"
            name="description"
            placeholder="Descreva o que deseja estudar."
            rows={5}
            maxLength={2000}
          />

          <button type="submit">
            Criar grimório
          </button>

        </form>

        <Link href="/grimorios" className="arcana-link-secundario">
          Cancelar e voltar
        </Link>

      </section>

    </div>
  );
}