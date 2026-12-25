import {
  validarImagemLocal,
  type DecodificadorImagem,
} from "./image-decoding";

import {
  identificadorImagemPermitido,
  LIMITES_IMAGEM,
  type AtributosImagemArcana,
} from "./image-security";

import type {
  MetadadosImagem,
} from "./image-validation";

export const LIMITES_REGISTRO_LOCAL = {
  arquivos: 40,
  bytes: 50 * 1024 * 1024,
} as const;

export type ImagemRegistrada = Readonly<{
  id: string;
  arquivo: Blob;
  metadados: Readonly<MetadadosImagem>;
  urlTemporaria: string;
}>;

export type DependenciasRegistroLocal = {
  gerarId?: () => string;
  criarURL?: (arquivo: Blob) => string;
  revogarURL?: (url: string) => void;
  decodificador?: DecodificadorImagem;
};

export const LIMITE_DECODIFICACOES_SIMULTANEAS = 2;

export class RegistroLocalImagens {
  private decodificacoesAtivas = 0;

  private readonly filaDecodificacao: Array<{
    iniciar: () => void;
    rejeitar: (erro: Error) => void;
  }> = [];

  private adquirirDecodificacao(): Promise<void> {
    this.verificarAtivo();

    if (
      this.decodificacoesAtivas <
      LIMITE_DECODIFICACOES_SIMULTANEAS
    ) {
      this.decodificacoesAtivas++;
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      this.filaDecodificacao.push({
        iniciar: resolve,
        rejeitar: reject,
      });
    });
  }

  private liberarDecodificacao(): void {
    this.decodificacoesAtivas--;

    if (this.encerrado) {
      return;
    }

    const proximo = this.filaDecodificacao.shift();

    if (proximo) {
      this.decodificacoesAtivas++;
      proximo.iniciar();
    }
  }

  private cancelarFilaDecodificacao(): void {
    const pendentes = this.filaDecodificacao.splice(0);

    for (const item of pendentes) {
      item.rejeitar(
        new Error("Registro local de imagens encerrado.")
      );
    }
  }

  private async validarComLimite(arquivo: Blob) {
    await this.adquirirDecodificacao();

    try {
      this.verificarAtivo();

      return await validarImagemLocal(
        arquivo,
        this.decodificador
      );
    } finally {
      this.liberarDecodificacao();
    }
  }

  private readonly imagens =
    new Map<string, ImagemRegistrada>();

  private readonly gerarId: () => string;

  private readonly criarURL:
    (arquivo: Blob) => string;

  private readonly revogarURL:
    (url: string) => void;

  private readonly decodificador?:
    DecodificadorImagem;

  private encerrado = false;
  private bytesReservados = 0;
  private registrosPendentes = 0;
  private bytesRegistrados = 0;

  constructor(
    dependencias: DependenciasRegistroLocal = {}
  ) {
    this.gerarId =
      dependencias.gerarId ??
      (() => globalThis.crypto.randomUUID());

    this.criarURL =
      dependencias.criarURL ??
      ((arquivo) => URL.createObjectURL(arquivo));

    this.revogarURL =
      dependencias.revogarURL ??
      ((url) => URL.revokeObjectURL(url));

    this.decodificador =
      dependencias.decodificador;
  }

  get quantidade(): number {
    return this.imagens.size;
  }

  get totalBytes(): number {
    return this.bytesRegistrados;
  }

  get ativo(): boolean {
    return !this.encerrado;
  }

  private verificarAtivo(): void {
    if (this.encerrado) {
      throw new Error(
        "Registro local de imagens encerrado."
      );
    }
  }

  /** O identificador só é informado ao recuperar uma cópia de segurança. */
  async registrar(
    arquivo: Blob,
    idOriginal?: string
  ): Promise<ImagemRegistrada> {
    this.verificarAtivo();

    if (!(arquivo instanceof Blob)) {
      throw new Error("Arquivo de imagem invalido.");
    }

    if (
      arquivo.size < 1 ||
      arquivo.size > LIMITES_IMAGEM.bytes
    ) {
      throw new Error(
        "Tamanho de imagem nao permitido."
      );
    }

    if (
      this.quantidade +
      this.registrosPendentes >=
      LIMITES_REGISTRO_LOCAL.arquivos
    ) {
      throw new Error(
        "Limite de arquivos locais excedido."
      );
    }

    if (
      this.bytesRegistrados +
      this.bytesReservados +
      arquivo.size >
      LIMITES_REGISTRO_LOCAL.bytes
    ) {
      throw new Error(
        "Limite de memoria de imagens excedido."
      );
    }

    this.registrosPendentes++;
    this.bytesReservados += arquivo.size;

    try {
      const validada = await this.validarComLimite(arquivo);

      this.verificarAtivo();

      const id = idOriginal ?? this.gerarId();

      if (
        !identificadorImagemPermitido(id) ||
        this.imagens.has(id)
      ) {
        throw new Error(
          "Identificador local de imagem invalido."
        );
      }

      const urlTemporaria =
        this.criarURL(validada.arquivo);

      if (
        typeof urlTemporaria !== "string" ||
        !urlTemporaria.startsWith("blob:")
      ) {
        throw new Error(
          "URL temporaria de imagem invalida."
        );
      }

      const imagem: ImagemRegistrada =
        Object.freeze({
          id,
          arquivo: validada.arquivo,
          metadados: Object.freeze({
            ...validada.metadados,
          }),
          urlTemporaria,
        });

      this.imagens.set(id, imagem);

      this.bytesRegistrados +=
        imagem.arquivo.size;

      return imagem;

    } finally {
      this.registrosPendentes--;
      this.bytesReservados -= arquivo.size;
    }
  }

  obter(
    id: string
  ): ImagemRegistrada | undefined {
    if (
      this.encerrado ||
      !identificadorImagemPermitido(id)
    ) {
      return undefined;
    }

    return this.imagens.get(id);
  }

  possui(id: string): boolean {
    return this.obter(id) !== undefined;
  }

  listar(): readonly ImagemRegistrada[] {
    return Object.freeze(
      Array.from(this.imagens.values())
    );
  }

  criarAtributos(
    id: string
  ): AtributosImagemArcana {
    this.verificarAtivo();

    const imagem = this.obter(id);

    if (!imagem) {
      throw new Error(
        "Imagem local nao encontrada."
      );
    }

    return {
      imageId: imagem.id,
      alt: "",
      caption: "",
      widthPercent: 100,
      alignment: "center",
      originalWidth: imagem.metadados.largura,
      originalHeight: imagem.metadados.altura,
    };
  }

  /**
   * Uso exclusivo para arquivos recém-registrados que
   * ainda não foram encaminhados ao editor.
   *
   * Nunca utilizar para imagens removidas do documento,
   * pois elas podem permanecer no histórico.
   */
  liberarImagemNaoInserida(id: string): boolean {
    if (!this.ativo) {
      return false;
    }

    const imagem = this.obter(id);

    if (!imagem) {
      return false;
    }

    this.revogarURL(imagem.urlTemporaria);

    this.imagens.delete(id);
    this.bytesRegistrados -= imagem.arquivo.size;

    return true;
  }

  encerrar(): void {
    if (this.encerrado) {
      return;
    }

    this.encerrado = true;
    this.cancelarFilaDecodificacao();

    const registros =
      Array.from(this.imagens.values());

    this.imagens.clear();
    this.bytesRegistrados = 0;

    let falhou = false;

    for (const imagem of registros) {
      try {
        this.revogarURL(imagem.urlTemporaria);
      } catch {
        falhou = true;
      }
    }

    if (falhou) {
      throw new Error(
        "Falha ao liberar URL temporaria."
      );
    }
  }
}