"use client";

import type { Editor } from "@tiptap/react";

import {
  FONTES_ARCANA,
  TAMANHOS_ARCANA,
  fontePermitida,
  tamanhoPermitido,
} from "../../lib/editor/editor-typography";

type Props = {
  editor: Editor;
};

export default function EditorTypographyControls({
  editor,
}: Props) {
  const bloqueado = !editor.isEditable;

  function alterar(
    atributo: "fontFamily" | "fontSize",
    valor: string
  ) {
    if (!editor.isEditable || !valor) return;

    const permitido = atributo === "fontFamily"
      ? fontePermitida(valor)
      : tamanhoPermitido(valor);

    if (valor !== "padrao" && !permitido) return;

    editor.chain()
      .focus()
      .setMark("textStyle", {
        [atributo]: valor === "padrao" ? null : valor,
      })
      .removeEmptyTextStyle()
      .run();
  }

  return (
    <div
      className="arcana-toolbar-grupo arcana-typography-controls"
      role="group"
      aria-label="Tipografia do documento"
    >
      <select
        className="arcana-font-select"
        aria-label="Fonte do texto"
        title="Fonte do texto"
        value=""
        disabled={bloqueado}
        onChange={(evento) =>
          alterar("fontFamily", evento.target.value)
        }
      >
        <option value="" disabled>
          Fonte
        </option>

        <option value="padrao">
          Fonte padrão
        </option>

        {FONTES_ARCANA.map((fonte) => (
          <option
            key={fonte.valor}
            value={fonte.valor}
          >
            {fonte.nome}
          </option>
        ))}
      </select>

      <select
        className="arcana-size-select"
        aria-label="Tamanho do texto"
        title="Tamanho do texto"
        value=""
        disabled={bloqueado}
        onChange={(evento) =>
          alterar("fontSize", evento.target.value)
        }
      >
        <option value="" disabled>
          Tamanho
        </option>

        <option value="padrao">
          Padrão
        </option>

        {TAMANHOS_ARCANA.map((tamanho) => (
          <option key={tamanho} value={tamanho}>
            {tamanho}
          </option>
        ))}
      </select>

      <button
        type="button"
        disabled={bloqueado}
        aria-label="Restaurar fonte e tamanho padrão"
        title="Restaurar fonte e tamanho padrão"
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() => {
          if (!editor.isEditable) return;

          editor.chain()
            .focus()
            .setMark("textStyle", {
              fontFamily: null,
              fontSize: null,
            })
            .removeEmptyTextStyle()
            .run();
        }}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 12a9 9 0 1 1 3 6.7" />
          <path d="M3 4v8h8" />
        </svg>
      </button>
    </div>
  );
}