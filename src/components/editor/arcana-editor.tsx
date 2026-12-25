"use client";

import { useEffect, useMemo, useState } from "react";

import {
  useRegistroImagensArcana,
  obterIdentidadeRegistro,
} from "./image-context";

import type {
  RegistroLocalImagens,
} from "../../lib/editor/image-local-registry";
import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";

import { criarExtensoesArcana } from "./editor-extensions";

import {
  ArcanaImageVisual,
} from "./image-visual-extension";
import EditorToolbar from "./editor-toolbar";
import { ArcanaLocalizar } from "./localizar-extension";
import EditorImageControls from "./editor-image-controls";
import EditorStatus from "./editor-status";
import { lerDocumento } from "../../lib/editor/document-format";

type Props = {
  conteudoInicial: string;
  bloqueado: boolean;
  insercaoBloqueada: boolean;
  iniciarInsercaoImagem: () => (() => void) | null;
  aoAlterar: (documento: JSONContent) => void;
};

export default function ArcanaEditor(props: Props) {
  const registro = useRegistroImagensArcana();

  if (!registro || !registro.ativo) {
    return (
      <div
        className="arcana-editor-carregando"
        role="status"
        aria-live="polite"
      >
        Preparando recursos do editor...
      </div>
    );
  }

  return (
    <ArcanaEditorInterno
      key={obterIdentidadeRegistro(registro)}
      {...props}
      registroImagens={registro}
    />
  );
}

type PropsInternas = Props & {
  registroImagens: RegistroLocalImagens;
};

function ArcanaEditorInterno({
  conteudoInicial,
  aoAlterar,
  bloqueado,
  insercaoBloqueada,
  iniciarInsercaoImagem,
  registroImagens,
}: PropsInternas) {
  const extensoes = useMemo(() => {
    const extensoesBase = criarExtensoesArcana();

    const imagens = extensoesBase.filter(
      extensao => extensao.name === "image"
    );

    if (imagens.length !== 1) {
      throw new Error(
        "Configuracao de imagens do editor invalida."
      );
    }

    return [
      ...extensoesBase.map(
        extensao =>
          extensao.name === "image"
            ? ArcanaImageVisual
            : extensao
      ),
      ArcanaLocalizar,
    ];
  }, []);

  const documentoInicial = useMemo(
    () => {
      const resultado = lerDocumento(conteudoInicial);

      if (resultado.valido === false) {
        throw new Error(resultado.erro);
      }

      return resultado.documento;
    },
    [conteudoInicial]
  );

  const editor = useEditor({
    extensions: extensoes,

    content: documentoInicial,

    immediatelyRender: false,
    editable: !bloqueado,

    shouldRerenderOnTransaction: true,

    editorProps: {
      attributes: {
        class: "arcana-editor-documento",
        role: "textbox",
        "aria-label": "Editor visual da página",
        "aria-multiline": "true",
        spellcheck: "true",
        lang: "pt-BR",
      },
    },

    onUpdate: ({ editor }) => {
      if (!registroImagens.ativo) {
        return;
      }

      aoAlterar(editor.getJSON());
    },
  });

  // setEditable nao gera transacao: sem esta renderizacao, a barra e o
  // controle de imagens continuariam desabilitados apos a recuperacao.
  const [, setEditavel] = useState(!bloqueado);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!bloqueado, false);
      setEditavel(!bloqueado);
    }
  }, [editor, bloqueado]);

  if (!editor) {
    return (
      <div
        className="arcana-editor-carregando"
        role="status"
      >
        Preparando editor visual...
      </div>
    );
  }

  return (
    <section
      className="arcana-editor-visual"
      aria-label="Editor Visual Arcano"
    >
      <div className="arcana-editor-visual-cabecalho">
        <strong>Editor Visual Arcano</strong>
        <span>Modo de edição</span>
      </div>

      <EditorToolbar editor={editor} />

      <EditorImageControls
        editor={editor}
        registro={registroImagens}
        bloqueado={insercaoBloqueada}
        iniciarInsercaoImagem={iniciarInsercaoImagem}
      />
      <EditorContent editor={editor} />

      <EditorStatus editor={editor} />
    </section>
  );
}