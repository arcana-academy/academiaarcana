import { Extension } from "@tiptap/core";

import {
  Plugin,
  PluginKey,
} from "@tiptap/pm/state";

import {
  verificarImagensDocumento,
} from "../../lib/editor/image-security";

export const CHAVE_PROTECAO_IMAGEM =
  new PluginKey("arcanaImageProtection");

export const ArcanaImageProtection =
  Extension.create({
    name: "arcanaImageProtection",

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: CHAVE_PROTECAO_IMAGEM,

          filterTransaction(transaction) {
            if (!transaction.docChanged) {
              return true;
            }

            try {
              transaction.doc.check();

              verificarImagensDocumento(
                transaction.doc.toJSON()
              );

              return true;
            } catch {
              return false;
            }
          },
        }),
      ];
    },
  });