import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import {
  verificarTabelasDocumento,
} from "../../lib/editor/table-security";

export const ArcanaTableProtection = Extension.create({
  name: "arcanaTableProtection",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("arcanaTableProtection"),

        filterTransaction(transaction) {
          if (!transaction.docChanged) {
            return true;
          }

          try {
            verificarTabelasDocumento(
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