import { ArcanaImage } from "./image-extension";
import {
  ArcanaFormulaBloco,
  ArcanaFormulaControle,
  ArcanaFormulaLinha,
} from "./formula-extension";
import { ArcanaLink } from "./link-extension";
import { ArcanaImageProtection } from "./image-protection-extension";
import { ArcanaTableProtection } from "./table-protection-extension";
import {
  Table,
  TableRow,
  TableCell,
  TableHeader,
} from "@tiptap/extension-table";
import { ArcanaTypography } from "./typography-extension";
import TextAlign from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";

import {
  corTextoPermitida,
  corDestaquePermitida,
} from "../../lib/editor/editor-palette";

function normalizarCorHTML(valor: string): string {
  const cor = valor.trim().toLowerCase();

  const rgb = cor.match(
    /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/
  );

  if (!rgb) {
    return cor;
  }

  const canais = rgb.slice(1).map(Number);

  if (canais.some((canal) => canal > 255)) {
    return "";
  }

  return "#" + canais
    .map((canal) => canal.toString(16).padStart(2, "0"))
    .join("");
}

const ArcanaColor = Color.extend({
  addGlobalAttributes() {
    return [{
      types: ["textStyle"],
      attributes: {
        color: {
          default: null,

          parseHTML: (element) => {
            const cor = normalizarCorHTML(
              element.style.color
            );

            return corTextoPermitida(cor)
              ? cor
              : null;
          },

          renderHTML: (attributes) => {
            if (!corTextoPermitida(attributes.color)) {
              return {};
            }

            return {
              style: `color: ${attributes.color}`,
            };
          },
        },
      },
    }];
  },
});

const ArcanaHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: null,

        parseHTML: (element) => {
          const cor = normalizarCorHTML(
            element.getAttribute("data-color") ||
            element.style.backgroundColor ||
            ""
          );

          return corDestaquePermitida(cor)
            ? cor
            : null;
        },

        renderHTML: (attributes) => {
          if (!corDestaquePermitida(attributes.color)) {
            return {};
          }

          return {
            "data-color": attributes.color,
            style: `background-color: ${attributes.color}`,
          };
        },
      },
    };
  },
});

export function criarExtensoesArcana() {
  return [
    StarterKit.configure({
      heading: {
        levels: [2, 3, 4],
      },
      link: false,
    }),

    TaskList,

    TaskItem.configure({
      nested: false,
    }),

    TextAlign.configure({
      types: ["heading", "paragraph"],
      alignments: ["left", "center", "right", "justify"],
      defaultAlignment: null,
    }),

    Table.configure({
      resizable: true,
      cellMinWidth: 80,
      lastColumnResizable: true,
    }),

    TableRow,
    TableCell,
    TableHeader,
    ArcanaTableProtection,
    ArcanaImage,
    ArcanaImageProtection,
    ArcanaFormulaLinha,
    ArcanaFormulaBloco,
    ArcanaFormulaControle,

    ArcanaLink,

    TextStyle,

    ArcanaTypography,

    ArcanaColor.configure({
      types: ["textStyle"],
    }),

    ArcanaHighlight.configure({
      multicolor: true,
    }),
  ];
}