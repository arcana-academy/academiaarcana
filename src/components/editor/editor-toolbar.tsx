"use client";

import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import EditorColorControls from "./editor-color-controls";
import EditorTypographyControls from "./editor-typography-controls";
import EditorTableControls from "./editor-table-controls";
import EditorFormula from "./editor-formula";
import EditorLink from "./editor-link";
import EditorLocalizar from "./editor-localizar";

type Props = {
  editor: Editor;
};

type NomeIcone =
  | "undo"
  | "redo"
  | "bold"
  | "italic"
  | "underline"
  | "strike"
  | "highlight"
  | "bullet"
  | "ordered"
  | "task"
  | "quote"
  | "separator"
  | "code"
  | "alignLeft"
  | "alignCenter"
  | "alignRight"
  | "alignJustify"
  | "clear";

function Icone({ nome }: { nome: NomeIcone }) {
  const desenhos: Record<NomeIcone, ReactNode> = {
    undo: (
      <>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10a6 6 0 0 1 0 12" />
      </>
    ),
    redo: (
      <>
        <path d="m15 14 5-5-5-5" />
        <path d="M20 9H10a6 6 0 0 0 0 12" />
      </>
    ),
    bold: (
      <>
        <path d="M6 4h8a4 4 0 0 1 0 8H6z" />
        <path d="M6 12h9a4 4 0 0 1 0 8H6z" />
      </>
    ),
    italic: (
      <>
        <path d="M19 4h-9M14 20H5M15 4 9 20" />
      </>
    ),
    underline: (
      <>
        <path d="M6 4v8a6 6 0 0 0 12 0V4" />
        <path d="M4 21h16" />
      </>
    ),
    strike: (
      <>
        <path d="M4 12h16" />
        <path d="M17 7c0-4-10-4-10 0 0 2 2 3 5 4" />
        <path d="M7 17c0 4 10 4 10 0 0-2-2-3-5-4" />
      </>
    ),
    highlight: (
      <>
        <path d="m12 4 8 8-7 7-8-8z" />
        <path d="m5 11-2 6 4 4 6-2" />
        <path d="M3 22h10" />
      </>
    ),
    bullet: (
      <>
        <circle cx="4" cy="6" r="1" />
        <circle cx="4" cy="12" r="1" />
        <circle cx="4" cy="18" r="1" />
        <path d="M9 6h12M9 12h12M9 18h12" />
      </>
    ),
    ordered: (
      <>
        <path d="M3 4h1v5M2 9h4" />
        <path d="M2 14c0-3 5-3 5 0 0 2-5 4-5 6h5" />
        <path d="M10 6h11M10 17h11" />
      </>
    ),
    task: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <path d="m4 6 2 2 3-4M14 6h7" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 17h7" />
      </>
    ),
    quote: (
      <>
        <path d="M10 6H5v7h5v-4c0 6-2 8-5 9" />
        <path d="M21 6h-5v7h5v-4c0 6-2 8-5 9" />
      </>
    ),
    separator: <path d="M4 12h16" />,
    code: (
      <>
        <path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18" />
      </>
    ),
    alignLeft: (
      <path d="M3 5h18M3 10h12M3 15h18M3 20h12" />
    ),
    alignCenter: (
      <path d="M3 5h18M6 10h12M3 15h18M6 20h12" />
    ),
    alignRight: (
      <path d="M3 5h18M9 10h12M3 15h18M9 20h12" />
    ),
    alignJustify: (
      <path d="M3 5h18M3 10h18M3 15h18M3 20h18" />
    ),
    clear: (
      <>
        <path d="M4 4h15M11 4 7 16M4 16h6" />
        <path d="m15 14 6 6m0-6-6 6" />
      </>
    ),
  };

  return (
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
      focusable="false"
    >
      {desenhos[nome]}
    </svg>
  );
}

type Controle = {
  rotulo: string;
  icone: NomeIcone;
  executar: () => boolean;
  ativo?: boolean;
  desabilitado?: boolean;
};

