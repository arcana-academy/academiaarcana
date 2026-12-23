import Image from "@tiptap/extension-image";

import {
  verificarAtributosImagem,
} from "../../lib/editor/image-security";

export const ArcanaImage = Image.extend({
  name: "image",

  draggable: true,

  selectable: true,

  addAttributes() {
    return {
      imageId: {
        default: null,
        rendered: false,
      },

      alt: {
        default: "",
        rendered: false,
      },

      caption: {
        default: "",
        rendered: false,
      },

      widthPercent: {
        default: 100,
        rendered: false,
      },

      alignment: {
        default: "center",
        rendered: false,
      },

      originalWidth: {
        default: null,
        rendered: false,
      },

      originalHeight: {
        default: null,
        rendered: false,
      },
    };
  },

  parseHTML() {
    return [];
  },

  addInputRules() {
    return [];
  },

  addCommands() {
    return {};
  },

  parseMarkdown() {
    throw new Error(
      "Importacao Markdown de imagens nao permitida."
    );
  },

  renderMarkdown() {
    throw new Error(
      "Exportacao Markdown de imagens nao permitida."
    );
  },

  renderHTML({ node }) {
    try {
      verificarAtributosImagem(node.attrs);
    } catch {
      return [
        "div",
        {
          class: "arcana-image-invalid",
          role: "note",
        },
        "Referencia de imagem invalida.",
      ];
    }

    const attrs = node.attrs;

    return [
      "figure",
      {
        class: "arcana-image-placeholder",
        "data-alignment": attrs.alignment,
        style: `width: ${attrs.widthPercent}%`,
      },
      [
        "div",
        {
          class: "arcana-image-placeholder-content",
          role: "img",
          "aria-label":
            attrs.alt || "Imagem Arcana",
        },
        "Imagem Arcana - armazenamento pendente",
      ],
      [
        "figcaption",
        {},
        attrs.caption,
      ],
    ];
  },
}).configure({
  inline: false,
  allowBase64: false,
  resize: false,
});