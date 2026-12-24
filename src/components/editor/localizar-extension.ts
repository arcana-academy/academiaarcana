import { Extension, type Editor } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { localizarTrechos, type Trecho } from "../../lib/editor/localizar";

type Estado = {
  aberto: boolean;
  termo: string;
  diferenciar: boolean;
  trechos: Trecho[];
  /** Posição do trecho em destaque na lista, ou -1 sem resultado. */
  atual: number;
};

type Mudanca = {
  aberto?: boolean;
  termo?: string;
  diferenciar?: boolean;
  /** Trecho a destacar. */
  atual?: number;
  /** Destaca o primeiro trecho a partir desta posição do documento. */
  desde?: number;
};

export const LIMITE_TERMO = 200;

// Só os trechos próximos do atual são pintados, para textos longos.
const PINTADOS = 500;

export const CHAVE_LOCALIZAR = new PluginKey<Estado>("arcanaLocalizar");

/** Muda a busca, sem alterar o documento nem o histórico de desfazer. */
export function mudarBusca(editor: Editor, mudanca: Mudanca) {
  editor.view.dispatch(editor.state.tr.setMeta(CHAVE_LOCALIZAR, mudanca));
}

export function abrirBusca(editor: Editor) {
  const { doc, selection: { from, to } } = editor.state;
  const selecionado = doc.textBetween(from, to, "\n", "\n");
  const aproveitar =
    selecionado.trim() &&
    selecionado.length <= LIMITE_TERMO &&
    !selecionado.includes("\n");

  mudarBusca(editor, {
    aberto: true,
    desde: from,
    ...(aproveitar && { termo: selecionado }),
  });

  return true;
}

export const ArcanaLocalizar = Extension.create({
  name: "arcanaLocalizar",

  addKeyboardShortcuts() {
    return { "Mod-f": () => abrirBusca(this.editor) };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<Estado>({
        key: CHAVE_LOCALIZAR,

        state: {
          init: () => ({
            aberto: false,
            termo: "",
            diferenciar: false,
            trechos: [],
            atual: -1,
          }),

          apply(transacao, anterior) {
            const mudanca: Mudanca | undefined =
              transacao.getMeta(CHAVE_LOCALIZAR);

            if (!mudanca && !transacao.docChanged) return anterior;

            const aberto = mudanca?.aberto ?? anterior.aberto;
            const termo = mudanca?.termo ?? anterior.termo;
            const diferenciar = mudanca?.diferenciar ?? anterior.diferenciar;
            const mesmaBusca =
              !transacao.docChanged &&
              aberto === anterior.aberto &&
              termo === anterior.termo &&
              diferenciar === anterior.diferenciar;
            const trechos = mesmaBusca
              ? anterior.trechos
              : aberto
                ? localizarTrechos(transacao.doc, termo, diferenciar)
                : [];

            let atual = mudanca?.atual;

            if (atual === undefined) {
              const destacado = anterior.trechos[anterior.atual];
              const desde =
                mudanca?.desde ??
                (destacado
                  ? transacao.mapping.map(destacado.from)
                  : transacao.selection.from);
              atual = Math.max(
                0,
                trechos.findIndex(({ from }) => from >= desde)
              );
            }

            return {
              aberto,
              termo,
              diferenciar,
              trechos,
              atual: Math.min(atual, trechos.length - 1),
            };
          },
        },

        props: {
          decorations(state) {
            const busca = CHAVE_LOCALIZAR.getState(state);
            if (!busca?.trechos.length) return null;

            const { trechos, atual } = busca;
            const inicio = Math.max(0, atual - PINTADOS);

            return DecorationSet.create(
              state.doc,
              trechos
                .slice(inicio, atual + PINTADOS)
                .map(({ from, to }, indice) =>
                  Decoration.inline(from, to, {
                    class:
                      inicio + indice === atual
                        ? "arcana-localizado is-atual"
                        : "arcana-localizado",
                  })
                )
            );
          },
        },
      }),
    ];
  },
});
