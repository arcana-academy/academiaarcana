export function lerJsonSeguro(texto: string): unknown {
  const resultado: unknown = JSON.parse(texto);

  let posicao = 0;
  let quantidade = 0;

  function espacos() {
    while (
      posicao < texto.length &&
      /[ \t\r\n]/.test(texto[posicao])
    ) {
      posicao++;
    }
  }

  function stringJson(): string {
    const inicio = posicao++;

    while (posicao < texto.length) {
      const caractere = texto[posicao++];

      if (caractere === "\\") {
        posicao++;
        continue;
      }

      if (caractere === '"') {
        return JSON.parse(
          texto.slice(inicio, posicao)
        ) as string;
      }
    }

    throw new Error("String JSON invalida.");
  }

  function valor(profundidade: number): void {
    quantidade++;

    if (profundidade > 80 || quantidade > 100000) {
      throw new Error("JSON excessivamente complexo.");
    }

    espacos();

    const caractere = texto[posicao];

    if (caractere === "{") {
      posicao++;
      espacos();

      const chaves = new Set<string>();

      if (texto[posicao] === "}") {
        posicao++;
        return;
      }

      while (posicao < texto.length) {
        espacos();

        const chave = stringJson();

        if (chaves.has(chave)) {
          throw new Error("Propriedade JSON duplicada.");
        }

        if (
          chave === "__proto__" ||
          chave === "constructor" ||
          chave === "prototype"
        ) {
          throw new Error("Propriedade JSON nao permitida.");
        }

        chaves.add(chave);

        espacos();
        posicao++;

        valor(profundidade + 1);
        espacos();

        if (texto[posicao++] === "}") return;
      }

      throw new Error("Objeto JSON invalido.");
    }

    if (caractere === "[") {
      posicao++;
      espacos();

      if (texto[posicao] === "]") {
        posicao++;
        return;
      }

      while (posicao < texto.length) {
        valor(profundidade + 1);
        espacos();

        if (texto[posicao++] === "]") return;
      }

      throw new Error("Lista JSON invalida.");
    }

    if (caractere === '"') {
      stringJson();
      return;
    }

    const inicio = posicao;

    while (
      posicao < texto.length &&
      !/[,\]}\s]/.test(texto[posicao])
    ) {
      posicao++;
    }

    if (inicio === posicao) {
      throw new Error("Valor JSON invalido.");
    }
  }

  valor(0);
  espacos();

  if (posicao !== texto.length) {
    throw new Error("Conteudo JSON adicional.");
  }

  return resultado;
}