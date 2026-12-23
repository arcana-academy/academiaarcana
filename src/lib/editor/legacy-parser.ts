import type { JSONContent } from "@tiptap/core";

export function converterTrechos(texto: string): JSONContent[] {
  const resultado: JSONContent[] = [];

  const partes = texto.split(
    /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|__[^_\n]+__|~~[^~\n]+~~|==[^=\n]+==)/g
  );

  for (const parte of partes) {
    if (!parte) continue;

    let tipo: string | undefined;
    let valor = parte;

    if (parte.startsWith("**") && parte.endsWith("**") && parte.length > 4) {
      tipo = "bold";
      valor = parte.slice(2, -2);
    } else if (parte.startsWith("__") && parte.endsWith("__") && parte.length > 4) {
      tipo = "underline";
      valor = parte.slice(2, -2);
    } else if (parte.startsWith("~~") && parte.endsWith("~~") && parte.length > 4) {
      tipo = "strike";
      valor = parte.slice(2, -2);
    } else if (parte.startsWith("==") && parte.endsWith("==") && parte.length > 4) {
      tipo = "highlight";
      valor = parte.slice(2, -2);
    } else if (parte.startsWith("*") && parte.endsWith("*") && parte.length > 2) {
      tipo = "italic";
      valor = parte.slice(1, -1);
    }

    resultado.push({
      type: "text",
      text: valor,
      ...(tipo ? { marks: [{ type: tipo }] } : {}),
    });
  }

  return resultado;
}

function paragrafo(texto: string): JSONContent {
  return {
    type: "paragraph",
    content: converterTrechos(texto),
  };
}

export function converterLegado(texto: string): JSONContent {
  const linhas = texto.replace(/\r\n/g, "\n").split("\n");
  const blocos: JSONContent[] = [];

  let i = 0;

  while (i < linhas.length) {
    const linha = linhas[i];

    const titulo = linha.match(/^(#{1,3}) (.*)$/);

    if (titulo) {
      blocos.push({
        type: "heading",
        attrs: { level: titulo[1].length + 1 },
        content: converterTrechos(titulo[2]),
      });

      i++;
      continue;
    }

    if (linha.trim() === "---") {
      blocos.push({ type: "horizontalRule" });
      i++;
      continue;
    }

    if (linha.trim() === "```") {
      const fim = linhas.findIndex(
        (valor, indice) => indice > i && valor.trim() === "```"
      );

      if (fim !== -1) {
        const trecho = linhas.slice(i + 1, fim).join("\n");

        blocos.push({
          type: "codeBlock",
          content: trecho ? [{ type: "text", text: trecho }] : [],
        });

        i = fim + 1;
        continue;
      }
    }

    if (/^- \[[ xX]\] /.test(linha)) {
      const itens: JSONContent[] = [];

      while (i < linhas.length && /^- \[[ xX]\] /.test(linhas[i])) {
        itens.push({
          type: "taskItem",
          attrs: {
            checked: /^- \[[xX]\] /.test(linhas[i]),
          },
          content: [paragrafo(linhas[i].slice(6))],
        });

        i++;
      }

      blocos.push({
        type: "taskList",
        content: itens,
      });

      continue;
    }

    if (/^\d+\. /.test(linha)) {
      const itens: JSONContent[] = [];
      const inicio = Number(linha.match(/^\d+/)?.[0] ?? 1);

      while (i < linhas.length && /^\d+\. /.test(linhas[i])) {
        itens.push({
          type: "listItem",
          content: [
            paragrafo(linhas[i].replace(/^\d+\. /, "")),
          ],
        });

        i++;
      }

      blocos.push({
        type: "orderedList",
        attrs: { start: inicio },
        content: itens,
      });

      continue;
    }

    if (linha.startsWith("- ")) {
      const itens: JSONContent[] = [];

      while (
        i < linhas.length &&
        linhas[i].startsWith("- ") &&
        !/^- \[[ xX]\] /.test(linhas[i])
      ) {
        itens.push({
          type: "listItem",
          content: [paragrafo(linhas[i].slice(2))],
        });

        i++;
      }

      blocos.push({
        type: "bulletList",
        content: itens,
      });

      continue;
    }

    if (linha.startsWith("> ")) {
      blocos.push({
        type: "blockquote",
        content: [paragrafo(linha.slice(2))],
      });

      i++;
      continue;
    }

    blocos.push(paragrafo(linha));
    i++;
  }

  return {
    type: "doc",
    content: blocos.length ? blocos : [paragrafo("")],
  };
}