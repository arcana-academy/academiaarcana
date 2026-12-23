"use client";

import type { Editor } from "@tiptap/react";

import {
  LIMITES_IMAGEM,
  verificarAtributosImagem,
  type AtributosImagemArcana,
} from "../../lib/editor/image-security";

type Props = {
  editor: Editor;
  atributos: AtributosImagemArcana;
  updateAttributes: (
    atributos: Partial<AtributosImagemArcana>
  ) => void;
  deleteNode: () => void;
};

export default function EditorImageProperties({
  editor,
  atributos,
  updateAttributes,
  deleteNode,
}: Props) {
  const bloqueado =
    editor.isDestroyed || !editor.isEditable;

  function alterar(
    alteracoes: Partial<AtributosImagemArcana>
  ) {
    if (
      editor.isDestroyed ||
      !editor.isEditable
    ) {
      return;
    }

    try {
      verificarAtributosImagem({
        ...atributos,
        ...alteracoes,
      });
    } catch {
      return;
    }

    updateAttributes(alteracoes);
  }

  function remover() {
    if (
      editor.isDestroyed ||
      !editor.isEditable
    ) {
      return;
    }

    const confirmado = window.confirm(
      "Remover esta imagem do documento? " +
      "O arquivo local sera preservado " +
      "para permitir a recuperacao pelo historico."
    );

    if (!confirmado) return;

    if (
      editor.isDestroyed ||
      !editor.isEditable
    ) {
      return;
    }

    deleteNode();
  }

  return (
    <fieldset
      className="arcana-image-properties"
      contentEditable={false}
      disabled={bloqueado}
      aria-label="Propriedades da imagem"
      style={{
        display: "grid",
        gap: "12px",
        minWidth: 0,
        padding: "12px",
        margin: "12px 0",
        border: "1px solid #8d739e",
        borderRadius: "8px",
        background: "#241a30",
        color: "#f3e9d7",
      }}
    >
      <legend>
        Propriedades da imagem
      </legend>

      <label
        style={{
          display: "grid",
          gap: "6px",
        }}
      >
        <span>
          Largura: {atributos.widthPercent}%
        </span>

        <input
          type="range"
          min={LIMITES_IMAGEM.larguraMinima}
          max={LIMITES_IMAGEM.larguraMaxima}
          step={1}
          value={atributos.widthPercent}
          onChange={evento =>
            alterar({
              widthPercent:
                Number(evento.target.value),
            })
          }
          aria-label="Largura da imagem"
          style={{ width: "100%" }}
        />
      </label>

      <div
        role="group"
        aria-label="Alinhamento da imagem"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
        }}
      >
        {(
          [
            ["left", "Esquerda"],
            ["center", "Centro"],
            ["right", "Direita"],
          ] as const
        ).map(([valor, nome]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={
              atributos.alignment === valor
            }
            onClick={() =>
              alterar({ alignment: valor })
            }
            style={{
              padding: "6px 10px",
              border: "1px solid #8d739e",
              borderRadius: "5px",
              color: "#f3e9d7",
              background:
                atributos.alignment === valor
                  ? "#685373"
                  : "#33243e",
            }}
          >
            {nome}
          </button>
        ))}
      </div>

      <label
        style={{
          display: "grid",
          gap: "6px",
        }}
      >
        Texto alternativo

        <input
          type="text"
          value={atributos.alt}
          maxLength={
            LIMITES_IMAGEM.textoAlternativo
          }
          onChange={evento =>
            alterar({
              alt: evento.target.value,
            })
          }
          style={{
            width: "100%",
            boxSizing: "border-box",
          }}
        />

        <small>
          {atributos.alt.length}/
          {LIMITES_IMAGEM.textoAlternativo}
        </small>
      </label>

      <label
        style={{
          display: "grid",
          gap: "6px",
        }}
      >
        Legenda

        <textarea
          rows={2}
          value={atributos.caption}
          maxLength={LIMITES_IMAGEM.legenda}
          onChange={evento =>
            alterar({
              caption: evento.target.value,
            })
          }
          style={{
            width: "100%",
            boxSizing: "border-box",
            resize: "vertical",
          }}
        />

        <small>
          {atributos.caption.length}/
          {LIMITES_IMAGEM.legenda}
        </small>
      </label>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <button
          type="button"
          onClick={() =>
            alterar({
              widthPercent: 100,
              alignment: "center",
            })
          }
        >
          Restaurar tamanho e alinhamento
        </button>

        <button
          type="button"
          onClick={remover}
        >
          Remover imagem
        </button>
      </div>

      <small>
        Dimensoes originais:{" "}
        {atributos.originalWidth}
        {" x "}
        {atributos.originalHeight} px.
        Proporcao original preservada.
      </small>
    </fieldset>
  );
}