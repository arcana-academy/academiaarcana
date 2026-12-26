import { Mark } from "@tiptap/core";

import { enderecoPermitido, normalizarEndereco } from "../../lib/editor/link";

export const ArcanaLink = Mark.create({
  name: "link",
  // Escrever logo depois do link não o aumenta.
  inclusive: false,

  addAttributes() {
    return { href: { default: null, rendered: false } };
  },

  parseHTML() {
    return [
      {
        tag: "a[href]",
        getAttrs: (elemento) => {
          const href = elemento.getAttribute("href") ?? "";
          const endereco = /^https?:/i.test(href)
            ? normalizarEndereco(href)
            : null;

          // Texto colado com endereço recusado entra sem o link.
          return endereco ? { href: endereco } : false;
        },
      },
    ];
  },

  renderHTML({ mark }) {
    return [
      "a",
      enderecoPermitido(mark.attrs.href)
        ? {
            href: mark.attrs.href,
            target: "_blank",
            rel: "noopener noreferrer nofollow",
          }
        : {},
      0,
    ];
  },
});
