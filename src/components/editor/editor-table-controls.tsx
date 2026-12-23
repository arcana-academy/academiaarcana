"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";

type Props = {
  editor: Editor;
};

export default function EditorTableControls({
  editor,
}: Props) {
  const [aberto, definirAberto] = useState(false);

  const bloqueado = !editor.isEditable;
  const dentroTabela = editor.isActive("table");

  const comandos = [
    {
      nome: "Adicionar linha acima",
      simbolo: "↑",
      permitido: () => editor.can().addRowBefore(),
      executar: () =>
        editor.chain().focus().addRowBefore().run(),
    },
    {
      nome: "Adicionar linha abaixo",
      simbolo: "↓",
      permitido: () => editor.can().addRowAfter(),
      executar: () =>
        editor.chain().focus().addRowAfter().run(),
    },
    {
      nome: "Adicionar coluna à esquerda",
      simbolo: "←",
      permitido: () => editor.can().addColumnBefore(),
      executar: () =>
        editor.chain().focus().addColumnBefore().run(),
    },
    {
      nome: "Adicionar coluna à direita",
      simbolo: "→",
      permitido: () => editor.can().addColumnAfter(),
      executar: () =>
        editor.chain().focus().addColumnAfter().run(),
    },
    {
      nome: "Excluir linha",
      simbolo: "−",
      permitido: () => editor.can().deleteRow(),
      executar: () => {
        if (!window.confirm(
          "Excluir as linhas selecionadas e seu conteúdo?"
        )) return;

        editor.chain().focus().deleteRow().run();
      },
    },
    {
      nome: "Excluir coluna",
      simbolo: "−",
      permitido: () => editor.can().deleteColumn(),
      executar: () => {
        if (!window.confirm(
          "Excluir as colunas selecionadas e seu conteúdo?"
        )) return;

        editor.chain().focus().deleteColumn().run();
      },
    },
    {
      nome: "Mesclar células",
      simbolo: "⊞",
      permitido: () => editor.can().mergeCells(),
      executar: () =>
        editor.chain().focus().mergeCells().run(),
    },
    {
      nome: "Separar células",
      simbolo: "⊟",
      permitido: () => editor.can().splitCell(),
      executar: () =>
        editor.chain().focus().splitCell().run(),
    },
    {
      nome: "Alternar linha de cabeçalho",
      simbolo: "H",
      permitido: () => editor.can().toggleHeaderRow(),
      executar: () =>
        editor.chain().focus().toggleHeaderRow().run(),
    },
    {
      nome: "Alternar coluna de cabeçalho",
      simbolo: "H",
      permitido: () => editor.can().toggleHeaderColumn(),
      executar: () =>
        editor.chain().focus().toggleHeaderColumn().run(),
    },
    {
      nome: "Alternar célula de cabeçalho",
      simbolo: "H",
      permitido: () => editor.can().toggleHeaderCell(),
      executar: () =>
        editor.chain().focus().toggleHeaderCell().run(),
    },
    {
      nome: "Excluir tabela",
      simbolo: "×",
      permitido: () => editor.can().deleteTable(),
      executar: () => {
        if (!window.confirm(
          "Excluir toda a tabela e seu conteúdo?"
        )) return;

        editor.chain().focus().deleteTable().run();
      },
    },
  ];

  return (
    <div
      className="arcana-toolbar-grupo arcana-table-controls"
      role="group"
      aria-label="Controles de tabela"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          definirAberto(false);
          editor.commands.focus();
        }
      }}
    >
      <button
        type="button"
        disabled={bloqueado}
        aria-label="Controles de tabela"
        aria-expanded={aberto && !bloqueado}
        title="Tabelas"
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() => definirAberto(!aberto)}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M3 14h18M9 4v16M15 4v16" />
        </svg>
      </button>

      {aberto && !bloqueado && (
        <div className="arcana-table-panel">
          <div className="arcana-table-panel-title">
            <strong>Tabelas Arcanas</strong>

            <button
              type="button"
              aria-label="Fechar controles de tabela"
              onClick={() => definirAberto(false)}
            >
              ×
            </button>
          </div>

          <button
            type="button"
            className="arcana-table-insert"
            disabled={
              dentroTabela ||
              !editor.can().insertTable({
                rows: 3,
                cols: 3,
                withHeaderRow: true,
              })
            }
            onMouseDown={(evento) =>
              evento.preventDefault()
            }
            onClick={() => {
              if (!editor.isEditable ||
                  editor.isActive("table")) return;

              editor.chain().focus().insertTable({
                rows: 3,
                cols: 3,
                withHeaderRow: true,
              }).run();

              definirAberto(false);
            }}
          >
            Inserir tabela 3 × 3
          </button>

          <div className="arcana-table-command-grid">
            {comandos.map((comando) => (
              <button
                key={comando.nome}
                type="button"
                title={comando.nome}
                aria-label={comando.nome}
                disabled={
                  !dentroTabela ||
                  !comando.permitido()
                }
                onMouseDown={(evento) =>
                  evento.preventDefault()
                }
                onClick={() => {
                  if (!editor.isEditable ||
                      !editor.isActive("table") ||
                      !comando.permitido()) return;

                  comando.executar();
                  definirAberto(false);
                }}
              >
                <span aria-hidden="true">
                  {comando.simbolo}
                </span>
                {comando.nome}
              </button>
            ))}
          </div>

          <p className="arcana-table-help">
            Tab: próxima célula.
            Shift + Tab: célula anterior.
          </p>
        </div>
      )}
    </div>
  );
}