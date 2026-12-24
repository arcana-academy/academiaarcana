"use client";

import { useSyncExternalStore } from "react";

const semAssinatura = () => () => {};

function formatar(iso: string, fuso?: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: fuso,
  }).format(new Date(iso));
}

/** Data e hora no fuso do navegador; até ele assumir, no fuso UTC. */
export default function DataLocal({ iso }: { iso: string }) {
  const texto = useSyncExternalStore(
    semAssinatura,
    () => formatar(iso),
    () => `${formatar(iso, "UTC")} (UTC)`
  );

  return <time dateTime={iso}>{texto}</time>;
}
