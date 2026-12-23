import { Extension } from "@tiptap/core";

import {
  FONTES_ARCANA,
  obterFonteCSS,
  tamanhoPermitido,
} from "../../lib/editor/editor-typography";

export const ArcanaTypography = Extension.create({
  name: "arcanaTypography",

  addGlobalAttributes() {
    return [{
      types: ["textStyle"],

      attributes: {
        fontFamily: {
          default: null,

          parseHTML: (element) => {
            const valor = element.style.fontFamily
              .split(",")[0]
              .trim()
              .replace(/["']/g, "")
              .toLowerCase();

            return FONTES_ARCANA.find(
              (fonte) =>
                fonte.valor.toLowerCase() === valor
            )?.valor ?? null;
          },

          renderHTML: (attributes) => {
            const fonte = obterFonteCSS(
              attributes.fontFamily
            );

            return fonte
              ? { style: `font-family: ${fonte}` }
              : {};
          },
        },

        fontSize: {
          default: null,

          parseHTML: (element) => {
            const tamanho = element.style.fontSize.trim();

            return tamanhoPermitido(tamanho)
              ? tamanho
              : null;
          },

          renderHTML: (attributes) => {
            if (!tamanhoPermitido(attributes.fontSize)) {
              return {};
            }

            return {
              style: `font-size: ${attributes.fontSize}`,
            };
          },
        },
      },
    }];
  },
});