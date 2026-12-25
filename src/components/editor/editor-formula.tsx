"use client";

import type { Editor } from "@tiptap/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  formulaSelecionada,
  gravarFormula,
  sairDaFormula,
} from "../../lib/editor/formula";
import {
  LIMITES_FORMULA,
  verificarFormulasDocumento,
} from "../../lib/editor/formula-security";
import { CHAVE_FORMULA, mudarJanelaFormula } from "./formula-extension";

type Props = {
  editor: Editor;
};

/** O texto selecionado entra entre `antes` e `depois`. */
type Modelo = {
  nome: string;
  sinal: string;
  antes: string;
  depois?: string;
  /** Sinal com letras entra no nome, para o comando de voz achar o botão. */
  sinalNoNome?: boolean;
};

const ESTRUTURAS: Modelo[] = [
  {
    nome: "Fração",
    sinal: "a/b",
    antes: "\\frac{",
    depois: "}{}",
    sinalNoNome: true,
  },
  {
    nome: "Potência",
    sinal: "xⁿ",
    antes: "^{",
    depois: "}",
    sinalNoNome: true,
  },
  {
    nome: "Índice",
    sinal: "xₙ",
    antes: "_{",
    depois: "}",
    sinalNoNome: true,
  },
  { nome: "Raiz quadrada", sinal: "√", antes: "\\sqrt{", depois: "}" },
  { nome: "Soma", sinal: "∑", antes: "\\sum_{", depois: "}^{} " },
  { nome: "Integral", sinal: "∫", antes: "\\int_{", depois: "}^{} " },
  { nome: "Vezes", sinal: "×", antes: "\\times " },
  { nome: "Mais ou menos", sinal: "±", antes: "\\pm " },
  { nome: "Diferente", sinal: "≠", antes: "\\neq " },
  { nome: "Menor ou igual", sinal: "≤", antes: "\\leq " },
  { nome: "Maior ou igual", sinal: "≥", antes: "\\geq " },
  { nome: "Infinito", sinal: "∞", antes: "\\infty " },
];

const LETRAS: Modelo[] = [
  { nome: "Alfa", sinal: "α", antes: "\\alpha " },
  { nome: "Beta", sinal: "β", antes: "\\beta " },
  { nome: "Gama", sinal: "γ", antes: "\\gamma " },
  { nome: "Delta", sinal: "δ", antes: "\\delta " },
  { nome: "Delta maiúsculo", sinal: "Δ", antes: "\\Delta " },
  { nome: "Teta", sinal: "θ", antes: "\\theta " },
  { nome: "Lambda", sinal: "λ", antes: "\\lambda " },
  { nome: "Mi", sinal: "μ", antes: "\\mu " },
  { nome: "Pi", sinal: "π", antes: "\\pi " },
  { nome: "Sigma", sinal: "σ", antes: "\\sigma " },
  { nome: "Fi", sinal: "φ", antes: "\\varphi " },
  { nome: "Ômega", sinal: "ω", antes: "\\omega " },
];

export default function EditorFormula({ editor }: Props) {
  const aberta = Boolean(CHAVE_FORMULA.getState(editor.state));
  const editando = formulaSelecionada(editor.state.selection) !== null;
  const rotulo = editando ? "Editar fórmula" : "Inserir fórmula";

  return (
    <div className="arcana-toolbar-grupo">
      <button
        type="button"
        title={rotulo}
        aria-label={rotulo}
        aria-haspopup="dialog"
        className={editando ? "is-active" : undefined}
        disabled={!editor.isEditable || editor.isActive("codeBlock")}
        onMouseDown={(evento) => evento.preventDefault()}
        onClick={() => mudarJanelaFormula(editor, true)}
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
          <path d="M18 7V4H6l7 8-7 8h12v-3" />
        </svg>
      </button>

      {/* Fora do formulário da página: Enter aqui não pode salvá-la. */}
      {aberta &&
        editor.isEditable &&
        createPortal(<JanelaFormula editor={editor} />, document.body)}
    </div>
  );
}

