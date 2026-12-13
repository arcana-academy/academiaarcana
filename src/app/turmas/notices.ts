/**
 * Avisos das telas de Turmas. A ação redireciona com `?aviso=<chave>` e a
 * página mostra só textos desta lista (nada vindo da URL é exibido).
 */
export const TURMAS_NOTICES = {
  criada: { tone: "success", text: "Turma criada. Compartilhe o código com seus alunos." },
  entrou: { tone: "success", text: "Você entrou na turma." },
  saiu: { tone: "success", text: "Você saiu da turma." },
  arquivada: { tone: "success", text: "Turma arquivada. Ninguém novo pode entrar com o código." },
  "aluno-removido": { tone: "success", text: "Aluno removido da turma." },
  "aluno-readmitido": { tone: "success", text: "Aluno readmitido na turma." },
  "titulo-invalido": { tone: "error", text: "Dê um nome à turma, com até 120 caracteres." },
  "codigo-invalido": {
    tone: "error",
    text: "Nenhuma turma aberta com esse código. Confira as letras e os números e tente de novo.",
  },
  "muitas-tentativas": {
    tone: "error",
    text: "Muitas tentativas seguidas. Aguarde 15 minutos e tente de novo.",
  },
  "entrada-negada": {
    tone: "error",
    text: "Sua entrada nesta turma não está liberada. Fale com quem ensina na turma.",
  },
  "ja-professor": { tone: "error", text: "Você já ensina nesta turma." },
  "turma-arquivada": {
    tone: "error",
    text: "Esta turma está arquivada: não dá mais para remover ou readmitir alunos.",
  },
  "mural-enviada": { tone: "success", text: "Mensagem publicada no mural da turma." },
  "mural-apagada": { tone: "success", text: "Mensagem retirada do mural." },
  "mural-denunciada": {
    tone: "success",
    text: "Denúncia enviada. Quem ensina na turma vai ver e decidir.",
  },
  "mural-invalido": { tone: "error", text: "Escreva a mensagem, com até 1000 caracteres." },
  "mural-limite": {
    tone: "error",
    text: "Muitas mensagens seguidas. Aguarde um minuto e tente de novo.",
  },
  "mural-arquivado": {
    tone: "error",
    text: "Esta turma está arquivada: o mural só pode ser lido.",
  },
  erro: { tone: "error", text: "Não foi possível concluir agora. Tente de novo em instantes." },
} as const;

export type TurmasNoticeKey = keyof typeof TURMAS_NOTICES;

/** Devolve o aviso da chave recebida, ou null se a chave não existir na lista. */
export function readNotice(value: string | string[] | undefined) {
  const key = Array.isArray(value) ? value[0] : value;
  if (!key || !Object.hasOwn(TURMAS_NOTICES, key)) return null;
  return TURMAS_NOTICES[key as TurmasNoticeKey];
}
