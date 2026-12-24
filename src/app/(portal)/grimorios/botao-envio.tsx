"use client";

import { useFormStatus } from "react-dom";

/** Botão que fica bloqueado enquanto o formulário é enviado. */
export default function BotaoEnvio({
  children,
  enviando,
  rotulo,
}: {
  children: string;
  enviando: string;
  rotulo?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} aria-label={rotulo}>
      {pending ? enviando : children}
    </button>
  );
}
