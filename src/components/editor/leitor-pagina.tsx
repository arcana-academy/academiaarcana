"use client";

import { useMemo } from "react";
import {
  EditorContent,
  ReactNodeViewRenderer,
  useEditor,
  type NodeViewProps,
} from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";

import { lerDocumento } from "../../lib/editor/document-format";
import { criarExtensoesArcana } from "./editor-extensions";
import { ProvedorImagensArcana } from "./image-context";
import { ArcanaImage } from "./image-extension";
import ArcanaImageNodeView from "./image-node-view";

type Props = {
  paginaId: string;
  titulo: string;
  conteudo: string;
  imagensArmazenadas: readonly string[];
};

// Na leitura, selecionar o texto não pode abrir as propriedades da imagem.
function ImagemLeitura(props: NodeViewProps) {
  return <ArcanaImageNodeView {...props} selected={false} />;
}

const ArcanaImageLeitura = ArcanaImage.extend({
  selectable: false,
  draggable: false,
  addNodeView() {
    return ReactNodeViewRenderer(ImagemLeitura);
  },
});

export default function LeitorPagina({
  paginaId,
  titulo,
  conteudo,
  imagensArmazenadas,
}: Props) {
  const resultado = useMemo(() => lerDocumento(conteudo), [conteudo]);

  if (resultado.valido === false) {
    return (
      <p role="alert" className="auth-error">
        Não foi possível mostrar o conteúdo desta página. Abra-a no editor para
        recuperá-la.
      </p>
    );
  }

  return (
    <ProvedorImagensArcana
      paginaId={paginaId}
      imagensArmazenadas={imagensArmazenadas}
    >
      <DocumentoLeitura titulo={titulo} documento={resultado.documento} />
    </ProvedorImagensArcana>
  );
}

function DocumentoLeitura({
  titulo,
  documento,
}: {
  titulo: string;
  documento: JSONContent;
}) {
  const extensoes = useMemo(
    () =>
      criarExtensoesArcana().map((extensao) =>
        extensao.name === "image" ? ArcanaImageLeitura : extensao
      ),
    []
  );

  const editor = useEditor({
    extensions: extensoes,
    content: documento,
    immediatelyRender: false,
    editable: false,
    editorProps: {
      attributes: {
        class: "arcana-editor-documento",
        role: "document",
        "aria-label": `Conteúdo da página: ${titulo}`,
        lang: "pt-BR",
      },
    },
  });

  return editor ? (
    <EditorContent editor={editor} />
  ) : (
    <p role="status" className="arcana-editor-carregando">
      Preparando leitura...
    </p>
  );
}
