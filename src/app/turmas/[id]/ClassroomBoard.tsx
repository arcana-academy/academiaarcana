import Link from "next/link";

import {
  BOARD_MESSAGE_MAX_LENGTH,
  type BoardPage,
  type BoardPost,
  type ClassroomDetail,
} from "@/infrastructure/supabase/classrooms/classroom-repository";

import {
  hideBoardPostAction,
  postToBoardAction,
  reportBoardPostAction,
} from "../actions";

const AUTHOR_LABEL: Record<BoardPost["authorKind"], string> = {
  self: "Você",
  teacher: "Quem ensina",
  student: "Aluno da turma",
};

/** Data e hora no formato brasileiro. */
function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

/** Formulário de um botão só sobre uma mensagem (apagar ou denunciar). */
function PostButton({
  action,
  classroomId,
  postId,
  label,
}: {
  action: (formData: FormData) => Promise<void>;
  classroomId: string;
  postId: string;
  label: string;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="classroomId" value={classroomId} />
      <input type="hidden" name="postId" value={postId} />
      <button className="aa-button aa-button-secondary" type="submit">
        {label}
      </button>
    </form>
  );
}

/** Botões que a pessoa pode usar nesta mensagem. */
function PostActions({ post, room }: { post: BoardPost; room: ClassroomDetail }) {
  if (post.isHidden) return null;
  const teaches = room.role === "teacher";
  return (
    <div className="aa-turmas-board-actions">
      {post.isMine || teaches ? (
        <PostButton
          action={hideBoardPostAction}
          classroomId={room.id}
          postId={post.id}
          label={post.isMine ? "Apagar minha mensagem" : "Ocultar mensagem"}
        />
      ) : null}
      {!post.isMine && !teaches ? (
        <PostButton
          action={reportBoardPostAction}
          classroomId={room.id}
          postId={post.id}
          label="Denunciar"
        />
      ) : null}
    </div>
  );
}

/** Uma mensagem do mural, sem nome nem e-mail de quem escreveu (AA-011). */
function PostItem({ post, room }: { post: BoardPost; room: ClassroomDetail }) {
  return (
    <li className="aa-turmas-board-post">
      <p className="aa-turmas-board-meta">
        <span className="aa-turmas-title">{AUTHOR_LABEL[post.authorKind]}</span>{" "}
        <time dateTime={post.createdAt}>{formatDateTime(post.createdAt)}</time>
        {post.isHidden ? <span className="aa-badge">Oculta</span> : null}
        {room.role === "teacher" && post.reportCount > 0 ? (
          <span className="aa-badge">
            {post.reportCount === 1 ? "1 denúncia" : `${post.reportCount} denúncias`}
          </span>
        ) : null}
      </p>
      {post.body === null ? (
        <p className="aa-state-copy">Mensagem oculta.</p>
      ) : (
        <p className="aa-turmas-board-body">{post.body}</p>
      )}
      <PostActions post={post} room={room} />
    </li>
  );
}

/** Campo para escrever uma mensagem nova. */
function BoardForm({ room }: { room: ClassroomDetail }) {
  return (
    <form action={postToBoardAction} className="aa-form">
      <input type="hidden" name="classroomId" value={room.id} />
      <label htmlFor="turma-mural-mensagem">Nova mensagem</label>
      <p id="turma-mural-ajuda" className="aa-field-description">
        Até {BOARD_MESSAGE_MAX_LENGTH} caracteres, só texto. Não escreva telefone,
        endereço ou outros dados pessoais.
      </p>
      <textarea
        id="turma-mural-mensagem"
        name="body"
        className="aa-input"
        rows={4}
        required
        maxLength={BOARD_MESSAGE_MAX_LENGTH}
        aria-describedby="turma-mural-ajuda"
      />
      <button className="aa-button aa-button-primary" type="submit">
        Publicar no mural
      </button>
    </form>
  );
}

/** Links entre as páginas do mural. */
function BoardPagination({
  room,
  board,
  boardPage,
}: {
  room: ClassroomDetail;
  board: BoardPage;
  boardPage: number;
}) {
  const hasNewer = boardPage > 1;
  const hasOlder = board.hasMore && boardPage < 1_000;
  if (!hasNewer && !hasOlder) return null;
  return (
    <nav aria-label="Páginas do mural">
      {hasNewer ? (
        <Link href={`/turmas/${room.id}?mural=${boardPage - 1}#turma-mural`}>
          Mensagens mais recentes
        </Link>
      ) : null}
      {hasNewer && hasOlder ? " " : null}
      {hasOlder ? (
        <Link href={`/turmas/${room.id}?mural=${boardPage + 1}#turma-mural`}>
          Mensagens anteriores
        </Link>
      ) : null}
    </nav>
  );
}

/** Lista de mensagens, ou aviso de falha / mural vazio. */
function BoardMessages({
  room,
  board,
  boardPage,
}: {
  room: ClassroomDetail;
  board: BoardPage | null;
  boardPage: number;
}) {
  if (!board) {
    return (
      <p role="alert" className="aa-state-copy">
        Não foi possível carregar o mural agora. Recarregue a página em instantes.
      </p>
    );
  }
  if (board.posts.length === 0) {
    return (
      <p className="aa-state-copy">
        {boardPage === 1 ? "Ainda não há mensagens." : "Não há mensagens nesta página."}
      </p>
    );
  }
  return (
    <>
      <ol className="aa-turmas-list" aria-label="Mensagens, das mais recentes para as mais antigas">
        {board.posts.map((post) => (
          <PostItem key={post.id} post={post} room={room} />
        ))}
      </ol>
      <BoardPagination room={room} board={board} boardPage={boardPage} />
    </>
  );
}

/** Mural da turma: avisos de quem ensina e perguntas dos alunos (sem tempo real). */
export function ClassroomBoard({
  room,
  board,
  boardPage,
}: {
  room: ClassroomDetail;
  board: BoardPage | null;
  boardPage: number;
}) {
  return (
    <section className="aa-surface aa-sanctuary-section" aria-labelledby="turma-mural">
      <h2 id="turma-mural">Mural da turma</h2>
      <p className="aa-field-description">
        Tudo o que se escreve aqui aparece para a turma inteira e para quem ensina.
        Os alunos aparecem como &quot;Aluno da turma&quot;, sem nome. Para ver mensagens
        novas, recarregue a página.
      </p>
      {room.archived ? (
        <p className="aa-state-copy">Turma arquivada: o mural só pode ser lido.</p>
      ) : (
        <BoardForm room={room} />
      )}
      <BoardMessages room={room} board={board} boardPage={boardPage} />
    </section>
  );
}
