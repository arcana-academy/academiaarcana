"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  RegistroLocalImagens,
} from "../../lib/editor/image-local-registry";

const ContextoImagensArcana =
  createContext<RegistroLocalImagens | null>(null);

const identidadesRegistro =
  new WeakMap<RegistroLocalImagens, string>();

export function obterIdentidadeRegistro(
  registro: RegistroLocalImagens
): string {
  const identidade = identidadesRegistro.get(registro);

  if (!identidade) {
    throw new Error(
      "Identidade da sessao de imagens indisponivel."
    );
  }

  return identidade;
}

type Props = {
  children: ReactNode;
};

export function ProvedorImagensArcana({
  children,
}: Props) {
  const [registro, setRegistro] =
    useState<RegistroLocalImagens | null>(null);

  useEffect(() => {
    const instancia = new RegistroLocalImagens();

    identidadesRegistro.set(
      instancia,
      globalThis.crypto.randomUUID()
    );

    setRegistro(instancia);

    return () => {
      try {
        instancia.encerrar();
      } catch {
        console.error(
          "Falha ao liberar recursos locais de imagens."
        );
      }
    };
  }, []);

  return (
    <ContextoImagensArcana.Provider
      value={registro}
    >
      {children}
    </ContextoImagensArcana.Provider>
  );
}

export function useRegistroImagensArcana():
  RegistroLocalImagens | null {
  return useContext(ContextoImagensArcana);
}