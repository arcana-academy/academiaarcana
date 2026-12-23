import type { JSONContent } from "@tiptap/core";

export const LIMITES_TABELA = {
  linhas: 100,
  colunas: 30,
  larguraMinima: 80,
  larguraMaxima: 2000,
} as const;

function falhar(mensagem: string): never {
  throw new Error(mensagem);
}

function inteiroPermitido(
  valor: unknown,
  minimo: number,
  maximo: number
): valor is number {
  return typeof valor === "number" &&
    Number.isSafeInteger(valor) &&
    valor >= minimo &&
    valor <= maximo;
}

function verificarTabela(tabela: JSONContent): void {
  const linhas = tabela.content ?? [];

  if (
    linhas.length < 1 ||
    linhas.length > LIMITES_TABELA.linhas
  ) {
    falhar("Quantidade de linhas invalida.");
  }

  const grade = Array.from(
    { length: linhas.length },
    () => Array<boolean>(
      LIMITES_TABELA.colunas
    ).fill(false)
  );

  let largura = 0;

  const largurasRegistradas = Array<number | null>(
    LIMITES_TABELA.colunas
  ).fill(null);

  for (let y = 0; y < linhas.length; y++) {
    const linha = linhas[y];

    if (linha.type !== "tableRow") {
      falhar("Linha de tabela invalida.");
    }

    let x = 0;

    for (const celula of linha.content ?? []) {
      if (
        celula.type !== "tableCell" &&
        celula.type !== "tableHeader"
      ) {
        falhar("Tipo de celula invalido.");
      }

      const attrs = celula.attrs ?? {};

      const colspan = attrs.colspan;
      const rowspan = attrs.rowspan;
      const colwidth = attrs.colwidth;
      const align = attrs.align;

      if (
        !inteiroPermitido(
          colspan,
          1,
          LIMITES_TABELA.colunas
        )
      ) {
        falhar("Mesclagem horizontal invalida.");
      }

      if (
        !inteiroPermitido(
          rowspan,
          1,
          LIMITES_TABELA.linhas
        )
      ) {
        falhar("Mesclagem vertical invalida.");
      }

      if (
        align !== null &&
        !["left", "center", "right", "justify"].includes(align)
      ) {
        falhar("Alinhamento de celula invalido.");
      }

      if (colwidth !== null) {
        if (
          !Array.isArray(colwidth) ||
          colwidth.length !== colspan ||
          colwidth.some(
            (valor) =>
              valor !== 0 &&
              !inteiroPermitido(
                valor,
                LIMITES_TABELA.larguraMinima,
                LIMITES_TABELA.larguraMaxima
              )
          )
        ) {
          falhar("Largura de coluna invalida.");
        }
      }

      while (
        x < LIMITES_TABELA.colunas &&
        grade[y][x]
      ) {
        x++;
      }

      if (
        x + colspan > LIMITES_TABELA.colunas ||
        y + rowspan > linhas.length
      ) {
        falhar("Celula excede os limites da tabela.");
      }

      if (Array.isArray(colwidth)) {
        for (let dx = 0; dx < colspan; dx++) {
          const valor = colwidth[dx];

          if (valor === 0) continue;

          const coluna = x + dx;
          const anterior = largurasRegistradas[coluna];

          if (anterior !== null && anterior !== valor) {
            falhar("Larguras de coluna conflitantes.");
          }

          largurasRegistradas[coluna] = valor;
        }
      }

      for (let dy = 0; dy < rowspan; dy++) {
        for (let dx = 0; dx < colspan; dx++) {
          if (grade[y + dy][x + dx]) {
            falhar("Celulas sobrepostas.");
          }

          grade[y + dy][x + dx] = true;
        }
      }

      x += colspan;
      largura = Math.max(largura, x);
    }
  }

  if (largura < 1) {
    falhar("Tabela sem colunas.");
  }

  for (const linha of grade) {
    for (let x = 0; x < largura; x++) {
      if (!linha[x]) {
        falhar("Tabela possui celulas ausentes.");
      }
    }
  }
}

export function verificarTabelasDocumento(
  documento: JSONContent
): void {
  const pilha = [{
    no: documento,
    dentroTabela: false,
  }];

  while (pilha.length) {
    const item = pilha.pop()!;

    const tabela = item.no.type === "table";

    if (tabela) {
      if (item.dentroTabela) {
        falhar("Tabelas aninhadas nao permitidas.");
      }

      verificarTabela(item.no);
    }

    for (const filho of item.no.content ?? []) {
      pilha.push({
        no: filho,
        dentroTabela: item.dentroTabela || tabela,
      });
    }
  }
}