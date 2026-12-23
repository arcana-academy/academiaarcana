export type DadosBackup = {
  titulo: string;
  conteudo: string;
  versao: string;
  paginaId: string;
};

export function criarBackupDocumento(dados: DadosBackup) {
  return JSON.stringify(
    {
      formato: "arcana-backup",
      versao: 1,
      exportadoEm: new Date().toISOString(),
      pagina: {
        id: dados.paginaId,
        titulo: dados.titulo,
        conteudo: dados.conteudo,
        versaoOriginal: dados.versao,
      },
    },
    null,
    2
  );
}

export function nomeArquivoBackup(titulo: string) {
  const nome = titulo
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .toLowerCase();

  return `arcana-${nome || "pagina"}-backup.json`;
}