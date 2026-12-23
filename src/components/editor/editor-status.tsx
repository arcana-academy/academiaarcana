"use client";

import type { Editor } from "@tiptap/react";

type Props = {
  editor: Editor;
};

export default function EditorStatus({ editor }: Props) {
  const texto = editor.getText({
    blockSeparator: "\n",
  });

  const palavras = texto.trim()
    ? texto.trim().split(/\s+/u).length
    : 0;

  const caracteres = Array.from(texto).length;

  return (
    <div className="arcana-visual-status">
      <span>
        Palavras: {palavras.toLocaleString("pt-BR")}
      </span>

      <span>
        Caracteres: {caracteres.toLocaleString("pt-BR")}
      </span>

      <span>Ctrl+Z: desfazer</span>

      <span>Ctrl+Y: refazer</span>
    </div>
  );
}