import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../../lib/supabase/server";
import { criarCaderno } from "../../../actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string | string[] }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function NovoCadernoPage({
  params,
  searchParams,
}: Props) {
  const { id } = await params;
  const { estado } = await searchParams;

  if (!uuidPattern.test(id)) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: grimorio, error: grimorioError } =
    await supabase
      .from("grimoires")
      .select("id, title")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

  if (grimorioError) {
    throw new Error("Não foi possível carregar o grimório.");
  }

  if (!grimorio) {
    notFound();
  }

  return (
    <div className="portal-content arcana-library">
      <section className="auth-card portal-panel">
        <h1>Novo caderno</h1>

        <p>Grimório: {grimorio.title}</p>

        {estado === "invalido" && (
          <p role="alert" className="auth-error">
            Informe um título entre 2 e 120 caracteres
            e uma descrição de até 2000 caracteres.
          </p>
        )}

        {estado === "erro" && (
          <p role="alert" className="auth-error">
            Não foi possível criar o caderno.
            Tente novamente.
          </p>
        )}

        <form action={criarCaderno} className="auth-form">
          <input
            type="hidden"
            name="grimoire_id"
            value={id}
          />

          <label htmlFor="title">
            Nome do caderno
          </label>

          <input
            id="title"
            name="title"
            type="text"
            placeholder="Ex.: Estudos gerais"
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
            rows={5}
            maxLength={2000}
            placeholder="Sobre o que será este caderno?"
          />

          <button type="submit">
            Criar caderno
          </button>
        </form>

        <Link href={`/grimorios/${id}`} className="arcana-link-secundario">
          Cancelar e voltar
        </Link>
      </section>
    </div>
  );
}
