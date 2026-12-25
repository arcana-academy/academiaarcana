import { Extension, Node, type Editor } from "@tiptap/core";
import { NodeSelection, Plugin, PluginKey } from "@tiptap/pm/state";

import { formulaSelecionada } from "../../lib/editor/formula";
import {
  LIMITES_FORMULA,
  verificarFormulasDocumento,
} from "../../lib/editor/formula-security";

/** Janela de fórmulas aberta ou fechada. */
export const CHAVE_FORMULA = new PluginKey<boolean>("arcanaFormula");

export function mudarJanelaFormula(editor: Editor, aberta: boolean) {
  editor.view.dispatch(editor.state.tr.setMeta(CHAVE_FORMULA, aberta));
}

function criarFormula(nome: "inlineMath" | "blockMath") {
  const emBloco = nome === "blockMath";
  const tag = emBloco ? "div" : "span";
  const tipoHTML = emBloco ? "block-math" : "inline-math";
  const classe = `arcana-formula arcana-formula-${emBloco ? "bloco" : "linha"}`;

  return Node.create({
    name: nome,
    group: emBloco ? "block" : "inline",
    inline: !emBloco,
    atom: true,

    addAttributes() {
      return {
        latex: {
          default: "",
          parseHTML: (elemento) => elemento.getAttribute("data-latex"),
          renderHTML: ({ latex }) => ({ "data-latex": latex }),
        },
      };
    },

    // Permite recortar e colar a fórmula; só o texto LaTeX é aproveitado.
    parseHTML() {
      return [
        {
          tag: `${tag}[data-type="${tipoHTML}"]`,
          getAttrs: (elemento) => {
            const latex = elemento.getAttribute("data-latex") ?? "";
            return latex.trim() && latex.length <= LIMITES_FORMULA.caracteres
              ? null
              : false;
          },
        },
      ];
    },

    renderHTML({ node, HTMLAttributes }) {
      return [
        tag,
        { ...HTMLAttributes, "data-type": tipoHTML, class: classe },
        node.attrs.latex,
      ];
    },

    renderText({ node }) {
      return node.attrs.latex;
    },

    addNodeView() {
      return ({ node, editor, getPos }) => {
        const latex: string = node.attrs.latex;
        const dom = document.createElement(tag);

        dom.className = classe;
        // O texto digitado fica visível enquanto o KaTeX não chega, ou se falhar.
        dom.textContent = latex;

        import("./formula-katex")
          .then(({ desenharFormula }) => {
            try {
              desenharFormula(latex, dom, emBloco);
            } catch {
              dom.classList.add("arcana-formula-invalida");
              dom.textContent = `Fórmula inválida: ${latex}`;
            }
          })
          .catch(() => {});

        dom.addEventListener("click", () => {
          const posicao = getPos();
          if (!editor.isEditable || posicao === undefined) return;

          const { tr } = editor.state;
          editor.view.dispatch(
            tr
              .setSelection(NodeSelection.create(tr.doc, posicao))
              .setMeta(CHAVE_FORMULA, true)
          );
        });

        return { dom };
      };
    },
  });
}

export const ArcanaFormulaLinha = criarFormula("inlineMath");
export const ArcanaFormulaBloco = criarFormula("blockMath");

export const ArcanaFormulaControle = Extension.create({
  name: "arcanaFormulaControle",
  // Antes do Enter comum, que abriria um parágrafo.
  priority: 1000,

  addKeyboardShortcuts() {
    return {
      Enter: () => {
        if (!formulaSelecionada(this.editor.state.selection)) return false;
        mudarJanelaFormula(this.editor, true);
        return true;
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<boolean>({
        key: CHAVE_FORMULA,

        state: {
          init: () => false,
          apply: (transacao, aberta) =>
            transacao.getMeta(CHAVE_FORMULA) ?? aberta,
        },

        // Colar várias vezes não pode passar dos limites da página.
        filterTransaction(transacao) {
          if (!transacao.docChanged) return true;

          try {
            verificarFormulasDocumento(transacao.doc.toJSON());
            return true;
          } catch {
            return false;
          }
        },
      }),
    ];
  },
});
