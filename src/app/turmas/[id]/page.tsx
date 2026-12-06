import Link from "next/link";
import { notFound } from "next/navigation";

import { ArcanaPage } from "@/components/layout/ArcanaPage";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import {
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}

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
        <form action={setStudentStatusAction}>
          <input type="hidden" name="classroomId" value={room.id} />
          <input type="hidden" name="studentId" value={student.memberId} />
          <input
            type="hidden"
            name="status"
            value={student.status === "active" ? "removed" : "active"}
          />
          <button className="aa-button aa-button-secondary" type="submit">
            {student.status === "active" ? `Remover ${label}` : `Readmitir ${label}`}
          </button>
        </form>
      ) : null}
    </li>
  );
}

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

export default async function TurmaPage({ params, searchParams }: TurmaPageProps) {
  const claims = await requireAuthenticatedUser();
  const { id } = await params;
  const query = (await searchParams) ?? {};
  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const room = await new SupabaseClassroomRepository(supabase).getClassroom(id, claims.sub);
  if (!room) notFound();

  return (
    <AuthenticatedShell currentPath="/turmas">
      <ArcanaPage
        eyebrow={room.role === "teacher" ? "Turma · você ensina" : "Turma · você estuda"}
        title={room.title}
        description={
          room.archived
            ? "Turma arquivada."
            : "Atividades, materiais e conversa da turma chegam nos próximos lotes."
        }
      >
        <TurmasNotice value={query.aviso} />
        {room.role === "teacher" ? <TeacherSection room={room} /> : <StudentSection room={room} />}
        <p>
          <Link href="/turmas" className="aa-button aa-button-secondary">
            Voltar para Turmas
          </Link>
        </p>
      </ArcanaPage>
    </AuthenticatedShell>
  );
}
