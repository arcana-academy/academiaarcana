"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CopiaCaderno } from "../../../lib/editor/caderno-recovery";
import { enviarImagem } from "../../../lib/editor/image-upload";
import { enviarPagina } from "./enviar-pagina";

const LIMITE_RESPOSTA_MS = 60_000;

async function gravar(
  dados: object
): Promise<{ id: string; versao: string }> {
  let resposta: Response;
  let corpo: { id: string; versao: string; livres?: number } | null = null;

  try {
    resposta = await fetch("/grimorios/recuperar-caderno", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
      signal: AbortSignal.timeout(LIMITE_RESPOSTA_MS),
    });

    if (resposta.ok || resposta.status === 409) corpo = await resposta.json();
  } catch {
    throw new Error("Falha de comunicação. Verifique a internet.");
  }

  if (resposta.ok && corpo) return corpo;

  if (resposta.status === 409) {
    throw new Error(
      "Não há espaço para as imagens desta cópia: cada conta guarda até 200, " +
        `e ${corpo?.livres === 1 ? "resta 1 lugar" : `restam ${corpo?.livres ?? 0} lugares`}.`
    );
  }

  throw new Error(
    resposta.status === 401
      ? "Sua sessão expirou. Entre novamente em outra aba, sem fechar esta."
      : "Não foi possível gravar uma parte do caderno."
  );
}

const contar = (quantidade: number, um: string, varios: string) =>
  `${quantidade} ${quantidade === 1 ? um : varios}`;

export default function RecuperarCaderno({
  grimorioId,
}: {
  grimorioId: string;
}) {
  const router = useRouter();
  const [aviso, setAviso] = useState<{
    estado: "trabalhando" | "pronto" | "falhou";
    texto: string;
  } | null>(null);
  const [novoId, setNovoId] = useState("");
  const [pendente, setPendente] = useState<{
    copia: CopiaCaderno;
    feito: Map<string, unknown>;
  } | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const naTela = useRef(true);
  const trabalhando = aviso?.estado === "trabalhando";

  useEffect(() => {
    naTela.current = true;
    return () => {
      naTela.current = false;
    };
  }, []);

  useEffect(() => {
    if (!trabalhando) return;
    const avisar = (evento: BeforeUnloadEvent) => evento.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [trabalhando]);

  const progresso = (texto: string) => {
    // Sair da tela interrompe na próxima página.
    if (!naTela.current) throw new Error("Recuperação interrompida.");
    setAviso({ estado: "trabalhando", texto });
  };

  const falhar = (erro: unknown, fim: string) =>
    setAviso({
      estado: "falhou",
      texto: (erro instanceof Error ? erro.message : "Ocorreu um erro.") + fim,
    });

  async function escolher(arquivo: File) {
    setPendente(null);
    setNovoId("");

    try {
      progresso("Conferindo a cópia...");
      const { lerCopiaCaderno } = await import(
        "../../../lib/editor/caderno-recovery"
      );
      const copia = await lerCopiaCaderno(arquivo, (feitas, total) =>
        progresso(`Conferindo a página ${feitas + 1} de ${total}...`)
      );
      const confirmado = window.confirm(
        `Recuperar o caderno "${copia.titulo}"?\n` +
          `Cópia de ${new Date(copia.exportadoEm).toLocaleString("pt-BR")}: ` +
          `${contar(copia.capitulos.length, "capítulo", "capítulos")}, ` +
          `${contar(copia.paginas, "página", "páginas")} e ` +
          `${contar(copia.imagens, "imagem", "imagens")}.\n` +
          "Um caderno novo será criado neste grimório. " +
          "Os cadernos que já existem não mudam."
      );

      if (!confirmado) {
        setAviso(null);
        return;
      }

      await continuar({ copia, feito: new Map() });
    } catch (erro) {
      falhar(erro, " Nada foi criado.");
    }
  }

  async function continuar(atual: NonNullable<typeof pendente>) {
    const { copia, feito } = atual;

    try {
      progresso("Criando o caderno...");
      const { recuperarCaderno } = await import(
        "../../../lib/editor/caderno-recovery"
      );
      const id = await recuperarCaderno(
        copia,
        {
          criarCaderno: async (dados) =>
            (await gravar({ etapa: "caderno", grimorioId, ...dados })).id,
          criarCapitulo: async (dados) =>
            (await gravar({ etapa: "capitulo", ...dados })).id,
          criarPagina: (dados) => gravar({ etapa: "pagina", ...dados }),
          enviarImagem,
          salvarPagina: async (dados) => {
            const formulario = new FormData();
            formulario.set("grimoire_id", grimorioId);
            formulario.set("notebook_id", dados.cadernoId);
            formulario.set("chapter_id", dados.capituloId);
            formulario.set("page_id", dados.paginaId);
            formulario.set("title", dados.titulo);
            formulario.set("content", dados.conteudo);
            formulario.set("expected_updated_at", dados.versao);

            const resultado = await enviarPagina(formulario).catch(() => {
              throw new Error("Falha de comunicação. Verifique a internet.");
            });

            if (!resultado.ok) {
              throw new Error(`Não foi possível gravar "${dados.titulo}".`);
            }
          },
          concluir: async (dados) => {
            await gravar({ etapa: "concluir", ...dados });
          },
        },
        feito,
        (feitas, total) =>
          progresso(
            feitas < total
              ? `Recuperando a página ${feitas + 1} de ${total}...`
              : "Concluindo..."
          )
      );

      setPendente(null);
      setNovoId(id);
      setAviso({
        estado: "pronto",
        texto:
          `Caderno recuperado com ${contar(copia.paginas, "página", "páginas")} ` +
          `e ${contar(copia.imagens, "imagem", "imagens")}.`,
      });
      router.refresh();
    } catch (erro) {
      if (feito.has("caderno")) {
        setPendente(atual);
        falhar(
          erro,
          " O que já foi recuperado está no caderno marcado como " +
            "\"recuperação incompleta\". Você pode continuar de onde parou."
        );
      } else {
        falhar(erro, " Nada foi criado.");
      }
    }
  }

  return (
    <>
      <input
        ref={campo}
        type="file"
        accept=".zip,application/zip"
        aria-label="Arquivo da cópia do caderno"
        hidden
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          evento.target.value = "";
          if (arquivo) void escolher(arquivo);
        }}
      />
      <p>
        <button
          type="button"
          className="auth-button arcana-botao-discreto"
          disabled={trabalhando}
          onClick={() =>
            pendente ? void continuar(pendente) : campo.current?.click()
          }
        >
          {trabalhando
            ? "Recuperando..."
            : pendente
              ? "Continuar recuperação"
              : "Escolher arquivo da cópia"}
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
      {novoId && (
        <p>
          <Link
            href={`/grimorios/${grimorioId}/cadernos/${novoId}`}
            className="arcana-link-secundario"
          >
            Abrir caderno recuperado
          </Link>
        </p>
      )}
    </>
  );
}
