"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";

import {
  CORES_TEXTO,
  CORES_DESTAQUE,
} from "../../lib/editor/editor-palette";

type Props = {
  editor: Editor;
};

export default function EditorColorControls({
  editor,
}: Props) {
  const [aberto, setAberto] = useState<
    "texto" | "destaque" | null
  >(null);

  const corAtual = editor.getAttributes("textStyle").color;
  const destaqueAtual = editor.getAttributes("highlight").color;

  const bloqueado = !editor.isEditable;

  function fechar() {
    setAberto(null);
  }

  return (
    <div
      className="arcana-toolbar-grupo arcana-color-controls"
      role="group"
      aria-label="Cores do documento"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          fechar();
          editor.commands.focus();
        }
      }}
    >
      <button
        type="button"
        title="Cor do texto"
        aria-label="Cor do texto"
        aria-expanded={!bloqueado && aberto === "texto"}
        disabled={bloqueado}
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() =>
          setAberto(aberto === "texto" ? null : "texto")
        }
      >
        <span className="arcana-color-symbol">
          A
          <span
            className="arcana-color-indicator"
            style={{
              backgroundColor: corAtual || "#d8b875",
            }}
          />
        </span>
      </button>

      <button
        type="button"
        title="Marca-texto colorido"
        aria-label="Marca-texto colorido"
        aria-expanded={!bloqueado && aberto === "destaque"}
        disabled={bloqueado}
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() =>
          setAberto(aberto === "destaque" ? null : "destaque")
        }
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
          <path d="m12 4 8 8-7 7-8-8z" />
          <path d="m5 11-2 6 4 4 6-2" />
          <path
            d="M3 22h12"
            stroke={destaqueAtual || "#f5dfa0"}
            strokeWidth="3"
          />
        </svg>
      </button>

      {!bloqueado && aberto && (
        <div
          className="arcana-color-palette"
          role="group"
          aria-label={
            aberto === "texto"
              ? "Paleta de texto"
              : "Paleta de destaque"
          }
        >
          <div className="arcana-color-palette-title">
            {aberto === "texto"
              ? "Cor do texto"
              : "Marca-texto"}

            <button
              type="button"
              aria-label="Fechar paleta"
              title="Fechar paleta"
              onClick={fechar}
            >
              ×
            </button>
          </div>

          <div className="arcana-color-grid">
            {(aberto === "texto"
              ? CORES_TEXTO
              : CORES_DESTAQUE
            ).map((cor) => (
              <button
                key={cor.valor}
                type="button"
                title={cor.nome}
                aria-label={cor.nome}
                aria-pressed={
                  aberto === "texto"
                    ? corAtual === cor.valor
                    : destaqueAtual === cor.valor
                }
                onMouseDown={(evento) =>
                  evento.preventDefault()
                }
                onClick={() => {
                  if (!editor.isEditable) return;

                  if (aberto === "texto") {
                    editor.chain()
                      .focus()
                      .setColor(cor.valor)
                      .run();
                  } else {
                    editor.chain()
                      .focus()
                      .setHighlight({ color: cor.valor })
                      .run();
                  }

                  fechar();
                }}
              >
                <span
                  className="arcana-color-swatch"
                  style={{
                    backgroundColor: cor.valor,
                  }}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            className="arcana-color-reset"
            onMouseDown={(evento) =>
              evento.preventDefault()
            }
            onClick={() => {
              if (!editor.isEditable) return;

              if (aberto === "texto") {
                editor.chain()
                  .focus()
                  .unsetColor()
                  .run();
              } else {
                editor.chain()
                  .focus()
                  .unsetHighlight()
                  .run();
              }

              fechar();
            }}
          >
            {aberto === "texto"
              ? "Restaurar cor padrão"
              : "Remover destaque"}
          </button>
        </div>
      )}
    </div>
  );
}