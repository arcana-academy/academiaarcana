"use client";

import { useState } from "react";

export default function BotaoImprimir() {
  const [preparando, setPreparando] = useState(false);

  async function imprimir() {
    setPreparando(true);

    // As imagens abaixo da tela só carregam ao rolar; sem isto sairiam em branco.
    await Promise.allSettled(
      Array.from(
        document.querySelectorAll<HTMLImageElement>(".arcana-leitura img"),
        (imagem) => {
          imagem.loading = "eager";
          return imagem.decode();
        }
      )
    );

    setPreparando(false);
    window.print();
  }

  return (
    <button
      type="button"
      className="auth-button arcana-botao-discreto"
      onClick={imprimir}
      disabled={preparando}
    >
      {preparando ? "Preparando..." : "Imprimir ou salvar em PDF"}
    </button>
  );
}
