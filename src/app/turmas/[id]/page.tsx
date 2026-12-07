import Link from "next/link";
import { notFound } from "next/navigation";

import { ArcanaPage } from "@/components/layout/ArcanaPage";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import {
  MAX_STUDENTS,
  SupabaseClassroomRepository,
  type ClassroomDetail,
  type ClassroomStudent,
} from "@/infrastructure/supabase/classrooms/classroom-repository";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { createClient } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo/site-metadata";

import {
  archiveClassroomAction,
  leaveClassroomAction,
  setStudentStatusAction,
} from "../actions";
import { TurmasNotice } from "../TurmasNotice";

export const metadata = pageMetadata("/turmas");

type TurmaPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ aviso?: string | string[] }>;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_LABEL: Record<ClassroomStudent["status"], string> = {
  active: "Na turma",
  left: "Saiu",
  removed: "Removido",
};

/** Data no formato brasileiro (dd/mm/aaaa). */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}

/** Botão de remover (aluno ativo) ou readmitir (aluno removido). */
function StudentStatusForm({
  classroomId,
  student,
  label,
}: {
  classroomId: string;
  student: ClassroomStudent;
  label: string;
}) {
  const removing = student.status === "active";
  return (
    <form action={setStudentStatusAction}>
      <input type="hidden" name="classroomId" value={classroomId} />
      <input type="hidden" name="studentId" value={student.memberId} />
      <input type="hidden" name="status" value={removing ? "removed" : "active"} />
      <button className="aa-button aa-button-secondary" type="submit">
        {removing ? `Remover ${label}` : `Readmitir ${label}`}
      </button>
    </form>
  );
}

/** Uma linha da lista de alunos, sem nome nem e-mail (AA-011). */
function StudentRow({
  student,
  position,
  room,
}: {
  student: ClassroomStudent;
  position: number;
  room: ClassroomDetail;
}) {
  const label = `Aluno ${position}`;
  const canChange = room.isOwner && !room.archived && student.status !== "left";

  return (
    <li className="aa-turmas-student">
      <span className="aa-turmas-title">{label}</span>
      <span className="aa-state-copy">
        Entrou em {formatDate(student.joinedAt)} · {STATUS_LABEL[student.status]}
      </span>
      {canChange ? (
        <StudentStatusForm classroomId={room.id} student={student} label={label} />
      ) : null}
    </li>
  );
}

/** O que quem ensina vê: código, alunos e arquivar. */
function TeacherSection({ room }: { room: ClassroomDetail }) {
  return (
    <>
      <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-codigo">
        <h2 id="turma-codigo">Código para os alunos</h2>
        {room.archived ? (
          <p className="aa-state-copy">
            Esta turma está arquivada: o código não aceita mais ninguém.
          </p>
        ) : (
          <>
            <p className="aa-turmas-code" aria-describedby="turma-codigo-ajuda">
              {room.joinCode}
            </p>
            <p id="turma-codigo-ajuda" className="aa-field-description">
              Quem tiver este código e uma conta na Academia Arcana entra na turma em
              Turmas → Entrar em uma turma.
            </p>
          </>
        )}
      </section>

      <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-alunos">
        <h2 id="turma-alunos">Alunos</h2>
        <p className="aa-field-description">
          Por privacidade, nomes e e-mails dos alunos ainda não aparecem aqui. Eles
          dependem da revisão de proteção de dados de menores (AA-011).
        </p>
        {room.students.length >= MAX_STUDENTS ? (
          <p className="aa-field-description">
            Mostrando os primeiros {MAX_STUDENTS} alunos, em ordem de entrada.
          </p>
        ) : null}
        {room.students.length === 0 ? (
          <p className="aa-state-copy">Nenhum aluno entrou ainda.</p>
        ) : (
          <ol className="aa-turmas-list">
            {room.students.map((student, index) => (
              <StudentRow
                key={student.memberId}
                student={student}
                position={index + 1}
                room={room}
              />
            ))}
          </ol>
        )}
      </section>

      {room.isOwner && !room.archived ? (
        <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-arquivar">
          <h2 id="turma-arquivar">Arquivar turma</h2>
          <p className="aa-field-description">
            Arquivar fecha a entrada de novos alunos. Quem já está na turma continua vendo-a.
          </p>
          <form action={archiveClassroomAction}>
            <input type="hidden" name="classroomId" value={room.id} />
            <button className="aa-button aa-button-secondary" type="submit">
              Arquivar esta turma
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
}

/** O que o aluno vê: desde quando participa e o botão de sair. */
function StudentSection({ room }: { room: ClassroomDetail }) {
  return (
    <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-participacao">
      <h2 id="turma-participacao">Sua participação</h2>
      <p className="aa-state-copy">
        Você está nesta turma desde {formatDate(room.joinedAt)}. Os colegas não veem
        que você participa, e você não vê os colegas.
      </p>
      <form action={leaveClassroomAction}>
        <input type="hidden" name="classroomId" value={room.id} />
        <button className="aa-button aa-button-secondary" type="submit">
          Sair da turma
        </button>
      </form>
    </section>
  );
}

/** Textos do topo da página conforme o papel e o estado da turma. */
function pageCopy(room: ClassroomDetail) {
  return {
    eyebrow: room.role === "teacher" ? "Turma · você ensina" : "Turma · você estuda",
    title: room.title,
    description: room.archived
      ? "Turma arquivada."
      : "Atividades, materiais e conversa da turma chegam nos próximos lotes.",
  };
}

/** Falha ao ler a turma: avisa sem detalhes internos e oferece tentar de novo. */
function TurmaUnavailable({ id }: { id: string }) {
  return (
    <AuthenticatedShell currentPath="/turmas">
      <ArcanaPage
        eyebrow="Turma"
        title="Turma indisponível agora"
        description="Houve uma falha ao ler os dados da turma."
      >
        <div role="alert">
          <p className="aa-state-copy">
            Não foi possível carregar esta turma. Tente de novo em instantes.
          </p>
        </div>
        <p>
          <Link href={`/turmas/${id}`} className="aa-button aa-button-primary">
            Tentar de novo
          </Link>{" "}
          <Link href="/turmas" className="aa-button aa-button-secondary">
            Voltar para Turmas
          </Link>
        </p>
      </ArcanaPage>
    </AuthenticatedShell>
  );
}

/** Página /turmas/[id]: detalhes de uma turma em que a pessoa participa. */
export default async function TurmaPage({ params, searchParams }: TurmaPageProps) {
  const claims = await requireAuthenticatedUser();
  const { id } = await params;
  const query = (await searchParams) ?? {};
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  let room: ClassroomDetail | null;
  try {
    room = await new SupabaseClassroomRepository(supabase).getClassroom(id, claims.sub);
  } catch {
    return <TurmaUnavailable id={id} />;
  }
  if (!room) notFound();

  const Section = room.role === "teacher" ? TeacherSection : StudentSection;

  return (
    <AuthenticatedShell currentPath="/turmas">
      <ArcanaPage {...pageCopy(room)}>
        <TurmasNotice value={query.aviso} />
        <Section room={room} />
        <p>
          <Link href="/turmas" className="aa-button aa-button-secondary">
            Voltar para Turmas
          </Link>
        </p>
      </ArcanaPage>
    </AuthenticatedShell>
  );
}