function JanelaFormula({ editor }: Props) {
  const [inicial] = useState(() => formulaSelecionada(editor.state.selection));
  const [latex, setLatex] = useState(inicial?.latex ?? "");
  const [emBloco, setEmBloco] = useState(inicial?.emBloco ?? false);
  const [invalida, setInvalida] = useState(false);
  const [aviso, setAviso] = useState("");
  const janelaRef = useRef<HTMLDialogElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const previaRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    let atual = true;
    const previa = previaRef.current;

    if (!previa || !latex.trim()) {
      previa?.replaceChildren();
      setInvalida(false);
      return;
    }

    import("./formula-katex")
      .then(({ desenharFormula }) => {
        if (!atual) return;

        try {
          desenharFormula(latex, previa, emBloco);
          setInvalida(false);
        } catch {
          previa.replaceChildren();
          setInvalida(true);
        }
      })
      // Sem conexão não há prévia, mas a fórmula ainda pode ser gravada.
      .catch(() => atual && previa.replaceChildren(latex));

    return () => {
      atual = false;
    };
  }, [latex, emBloco]);

  function fechar() {
    editor.view.dispatch(
      sairDaFormula(editor.state.tr).setMeta(CHAVE_FORMULA, false)
    );
  }

  function usarModelo({ antes, depois = "" }: Modelo) {
    const campo = campoRef.current;
    if (!campo) return;

    const { selectionStart: inicio, selectionEnd: fim, value } = campo;
    const cursor = inicio + antes.length + (depois ? fim - inicio : 0);

    campo.setRangeText(
      antes + (depois ? value.slice(inicio, fim) : "") + depois,
      inicio,
      fim
    );
    campo.focus();
    campo.setSelectionRange(cursor, cursor);
    setAviso("");
    setLatex(campo.value);
  }

  function gravar() {
    if (!latex.trim()) {
      setAviso("Escreva a fórmula antes de gravar.");
    } else if (latex.length > LIMITES_FORMULA.caracteres) {
      setAviso(
        `A fórmula passa de ${LIMITES_FORMULA.caracteres.toLocaleString("pt-BR")} caracteres.`
      );
    } else if (invalida) {
      setAviso("Corrija a fórmula antes de gravar.");
    } else {
      const transacao = gravarFormula(editor.state.tr, {
        latex: latex.trim(),
        emBloco,
      });

      try {
        verificarFormulasDocumento(transacao.doc.toJSON());
      } catch {
        setAviso("Esta página atingiu o limite de fórmulas.");
        return;
      }

      editor.view.dispatch(transacao.setMeta(CHAVE_FORMULA, false));
      return;
    }

    campoRef.current?.focus();
  }

  function remover() {
    editor.view.dispatch(
      editor.state.tr.deleteSelection().setMeta(CHAVE_FORMULA, false)
    );
  }

  const modelos = (rotulo: string, lista: Modelo[]) => (
    <div className="arcana-formula-modelos" role="group" aria-label={rotulo}>
      {lista.map((modelo) => (
        <button
          key={modelo.nome}
          type="button"
          title={modelo.nome}
          aria-label={
            modelo.sinalNoNome ? `${modelo.nome}, ${modelo.sinal}` : modelo.nome
          }
          onClick={() => usarModelo(modelo)}
        >
          {modelo.sinal}
        </button>
      ))}
    </div>
  );

  return (
    <dialog
      ref={janelaRef}
      className="arcana-formula-janela"
      aria-labelledby={`${id}-titulo`}
      onCancel={(evento) => {
        evento.preventDefault();
        fechar();
      }}
    >
      <h2 id={`${id}-titulo`}>
        {inicial ? "Editar fórmula" : "Inserir fórmula"}
      </h2>

      <label htmlFor={`${id}-latex`}>Fórmula em LaTeX</label>
      <textarea
        ref={campoRef}
        id={`${id}-latex`}
        rows={3}
        maxLength={LIMITES_FORMULA.caracteres}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Exemplo: \frac{a}{b}"
        aria-describedby={`${id}-ajuda ${id}-aviso`}
        aria-invalid={invalida}
        value={latex}
        onChange={(evento) => {
          setAviso("");
          setLatex(evento.target.value);
        }}
        onKeyDown={(evento) => {
          if (
            evento.key === "Enter" &&
            !evento.shiftKey &&
            !evento.nativeEvent.isComposing
          ) {
            evento.preventDefault();
            gravar();
          }
        }}
      />
      <p id={`${id}-ajuda`} className="arcana-formula-ajuda">
        Escreva ou use os botões. Enter grava, e Esc cancela.
      </p>

      {modelos("Estruturas e sinais", ESTRUTURAS)}
      {modelos("Letras gregas", LETRAS)}

      <fieldset>
        <legend>Posição</legend>
        <label>
          <input
            type="radio"
            name={`${id}-posicao`}
            checked={!emBloco}
            onChange={() => setEmBloco(false)}
          />
          No meio da frase
        </label>
        <label>
          <input
            type="radio"
            name={`${id}-posicao`}
            checked={emBloco}
            onChange={() => setEmBloco(true)}
          />
          Em linha própria
        </label>
      </fieldset>

      <div className="arcana-formula-previa" role="group" aria-label="Prévia">
        <div ref={previaRef} />
        {!latex.trim() && <span>A prévia aparece aqui.</span>}
        {invalida && <span>Fórmula incompleta ou com erro.</span>}
      </div>

      <p id={`${id}-aviso`} role="alert" className="arcana-formula-aviso">
        {aviso}
      </p>

      <div className="arcana-formula-acoes">
        {inicial && (
          <button type="button" onClick={remover}>
            Remover
          </button>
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
