"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";

import { substituirTrechos, type Trecho } from "../../lib/editor/localizar";
import {
  abrirBusca,
  CHAVE_LOCALIZAR,
  LIMITE_TERMO,
  mudarBusca,
} from "./localizar-extension";

type Props = {
  editor: Editor;
};

export default function EditorLocalizar({ editor }: Props) {
  const aberto = CHAVE_LOCALIZAR.getState(editor.state)?.aberto;

  return (
    <>
      <div
        className="arcana-toolbar-grupo"
        role="group"
        aria-label="Localizar no texto"
      >
        <button
          type="button"
          title="Localizar e substituir (Ctrl+F)"
          aria-label="Localizar e substituir"
          aria-expanded={aberto}
          onMouseDown={(evento) => evento.preventDefault()}
          onClick={() =>
            aberto
              ? mudarBusca(editor, { aberto: false })
              : abrirBusca(editor)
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
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m15.5 15.5 5 5" />
          </svg>
        </button>
      </div>

      {aberto && <Painel editor={editor} />}
    </>
  );
}

function Painel({ editor }: Props) {
  const { termo, diferenciar, trechos, atual } =
    CHAVE_LOCALIZAR.getState(editor.state)!;
  const [novoTexto, setNovoTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const termoRef = useRef<HTMLInputElement>(null);
  const destacado: Trecho | undefined = trechos[atual];
  const total = trechos.length;

  useEffect(() => {
    termoRef.current?.select();
  }, []);

  useEffect(() => {
    if (destacado === undefined) return;

    editor.view.dom
      .querySelector(".arcana-localizado.is-atual")
      ?.scrollIntoView({ block: "center" });
  }, [editor, destacado]);

  function irPara(passo: number) {
    if (!total) return;

    setAviso("");
    mudarBusca(editor, { atual: (atual + passo + total) % total });
  }

  function substituir(alvos: Trecho[]) {
    if (!alvos.length || !editor.isEditable) return;

    const transacao = substituirTrechos(editor.state.tr, alvos, novoTexto);

    // Continua depois do texto novo, que pode conter o próprio termo.
    editor.view.dispatch(
      transacao.setMeta(CHAVE_LOCALIZAR, {
        desde: alvos[0].from + novoTexto.length,
      })
    );

    // As proteções de imagens e tabelas podem recusar a alteração.
    if (!editor.state.doc.eq(transacao.doc)) {
      setAviso("Não foi possível substituir. O texto não mudou.");
      return;
    }

    setAviso(
      alvos.length === 1
        ? "1 trecho substituído."
        : `${alvos.length.toLocaleString("pt-BR")} trechos substituídos.`
    );

    // Sem mais resultados, o botão usado é desabilitado e perderia o foco.
    if (alvos.length === total) termoRef.current?.focus();
  }

  function fechar() {
    mudarBusca(editor, { aberto: false });

    if (destacado) editor.commands.setTextSelection(destacado);
    editor.view.focus();
  }

  const resultado = !termo.trim()
    ? ""
    : total
      ? `${(atual + 1).toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")}`
      : "Nenhum resultado.";

  return (
    <div
      className="arcana-localizar"
      role="group"
      aria-label="Localizar e substituir"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.preventDefault();
          fechar();
        }
      }}
    >
      <div className="arcana-localizar-linha">
        <input
          ref={termoRef}
          type="text"
          aria-label="Localizar"
          placeholder="Localizar"
          maxLength={LIMITE_TERMO}
          autoComplete="off"
          value={termo}
          onChange={(evento) => {
            setAviso("");
            mudarBusca(editor, { termo: evento.target.value });
          }}
          onKeyDown={(evento) => {
            if (evento.key !== "Enter") return;

            // Enter não pode enviar o formulário da página.
            evento.preventDefault();
            if (!evento.nativeEvent.isComposing) {
              irPara(evento.shiftKey ? -1 : 1);
            }
          }}
        />
        <button
          type="button"
          aria-label="Resultado anterior"
          title="Resultado anterior (Shift+Enter)"
          disabled={!total}
          onClick={() => irPara(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Próximo resultado"
          title="Próximo resultado (Enter)"
          disabled={!total}
          onClick={() => irPara(1)}
        >
          ↓
        </button>
        <button
          type="button"
          aria-label="Fechar localizar"
          title="Fechar (Esc)"
          onClick={fechar}
        >
          ×
        </button>
      </div>

      <div className="arcana-localizar-linha">
        <input
          type="text"
          aria-label="Substituir por"
          placeholder="Substituir por"
          maxLength={LIMITE_TERMO}
          autoComplete="off"
          value={novoTexto}
          onChange={(evento) => setNovoTexto(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key !== "Enter") return;

            evento.preventDefault();
            if (!evento.nativeEvent.isComposing && destacado) {
              substituir([destacado]);
            }
          }}
        />
        <button
          type="button"
          disabled={!destacado || !editor.isEditable}
          onClick={() => destacado && substituir([destacado])}
        >
          Substituir
        </button>
        <button
          type="button"
          disabled={!total || !editor.isEditable}
          onClick={() => substituir(trechos)}
        >
          Todos
        </button>
      </div>

      <div className="arcana-localizar-linha">
        <label>
          <input
            type="checkbox"
            checked={diferenciar}
            onChange={(evento) => {
              setAviso("");
              mudarBusca(editor, { diferenciar: evento.target.checked });
            }}
          />
          Diferenciar maiúsculas
        </label>
        <span role="status">
          {[aviso, resultado].filter(Boolean).join(" ")}
        </span>
      </div>
    </div>
  );
}
