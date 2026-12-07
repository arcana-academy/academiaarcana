import Link from "next/link";

import { ArcanaPage } from "@/components/layout/ArcanaPage";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import {
  MAX_CLASSROOMS,
  SupabaseClassroomRepository,
  type ClassroomSummary,
} from "@/infrastructure/supabase/classrooms/classroom-repository";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { createClient } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo/site-metadata";

import { createClassroomAction, joinClassroomAction } from "./actions";
import { TurmasNotice } from "./TurmasNotice";

export const metadata = pageMetadata("/turmas");

type TurmasPageProps = {
  searchParams?: Promise<{ aviso?: string | string[] }>;
};

const PAGE_COPY = {
  eyebrow: "Academia",
  title: "Turmas",
  description:
    "Crie uma turma para ensinar ou entre na turma de alguém com o código que essa pessoa compartilhou.",
};

/** Aviso de falha de leitura, com botão para tentar de novo. */
function ClassroomsUnavailable() {
  return (
    <div role="alert">
      <p>Não foi possível carregar suas turmas agora.</p>
      <form action="/turmas" method="get">
        <button className="aa-button aa-button-secondary" type="submit">
          Tentar novamente
        </button>
      </form>
    </div>
  );
}

/** Lista das turmas da pessoa, com o papel dela em cada uma. */
function ClassroomList({ rooms }: { rooms: ClassroomSummary[] }) {
  if (rooms.length === 0) {
    return (
      <p className="aa-state-copy">
        Você ainda não participa de nenhuma turma. Crie uma ou entre com um código.
      </p>
    );
  }

  return (
    <ul className="aa-turmas-list">
      {rooms.map((room) => (
        <li key={room.id}>
          <Link href={`/turmas/${room.id}`} className="aa-turmas-link">
            <span className="aa-turmas-title">{room.title}</span>
            <span className="aa-badge">
              {room.role === "teacher" ? "Você ensina" : "Você estuda"}
            </span>
            {room.archived ? <span className="aa-badge">Arquivada</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Formulário "Entrar em uma turma" com o código de 8 caracteres. */
function JoinClassroomForm() {
  return (
    <form action={joinClassroomAction} className="aa-form">
      <label htmlFor="turmas-codigo">Código da turma</label>
      <p id="turmas-codigo-ajuda" className="aa-field-description">
        São 8 letras e números, como ABCD2345. Peça o código a quem ensina na turma.
      </p>
      <input
        id="turmas-codigo"
        name="code"
        className="aa-input"
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        aria-describedby="turmas-codigo-ajuda"
      />
      <button className="aa-button aa-button-primary" type="submit">
        Entrar na turma
      </button>
    </form>
  );
}

/** Formulário "Criar uma turma". */
function CreateClassroomForm() {
  return (
    <form action={createClassroomAction} className="aa-form">
      <label htmlFor="turmas-nome">Nome da turma</label>
      <p id="turmas-nome-ajuda" className="aa-field-description">
        Por exemplo: Matemática 9º ano, manhã. Você recebe um código para compartilhar.
      </p>
      <input
        id="turmas-nome"
        name="title"
        className="aa-input"
        required
        maxLength={120}
        aria-describedby="turmas-nome-ajuda"
      />
      <button className="aa-button aa-button-primary" type="submit">
        Criar turma
      </button>
    </form>
  );
}

/** Página /turmas: minhas turmas, entrar com código e criar turma. */
export default async function TurmasPage({ searchParams }: TurmasPageProps) {
  const claims = await requireAuthenticatedUser();
  const params = (await searchParams) ?? {};
  const supabase = await createClient();

  let rooms: ClassroomSummary[] | null = null;
  try {
    rooms = await new SupabaseClassroomRepository(supabase).listMyClassrooms(claims.sub);
  } catch {
    // Uma falha de leitura não quer dizer que a pessoa não tem turmas.
  }

  return (
    <AuthenticatedShell currentPath="/turmas">
      <ArcanaPage {...PAGE_COPY}>
        <TurmasNotice value={params.aviso} />

        <section className="aa-surface aa-sanctuary-section" aria-labelledby="turmas-minhas">
          <h2 id="turmas-minhas">Suas turmas</h2>
          {rooms === null ? <ClassroomsUnavailable /> : <ClassroomList rooms={rooms} />}
          {rooms && rooms.length >= MAX_CLASSROOMS ? (
            <p className="aa-field-description">
              Mostrando as {MAX_CLASSROOMS} turmas mais recentes.
            </p>
          ) : null}
        </section>

        <section className="aa-surface aa-sanctuary-section" aria-labelledby="turmas-entrar">
          <h2 id="turmas-entrar">Entrar em uma turma</h2>
          <JoinClassroomForm />
        </section>

        <section className="aa-surface aa-sanctuary-section" aria-labelledby="turmas-criar">
          <h2 id="turmas-criar">Criar uma turma</h2>
          <CreateClassroomForm />
        </section>
      </ArcanaPage>
    </AuthenticatedShell>
  );
}
