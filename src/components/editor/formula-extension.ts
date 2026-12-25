import { Node } from "@tiptap/core";

function criarFormula(nome: "inlineMath" | "blockMath") {
  const emBloco = nome === "blockMath";
  const tag = emBloco ? "div" : "span";
  const classe = `arcana-formula arcana-formula-${emBloco ? "bloco" : "linha"}`;

  return Node.create({
    name: nome,
    group: emBloco ? "block" : "inline",
    inline: !emBloco,
    atom: true,

    addAttributes() {
      return { latex: { default: "", rendered: false } };
    },

    // Nesta etapa, colar conteúdo não cria fórmulas.
    parseHTML() {
      return [];
    },

    renderHTML({ node }) {
      return [tag, { class: classe }, node.attrs.latex];
    },

    renderText({ node }) {
      return node.attrs.latex;
    },

    addNodeView() {
      return ({ node }) => {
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

        return { dom };
      };
    },
  });
}

export const ArcanaFormulaLinha = criarFormula("inlineMath");
export const ArcanaFormulaBloco = criarFormula("blockMath");