export default function EditorToolbar({ editor }: Props) {
  const historico: Controle[] = [
    {
      rotulo: "Desfazer",
      icone: "undo",
      executar: () => editor.chain().focus().undo().run(),
      desabilitado: !editor.can().undo(),
    },
    {
      rotulo: "Refazer",
      icone: "redo",
      executar: () => editor.chain().focus().redo().run(),
      desabilitado: !editor.can().redo(),
    },
  ];

  const formatacao: Controle[] = [
    {
      rotulo: "Negrito",
      icone: "bold",
      executar: () => editor.chain().focus().toggleBold().run(),
      ativo: editor.isActive("bold"),
    },
    {
      rotulo: "Itálico",
      icone: "italic",
      executar: () => editor.chain().focus().toggleItalic().run(),
      ativo: editor.isActive("italic"),
    },
    {
      rotulo: "Sublinhado",
      icone: "underline",
      executar: () => editor.chain().focus().toggleUnderline().run(),
      ativo: editor.isActive("underline"),
    },
    {
      rotulo: "Tachado",
      icone: "strike",
      executar: () => editor.chain().focus().toggleStrike().run(),
      ativo: editor.isActive("strike"),
    },
    {
      rotulo: "Marca-texto",
      icone: "highlight",
      executar: () => editor.chain().focus().toggleHighlight().run(),
      ativo: editor.isActive("highlight"),
    },
  ];

  const alinhamentos: Controle[] = [
    {
      rotulo: "Alinhar à esquerda",
      icone: "alignLeft",
      executar: () =>
        editor.chain().focus().setTextAlign("left").run(),
      ativo:
        editor.isActive({ textAlign: "left" }) ||
        editor.isActive({ textAlign: null }),
      desabilitado: !editor.can().setTextAlign("left"),
    },
    {
      rotulo: "Centralizar",
      icone: "alignCenter",
      executar: () =>
        editor.chain().focus().setTextAlign("center").run(),
      ativo: editor.isActive({ textAlign: "center" }),
      desabilitado: !editor.can().setTextAlign("center"),
    },
    {
      rotulo: "Alinhar à direita",
      icone: "alignRight",
      executar: () =>
        editor.chain().focus().setTextAlign("right").run(),
      ativo: editor.isActive({ textAlign: "right" }),
      desabilitado: !editor.can().setTextAlign("right"),
    },
    {
      rotulo: "Justificar",
      icone: "alignJustify",
      executar: () =>
        editor.chain().focus().setTextAlign("justify").run(),
      ativo: editor.isActive({ textAlign: "justify" }),
      desabilitado: !editor.can().setTextAlign("justify"),
    },
  ];

  const listas: Controle[] = [
    {
      rotulo: "Lista simples",
      icone: "bullet",
      executar: () => editor.chain().focus().toggleBulletList().run(),
      ativo: editor.isActive("bulletList"),
    },
    {
      rotulo: "Lista numerada",
      icone: "ordered",
      executar: () => editor.chain().focus().toggleOrderedList().run(),
      ativo: editor.isActive("orderedList"),
    },
    {
      rotulo: "Lista de tarefas",
      icone: "task",
      executar: () => editor.chain().focus().toggleTaskList().run(),
      ativo: editor.isActive("taskList"),
    },
  ];

  const blocos: Controle[] = [
    {
      rotulo: "Citação",
      icone: "quote",
      executar: () => editor.chain().focus().toggleBlockquote().run(),
      ativo: editor.isActive("blockquote"),
    },
    {
      rotulo: "Separador",
      icone: "separator",
      executar: () => editor.chain().focus().setHorizontalRule().run(),
    },
    {
      rotulo: "Bloco de código",
      icone: "code",
      executar: () => editor.chain().focus().toggleCodeBlock().run(),
      ativo: editor.isActive("codeBlock"),
    },
    {
      rotulo: "Limpar formatação",
      icone: "clear",
      executar: () =>
                editor.chain()
          .focus()
          .unsetAllMarks()
          .clearNodes()
          .unsetTextAlign()
          .run(),
    },
  ];

  const nivel = editor.isActive("heading", { level: 2 })
    ? "2"
    : editor.isActive("heading", { level: 3 })
      ? "3"
      : editor.isActive("heading", { level: 4 })
        ? "4"
        : "0";

  function renderizarGrupo(
    rotulo: string,
    controles: Controle[]
  ) {
    return (
      <div
        className="arcana-toolbar-grupo"
        role="group"
        aria-label={rotulo}
      >
        {controles.map((controle) => (
          <button
            key={controle.icone}
            type="button"
            title={controle.rotulo}
            aria-label={controle.rotulo}
            aria-pressed={controle.ativo}
            disabled={!editor.isEditable || controle.desabilitado}
            className={controle.ativo ? "is-active" : undefined}
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => controle.executar()}
          >
            <Icone nome={controle.icone} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className="arcana-visual-toolbar arcana-toolbar-compacta"
      role="group"
      aria-label="Ferramentas de formatação"
    >
      {renderizarGrupo("Histórico", historico)}

      <div className="arcana-toolbar-grupo">
        <select
          aria-label="Estilo do parágrafo"
          title="Estilo do parágrafo"
          value={nivel}
          disabled={!editor.isEditable}
          onChange={(evento) => {
            const valor = evento.target.value;

            if (valor === "2" || valor === "3" || valor === "4") {
              editor.chain().focus().setHeading({
                level: Number(valor) as 2 | 3 | 4,
              }).run();
            } else {
              editor.chain().focus().setParagraph().run();
            }
          }}
        >
          <option value="0">Parágrafo</option>
          <option value="2">Título principal</option>
          <option value="3">Seção</option>
          <option value="4">Subtítulo</option>
        </select>
      </div>

      {renderizarGrupo("Formatação de texto", formatacao)}
      <EditorTableControls editor={editor} />
      <EditorTypographyControls editor={editor} />
      <EditorColorControls editor={editor} />
      {renderizarGrupo("Alinhamento de texto", alinhamentos)}
      {renderizarGrupo("Listas", listas)}
      {renderizarGrupo("Blocos e formatação", blocos)}
      <EditorLink editor={editor} />
      <EditorFormula editor={editor} />
      <EditorLocalizar editor={editor} />
    </div>
  );
}