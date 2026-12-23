"use client";

import EditorImageProperties from "./image-properties";

import {
  NodeViewWrapper,
  type NodeViewProps,
} from "@tiptap/react";

import type { CSSProperties } from "react";

import {
  useRegistroImagensArcana,
} from "./image-context";

import {
  verificarAtributosImagem,
  type AtributosImagemArcana,
} from "../../lib/editor/image-security";

function obterAtributos(
  valor: unknown
): AtributosImagemArcana | null {
  try {
    verificarAtributosImagem(valor);

    return valor as AtributosImagemArcana;
  } catch {
    return null;
  }
}

function obterEstilo(
  atributos: AtributosImagemArcana
): CSSProperties {
  return {
    width: `${atributos.widthPercent}%`,
    maxWidth: "100%",
    marginTop: "1rem",
    marginBottom: "1rem",

    marginLeft:
      atributos.alignment === "left"
        ? 0
        : "auto",

    marginRight:
      atributos.alignment === "right"
        ? 0
        : "auto",
  };
}

export default function ArcanaImageNodeView({
  node,
  selected,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const registro = useRegistroImagensArcana();

  const atributos = obterAtributos(node.attrs);

  if (!atributos) {
    return (
      <NodeViewWrapper
        className="arcana-image-invalid"
        contentEditable={false}
      >
        <div role="note">
          Referência de imagem inválida.
        </div>
      </NodeViewWrapper>
    );
  }

  const imagem =
    registro?.ativo
      ? registro.obter(atributos.imageId)
      : undefined;

  const disponivel =
    imagem !== undefined &&
    imagem.metadados.largura ===
      atributos.originalWidth &&
    imagem.metadados.altura ===
      atributos.originalHeight &&
    imagem.urlTemporaria.startsWith("blob:");

  return (
    <NodeViewWrapper
      className={
        selected
          ? "arcana-image-node is-selected"
          : "arcana-image-node"
      }
      contentEditable={false}
      data-image-id={atributos.imageId}
      data-alignment={atributos.alignment}
    >
      <figure
        className="arcana-image-figure"
        style={obterEstilo(atributos)}
      >
        {disponivel && imagem ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="arcana-image-preview"
            src={imagem.urlTemporaria}
            alt={atributos.alt}
            width={atributos.originalWidth}
            height={atributos.originalHeight}
            draggable={false}
            decoding="async"
            loading="lazy"
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              maxWidth: "100%",
              borderRadius: "6px",
            }}
          />
        ) : (
          <div
            className="arcana-image-placeholder-content"
            role="img"
            aria-label={
              atributos.alt ||
              "Imagem indisponível"
            }
            style={{
              width: "100%",
              minHeight: "100px",
              padding: "16px",
              border: "1px dashed #9d87a6",
              borderRadius: "6px",
              boxSizing: "border-box",
              display: "grid",
              placeItems: "center",
              textAlign: "center",
            }}
          >
            Arquivo de imagem indisponível nesta sessão.
          </div>
        )}

        {atributos.caption && (
          <figcaption
            className="arcana-image-caption"
            style={{
              marginTop: "8px",
              textAlign: "center",
              overflowWrap: "anywhere",
            }}
          >
            {atributos.caption}
          </figcaption>
        )}

        <div
          className="arcana-image-local-status"
          style={{
            marginTop: "6px",
            fontSize: "12px",
            textAlign: "center",
          }}
        >
          {disponivel
            ? "Imagem local - armazenamento pendente"
            : "Referência preservada - arquivo indisponível"}
        </div>
      </figure>

      {selected && (
        <EditorImageProperties
          editor={editor}
          atributos={atributos}
          updateAttributes={updateAttributes}
          deleteNode={deleteNode}
        />
      )}
    </NodeViewWrapper>
  );
}