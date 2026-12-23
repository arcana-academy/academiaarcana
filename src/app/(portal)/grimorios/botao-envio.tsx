"use client";

import { useFormStatus } from "react-dom";

/** Botão que fica bloqueado enquanto o formulário é enviado. */
export default function BotaoEnvio({
  children,
  enviando,
}: {
  children: string;
  enviando: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? enviando : children}
    </button>
  );
}
