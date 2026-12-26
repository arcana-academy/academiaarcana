"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import type { Editor } from "@tiptap/react";
import { Selection } from "@tiptap/pm/state";

import {
  LIMITES_IMAGEM,
} from "../../lib/editor/image-security";

import type {
  RegistroLocalImagens,
} from "../../lib/editor/image-local-registry";

type Props = {
  editor: Editor;
  registro: RegistroLocalImagens;
  bloqueado: boolean;
  iniciarInsercaoImagem: () => (() => void) | null;
};

function contarImagens(editor: Editor): number {
  let quantidade = 0;

  editor.state.doc.descendants(node => {
    if (node.type.name === "image") {
      quantidade++;
    }
  });

  return quantidade;
}

function possuiImagem(
  editor: Editor,
  id: string
): boolean {
  let encontrada = false;

  editor.state.doc.descendants(node => {
    if (
      node.type.name === "image" &&
      node.attrs.imageId === id
    ) {
      encontrada = true;
    }
  });

  return encontrada;
}

export default function EditorImageControls({
  editor,
  registro,
  bloqueado,
  iniciarInsercaoImagem,
}: Props) {
  const entrada = useRef<HTMLInputElement>(null);

  const ocupado = useRef(false);
  const montado = useRef(false);
  const geracao = useRef(0);
  const validandoArquivo = useRef(false);

  const [processando, setProcessando] =
    useState(false);

  const [mensagem, setMensagem] =
    useState("");

  const [erro, setErro] =
    useState(false);

  useEffect(() => {
    montado.current = true;

    return () => {
      montado.current = false;
      geracao.current++;
    };
  }, []);

  useEffect(() => {
    if (bloqueado) {
      geracao.current++;
    }
  }, [bloqueado]);

  useEffect(() => {
    const invalidarOperacao = () => {
      if (validandoArquivo.current) {
        geracao.current++;
      }
    };

    editor.on("update", invalidarOperacao);
    editor.on("selectionUpdate", invalidarOperacao);

    return () => {
      editor.off("update", invalidarOperacao);
      editor.off("selectionUpdate", invalidarOperacao);

      geracao.current++;
    };
  }, [editor, registro]);

  const quantidade =
    editor.isDestroyed
      ? 0
      : contarImagens(editor);

  const desabilitado =
    bloqueado ||
    processando ||
    editor.isDestroyed ||
    !editor.isEditable ||
    !registro.ativo ||
    quantidade >= LIMITES_IMAGEM.quantidade;

  function abrirSeletor() {
    if (
      desabilitado ||
      ocupado.current ||
      editor.isDestroyed ||
      !editor.isEditable
    ) {
      return;
    }

    entrada.current?.click();
  }

  async function inserirImagem(
    evento: ChangeEvent<HTMLInputElement>
  ) {
    const arquivo = evento.target.files?.[0];

    evento.target.value = "";

    if (!arquivo) {
      return;
    }

    // A pagina pode ter comecado a ser salva com a escolha ja aberta.
    if (bloqueado) {
      setErro(true);
      setMensagem("A página estava sendo salva. Selecione a imagem novamente.");
      return;
    }

    if (
      ocupado.current ||
      editor.isDestroyed ||
      !editor.isEditable ||
      !registro.ativo
    ) {
      return;
    }

    if (
      contarImagens(editor) >=
      LIMITES_IMAGEM.quantidade
    ) {
      setErro(true);
      setMensagem(
        "Limite de imagens desta página atingido."
      );
      return;
    }

    if (
      arquivo.size < 1 ||
      arquivo.size > LIMITES_IMAGEM.bytes
    ) {
      setErro(true);
      setMensagem(
        "Selecione uma imagem válida de até 5 MiB."
      );
      return;
    }

    const documentoInicial = editor.state.doc;
    const selecaoInicial = editor.state.selection;

    const liberarOperacao = iniciarInsercaoImagem();

    if (!liberarOperacao) {
      return;
    }

    const operacao = ++geracao.current;

    ocupado.current = true;
    validandoArquivo.current = true;

    setProcessando(true);
    setErro(false);
    setMensagem("Validando imagem local...");

    let idRegistrado: string | null = null;
    let encaminhadaAoEditor = false;

    try {
      const imagem = await registro.registrar(
        arquivo
      );

      idRegistrado = imagem.id;

      if (
        !montado.current ||
        operacao !== geracao.current ||
        editor.isDestroyed ||
        !editor.isEditable ||
        !registro.ativo
      ) {
        throw new Error(
          "Inserção cancelada por alteração da sessão."
        );
      }

      if (
        !editor.state.doc.eq(documentoInicial) ||
        !editor.state.selection.eq(selecaoInicial)
      ) {
        throw new Error(
          "O documento ou cursor mudou durante a validação. Selecione a imagem novamente."
        );
      }

      if (
        contarImagens(editor) >=
        LIMITES_IMAGEM.quantidade
      ) {
        throw new Error(
          "Limite de imagens desta página atingido."
        );
      }

      const atributos = registro.criarAtributos(
        imagem.id
      );

      validandoArquivo.current = false;

      // A partir deste ponto, preservar o arquivo.
      // Uma transação pode afetar o histórico do editor.
      encaminhadaAoEditor = true;

      // Com uma imagem selecionada, insertContent a substituiria.
      const { selection } = editor.state;
      const posicao = editor.isActive("image")
        ? selection.to
        : { from: selection.from, to: selection.to };

      const inserida = editor.commands.insertContentAt(posicao, {
        type: "image",
        attrs: atributos,
      });

      if (
        !inserida ||
        !possuiImagem(editor, imagem.id)
      ) {
        throw new Error(
          "Não foi possível inserir a imagem nesta posição."
        );
      }

      // Cursor no texto seguinte: com a imagem selecionada, a próxima
      // tecla a apagaria.
      const textoSeguinte = Selection.findFrom(
        editor.state.doc.resolve(editor.state.selection.to),
        1,
        true
      );

      if (textoSeguinte) {
        editor.view.dispatch(
          editor.state.tr.setSelection(textoSeguinte)
        );
      }

      if (montado.current) {
        setErro(false);

        setMensagem(
          "Imagem inserida. Ela será guardada ao salvar a página."
        );
      }
    } catch (falha) {
      if (montado.current) {
        setErro(true);

        setMensagem(
          falha instanceof Error
            ? falha.message
            : "Não foi possível processar a imagem."
        );
      }
    } finally {
      if (
        idRegistrado !== null &&
        !encaminhadaAoEditor
      ) {
        try {
          registro.liberarImagemNaoInserida(
            idRegistrado
          );
        } catch {
          // Preservar o registro para nova tentativa
          // de liberação no encerramento da sessão.
          console.error(
            "Falha ao liberar imagem local cancelada."
          );
        }
      }

      validandoArquivo.current = false;
      ocupado.current = false;
      liberarOperacao();

      if (montado.current) {
        setProcessando(false);
      }
    }
  }

  return (
    <section
      className="arcana-editor-image-controls"
      aria-label="Inserção de imagens"
      aria-busy={processando}
      style={{
        padding: "10px 12px",
        display: "grid",
        gap: "8px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <button
          type="button"
          onMouseDown={evento => {
            evento.preventDefault();
          }}
          onClick={abrirSeletor}
          disabled={desabilitado}
          className="arcana-image-insert-button"
          style={{
            padding: "8px 12px",
            border: "1px solid #8d739e",
            borderRadius: "6px",
            background: "#49304f",
            color: "#f3e9d7",
            cursor: desabilitado
              ? "not-allowed"
              : "pointer",
            opacity: desabilitado ? 0.6 : 1,
          }}
        >
          {processando
            ? "Processando imagem..."
            : "Inserir imagem"}
        </button>

        <span
          className="arcana-image-counter"
          aria-live="polite"
          style={{
            fontSize: "12px",
          }}
        >
          {quantidade}/
          {LIMITES_IMAGEM.quantidade} imagens
        </span>
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={inserirImagem}
        disabled={desabilitado}
        aria-label="Selecionar imagem local"
        hidden
      />

      <small>
        PNG, JPEG ou WebP. Até 5 MiB.
        Dimensões máximas: 4096 × 4096 px.
      </small>

      {mensagem && (
        <div
          role={erro ? "alert" : "status"}
          className={
            erro
              ? "arcana-image-message is-error"
              : "arcana-image-message"
          }
          style={{
            fontSize: "13px",
            overflowWrap: "anywhere",
          }}
        >
          {mensagem}
        </div>
      )}
    </section>
  );
}