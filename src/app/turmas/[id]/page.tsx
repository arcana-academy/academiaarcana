import Link from "next/link";
import { notFound } from "next/navigation";

import { ArcanaPage } from "@/components/layout/ArcanaPage";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import {
  type BoardPage,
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
import { ClassroomBoard } from "./ClassroomBoard";

export const metadata = pageMetadata("/turmas");

type TurmaPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{
    aviso?: string | string[];
    pagina?: string | string[];
    mural?: string | string[];
  }>;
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
  studentPage,
}: {
  classroomId: string;
  student: ClassroomStudent;
  label: string;
  studentPage: number;
}) {
  const removing = student.status === "active";
  return (
    <form action={setStudentStatusAction}>
      <input type="hidden" name="classroomId" value={classroomId} />
      <input type="hidden" name="studentId" value={student.memberId} />
      {studentPage > 1 ? <input type="hidden" name="pagina" value={studentPage} /> : null}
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
  studentPage,
}: {
  student: ClassroomStudent;
  position: number;
  room: ClassroomDetail;
  studentPage: number;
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
        <StudentStatusForm classroomId={room.id} student={student} label={label} studentPage={studentPage} />
      ) : null}
    </li>
  );
}

/** Render one page without exposing names or email addresses. */
function StudentList({ room, studentPage }: { room: ClassroomDetail; studentPage: number }) {
  return room.students.length === 0 ? (
          <p className="aa-state-copy">{studentPage === 1 ? "Nenhum aluno entrou ainda." : "Não há alunos nesta página."}</p>
        ) : (
          <ol className="aa-turmas-list">
            {room.students.map((student, index) => (
              <StudentRow
                key={student.memberId}
                student={student}
                position={(studentPage - 1) * MAX_STUDENTS + index + 1}
                room={room}
                studentPage={studentPage}
              />
            ))}
          </ol>
  );
}

/** Links for navigating the bounded student list. */
function StudentPagination({ room, studentPage }: { room: ClassroomDetail; studentPage: number }) {
  const hasPrevious = studentPage > 1;
  const hasNext = room.hasMoreStudents && studentPage < 10_000;
  if (!hasPrevious && !hasNext) return null;
  return (
    <nav aria-label="Paginação de alunos">
      {hasPrevious ? (
        <Link href={`/turmas/${room.id}?pagina=${studentPage - 1}`}>Página anterior</Link>
      ) : null}
      {hasPrevious && hasNext ? " " : null}
      {hasNext ? (
        <Link href={`/turmas/${room.id}?pagina=${studentPage + 1}`}>Próxima página</Link>
      ) : null}
    </nav>
  );
}

/** Lista paginada sem expor nomes ou e-mails dos estudantes. */
function TeacherStudents({ room, studentPage }: { room: ClassroomDetail; studentPage: number }) {
  return (
      <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-alunos">
        <h2 id="turma-alunos">Alunos</h2>
        <p className="aa-field-description">
          Por privacidade, nomes e e-mails dos alunos ainda não aparecem aqui. Eles
          dependem da revisão de proteção de dados de menores (AA-011).
        </p>
        <p className="aa-field-description">Página {studentPage}, em ordem de entrada.</p>
        <StudentList room={room} studentPage={studentPage} />
        <StudentPagination room={room} studentPage={studentPage} />
      </section>
  );
}

/** O que quem ensina vê: código, alunos e arquivar. */
function TeacherSection({ room, studentPage }: { room: ClassroomDetail; studentPage: number }) {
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

      <TeacherStudents room={room} studentPage={studentPage} />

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
      : "Mural da turma aberto. Atividades e materiais chegam nos próximos lotes.",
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

/** Número de página vindo da URL (1 a `max`); qualquer outra coisa vira 1. */
function pageNumber(value: string | string[] | undefined, max: number): number {
  const parsed = typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) ? Number(value) : 1;
  return parsed <= max ? parsed : 1;
}

/** Lê o mural; uma falha aqui não derruba o resto da página. */
async function readBoard(
  repository: SupabaseClassroomRepository,
  classroomId: string,
  boardPage: number,
): Promise<BoardPage | null> {
  try {
    return await repository.listBoard(classroomId, boardPage);
  } catch {
    return null;
  }
}

/** Página /turmas/[id]: detalhes de uma turma em que a pessoa participa. */
export default async function TurmaPage({ params, searchParams }: TurmaPageProps) {
  const claims = await requireAuthenticatedUser();
  const { id } = await params;
  const query = (await searchParams) ?? {};
  if (!UUID_PATTERN.test(id)) notFound();

  const studentPage = pageNumber(query.pagina, 10_000);
  const boardPage = pageNumber(query.mural, 1_000);
  const repository = new SupabaseClassroomRepository(await createClient());
  let room: ClassroomDetail | null;
  try {
    room = await repository.getClassroom(id, claims.sub, studentPage);
  } catch {
    return <TurmaUnavailable id={id} />;
  }
  if (!room) notFound();
  const board = await readBoard(repository, room.id, boardPage);

  return (
    <AuthenticatedShell currentPath="/turmas">
      <ArcanaPage {...pageCopy(room)}>
        <TurmasNotice value={query.aviso} />
        {room.role === "teacher" ? <TeacherSection room={room} studentPage={studentPage} /> : <StudentSection room={room} />}
        <ClassroomBoard room={room} board={board} boardPage={boardPage} />
        <p>
          <Link href="/turmas" className="aa-button aa-button-secondary">
            Voltar para Turmas
          </Link>
        </p>
      </ArcanaPage>
    </AuthenticatedShell>
  );
}
