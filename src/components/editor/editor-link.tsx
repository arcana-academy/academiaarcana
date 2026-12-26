"use client";

import type { Editor } from "@tiptap/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  LIMITE_ENDERECO,
  linkSelecionado,
  normalizarEndereco,
} from "../../lib/editor/link";

type Props = {
  editor: Editor;
};

export default function EditorLink({ editor }: Props) {
  const [aberta, setAberta] = useState(false);
  const editando = linkSelecionado(editor.state) !== null;
  const rotulo = editando ? "Editar link" : "Inserir link";

  return (
    <div className="arcana-toolbar-grupo">
      <button
        type="button"
        title={rotulo}
        aria-label={rotulo}
        aria-haspopup="dialog"
        className={editando ? "is-active" : undefined}
        disabled={!editor.isEditable || !editor.can().setMark("link")}
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() => setAberta(true)}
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
          focusable="false"
        >
          <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
          <path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
        </svg>
      </button>

      {/* Fora do formulário da página: Enter aqui não pode salvá-la. */}
      {aberta &&
        editor.isEditable &&
        createPortal(
          <JanelaLink editor={editor} fechar={() => setAberta(false)} />,
          document.body
        )}
    </div>
  );
}

function JanelaLink({ editor, fechar }: Props & { fechar: () => void }) {
  const [inicial] = useState(() => linkSelecionado(editor.state));
  const [pedeTexto] = useState(!inicial && editor.state.selection.empty);
  const [endereco, setEndereco] = useState(inicial?.endereco ?? "");
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const janelaRef = useRef<HTMLDialogElement>(null);
  const campoRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const janela = janelaRef.current;
    janela?.showModal();
    campoRef.current?.focus();

    return () => {
      janela?.close();
      editor.view.focus();
    };
  }, [editor]);

  function gravar() {
    const href = normalizarEndereco(endereco);

    if (!href) {
      setAviso(
        endereco.trim()
          ? "Endereço inválido. Use um endereço da internet, como https://exemplo.com."
          : "Escreva o endereço antes de gravar."
      );
      campoRef.current?.focus();
      return;
    }

    const { state } = editor;

    if (pedeTexto) {
      const marcas = state.storedMarks ?? state.selection.$from.marks();
      const link = state.schema.marks.link.create({ href });

      editor.view.dispatch(
        state.tr
          .replaceSelectionWith(
            state.schema.text(
              texto.trim() || endereco.trim(),
              link.addToSet(marcas)
            ),
            false
          )
          .scrollIntoView()
      );
    } else {
      const { from, to } = inicial ?? state.selection;

      editor
        .chain()
        .setTextSelection({ from, to })
        .setMark("link", { href })
        .setTextSelection(to)
        .run();
    }

    fechar();
  }

  function remover() {
    editor.chain().setTextSelection(inicial!).unsetMark("link")
      .setTextSelection(inicial!.to).run();
    fechar();
  }

  return (
    <dialog
      ref={janelaRef}
      className="arcana-formula-janela"
      aria-labelledby={`${id}-titulo`}
      onCancel={(evento) => {
        evento.preventDefault();
        fechar();
      }}
      onKeyDown={(evento) => {
        if (
          evento.key === "Enter" &&
          evento.target instanceof HTMLInputElement &&
          !evento.nativeEvent.isComposing
        ) {
          evento.preventDefault();
          gravar();
        }
      }}
    >
      <h2 id={`${id}-titulo`}>{inicial ? "Editar link" : "Inserir link"}</h2>

      <label htmlFor={`${id}-endereco`}>Endereço</label>
      <input
        ref={campoRef}
        id={`${id}-endereco`}
        type="text"
        inputMode="url"
        maxLength={LIMITE_ENDERECO}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="https://exemplo.com"
        aria-describedby={`${id}-ajuda ${id}-aviso`}
        aria-invalid={Boolean(aviso)}
        value={endereco}
        onChange={(evento) => {
          setAviso("");
          setEndereco(evento.target.value);
        }}
      />

      {pedeTexto && (
        <>
          <label htmlFor={`${id}-texto`}>Texto do link (opcional)</label>
          <input
            id={`${id}-texto`}
            type="text"
            maxLength={500}
            autoComplete="off"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
          />
        </>
      )}

      <p id={`${id}-ajuda`} className="arcana-formula-ajuda">
        O link abre em outra aba. Enter grava, e Esc cancela.
      </p>

      <p id={`${id}-aviso`} role="alert" className="arcana-formula-aviso">
        {aviso}
      </p>

      <div className="arcana-formula-acoes">
        {inicial && (
          <>
            <a
              href={inicial.endereco}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              Abrir link
            </a>
            <button type="button" onClick={remover}>
              Remover
            </button>
          </>
        )}
        <button type="button" onClick={fechar}>
          Cancelar
        </button>
        <button type="button" className="is-principal" onClick={gravar}>
          {inicial ? "Gravar" : "Inserir"}
        </button>
      </div>
    </dialog>
  );
}
