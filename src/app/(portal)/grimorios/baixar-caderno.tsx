"use client";

import { useEffect, useRef, useState } from "react";
import { baixarArquivo } from "../../../lib/baixar-arquivo";
import type {
  IndiceCaderno,
  PaginaCaderno,
} from "../../../lib/editor/caderno-backup";

const LIMITE_LEITURA_MS = 60_000;

async function ler<T>(endereco: string): Promise<T> {
  let resposta: Response;

  try {
    resposta = await fetch(endereco, {
      cache: "no-store",
      signal: AbortSignal.timeout(LIMITE_LEITURA_MS),
    });

    if (resposta.ok) return (await resposta.json()) as T;
  } catch {
    throw new Error("Falha de comunicação. Verifique a internet.");
  }

  throw new Error(
    resposta.status === 401
      ? "Sua sessão expirou. Entre novamente."
      : "Não foi possível ler o conteúdo."
  );
}

const contar = (quantidade: number, um: string, varios: string) =>
  `${quantidade} ${quantidade === 1 ? um : varios}`;

export default function BaixarCaderno({ cadernoId }: { cadernoId: string }) {
  const [aviso, setAviso] = useState<{
    estado: "criando" | "pronta" | "falhou";
    texto: string;
  } | null>(null);
  const naTela = useRef(true);
  const criando = aviso?.estado === "criando";

  useEffect(() => {
    naTela.current = true;
    return () => {
      naTela.current = false;
    };
  }, []);

  async function baixar() {
    const base = `/grimorios/copia/${cadernoId}`;

    // Sair da tela interrompe a cópia na próxima página.
    const seguir = () => {
      if (!naTela.current) throw new Error("Cópia interrompida.");
    };

    setAviso({ estado: "criando", texto: "Reunindo as páginas..." });

    try {
      const [{ criarCopiaCaderno }, indice] = await Promise.all([
        import("../../../lib/editor/caderno-backup"),
        ler<IndiceCaderno>(base),
      ]);

      const copia = await criarCopiaCaderno(
        indice,
        (id) => ler<PaginaCaderno>(`${base}?pagina=${id}`),
        (feitas, total) => {
          seguir();
          setAviso({
            estado: "criando",
            texto:
              feitas < total
                ? `Copiando a página ${feitas + 1} de ${total}...`
                : "Montando o arquivo...",
          });
        }
      );

      seguir();
      baixarArquivo(copia.arquivo, copia.nome);
      setAviso({
        estado: "pronta",
        texto:
          `Cópia criada com ${contar(copia.paginas, "página", "páginas")} e ` +
          `${contar(copia.imagens, "imagem", "imagens")}. ` +
          `Guarde o arquivo ${copia.nome}.`,
      });
    } catch (erro) {
      setAviso({
        estado: "falhou",
        texto:
          (erro instanceof Error ? erro.message : "Ocorreu um erro.") +
          " A cópia não foi criada e o caderno continua como estava.",
      });
    }
  }

  return (
    <>
      <p>
        <button
          type="button"
          className="auth-button arcana-botao-discreto"
          onClick={baixar}
          disabled={criando}
        >
          {criando ? "Criando a cópia..." : "Baixar caderno completo"}
        </button>
      </p>
      {aviso && (
        <p
          role={aviso.estado === "falhou" ? "alert" : "status"}
          className={aviso.estado === "falhou" ? "auth-error" : "auth-success"}
        >
          {aviso.texto}
        </p>
      )}
    </>
  );
}
