"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  RegistroLocalImagens,
} from "../../lib/editor/image-local-registry";

const ContextoImagensArcana =
  createContext<RegistroLocalImagens | null>(null);

type ArmazenamentoImagens = {
  paginaId: string;
  armazenadas: ReadonlySet<string>;
  confirmarArmazenada: (id: string) => void;
};

const ContextoArmazenamentoImagens =
  createContext<ArmazenamentoImagens | null>(null);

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
  paginaId: string;
  imagensArmazenadas: readonly string[];
  children: ReactNode;
};

export function ProvedorImagensArcana({
  paginaId,
  imagensArmazenadas,
  children,
}: Props) {
  const [armazenadas, setArmazenadas] =
    useState<ReadonlySet<string>>(
      () => new Set(imagensArmazenadas)
    );

  const confirmarArmazenada = useCallback((id: string) => {
    setArmazenadas((atuais) => new Set(atuais).add(id));
  }, []);

  const armazenamento = useMemo(
    () => ({ paginaId, armazenadas, confirmarArmazenada }),
    [paginaId, armazenadas, confirmarArmazenada]
  );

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
      <ContextoArmazenamentoImagens.Provider
        value={armazenamento}
      >
        {children}
      </ContextoArmazenamentoImagens.Provider>
    </ContextoImagensArcana.Provider>
  );
}

export function useRegistroImagensArcana():
  RegistroLocalImagens | null {
  return useContext(ContextoImagensArcana);
}

export function useArmazenamentoImagens(): ArmazenamentoImagens {
  const armazenamento = useContext(ContextoArmazenamentoImagens);

  if (!armazenamento) {
    throw new Error("Armazenamento de imagens indisponivel.");
  }

  return armazenamento;
}
