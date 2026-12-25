"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "ref"> & {
  /** Nome lido junto do botão: "Mostrar senha", "Mostrar confirmação". */
  descricao?: string;
};

export default function CampoSenha({ descricao = "senha", ...campo }: Props) {
  const [visivel, setVisivel] = useState(false);
  const campoRef = useRef<HTMLInputElement>(null);

  // Enviada como texto comum, a senha poderia ficar no histórico do navegador.
  useEffect(() => {
    const formulario = campoRef.current?.form;
    const ocultar = () => setVisivel(false);

    formulario?.addEventListener("submit", ocultar);
    return () => formulario?.removeEventListener("submit", ocultar);
  }, []);

  const acao = visivel ? "Ocultar" : "Mostrar";

  return (
    <div className="arcana-campo-senha">
      <input
        {...campo}
        ref={campoRef}
        type={visivel ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />

      <button
        type="button"
        aria-controls={campo.id}
        aria-label={`${acao} ${descricao}`}
        onClick={() => setVisivel(!visivel)}
      >
        {acao}
      </button>
    </div>
  );
}
