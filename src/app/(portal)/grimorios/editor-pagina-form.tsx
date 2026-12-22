"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { salvarPagina } from "./workspace-actions";

type Props = {
  grimoireId: string;
  notebookId: string;
  chapterId: string;
  pageId: string;
  initialTitle: string;
  initialContent: string;
};

type Formato = "titulo" | "negrito" | "italico" | "lista";

function formatarTrechos(texto: string): ReactNode[] {
  return texto
    .split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g)
    .map((trecho, indice) => {
      if (trecho.startsWith("**") && trecho.endsWith("**")) {
        return <strong key={indice}>{trecho.slice(2, -2)}</strong>;
      }
      if (trecho.startsWith("*") && trecho.endsWith("*")) {
        return <em key={indice}>{trecho.slice(1, -1)}</em>;
      }
      return trecho;
    });
}

function Previa({ conteudo }: { conteudo: string }) {
  const linhas = conteudo.replace(/\r\n/g, "\n").split("\n");
  const blocos: ReactNode[] = [];

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    if (linha.startsWith("- ")) {
      const itens: string[] = [];
      const chave = i;
      while (i < linhas.length && linhas[i].startsWith("- ")) {
        itens.push(linhas[i].slice(2));
        i++;
      }
      blocos.push(
        <ul key={chave}>
          {itens.map((item, indice) => (
            <li key={indice}>{formatarTrechos(item)}</li>
          ))}
        </ul>
      );
      i--;
    } else if (linha.startsWith("## ")) {
      blocos.push(<h3 key={i}>{formatarTrechos(linha.slice(3))}</h3>);
    } else if (linha.startsWith("# ")) {
      blocos.push(<h2 key={i}>{formatarTrechos(linha.slice(2))}</h2>);
    } else {
      blocos.push(
        <p key={i}>{linha ? formatarTrechos(linha) : "\u00a0"}</p>
      );
    }
  }

  return <div className="arcana-editor-preview">{blocos}</div>;
}

export default function EditorPaginaForm({
  grimoireId,
  notebookId,
  chapterId,
  pageId,
  initialTitle,
  initialContent,
}: Props) {
  const [titulo, setTitulo] = useState(initialTitle);
  const [conteudo, setConteudo] = useState(initialContent);
  const [salvando, setSalvando] = useState(false);
  const [mostrarPrevia, setMostrarPrevia] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const textoRef = useRef<HTMLTextAreaElement>(null);

  const alterado = titulo !== initialTitle || conteudo !== initialContent;

  useEffect(() => {
    function aoPressionar(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "s") {
        evento.preventDefault();
        if (!salvando) formRef.current?.requestSubmit();
      }
    }
    window.addEventListener("keydown", aoPressionar);
    return () => window.removeEventListener("keydown", aoPressionar);
  }, [salvando]);

  useEffect(() => {
    if (!alterado || salvando) return;
    function avisarSaida(evento: BeforeUnloadEvent) {
      evento.preventDefault();
      evento.returnValue = "";
    }
    window.addEventListener("beforeunload", avisarSaida);
    return () => window.removeEventListener("beforeunload", avisarSaida);
  }, [alterado, salvando]);

  function aplicarFormato(formato: Formato) {
    const campo = textoRef.current;
    if (!campo || salvando) return;
    const inicio = campo.selectionStart;
    const fim = campo.selectionEnd;
    let proximo = "";
    let selecaoInicio = inicio;
    let selecaoFim = fim;

    if (formato === "negrito" || formato === "italico") {
      const marcador = formato === "negrito" ? "**" : "*";
      const escolhido = conteudo.slice(inicio, fim) || "texto";
      proximo =
        conteudo.slice(0, inicio) +
        marcador + escolhido + marcador +
        conteudo.slice(fim);
      selecaoInicio = inicio + marcador.length;
      selecaoFim = selecaoInicio + escolhido.length;
    } else {
      const inicioLinha =
        inicio === 0 ? 0 : conteudo.lastIndexOf("\n", inicio - 1) + 1;
      const indiceFimLinha = conteudo.indexOf("\n", fim);
      const fimLinha = indiceFimLinha < 0 ? conteudo.length : indiceFimLinha;
      const trecho = conteudo.slice(inicioLinha, fimLinha);
      const prefixo = formato === "titulo" ? "## " : "- ";
      const novoTrecho =
        formato === "lista"
          ? trecho.split("\n").map((linha) => prefixo + linha).join("\n")
          : prefixo + trecho;
      proximo = conteudo.slice(0, inicioLinha) + novoTrecho + conteudo.slice(fimLinha);
      selecaoInicio = inicioLinha + prefixo.length;
      selecaoFim = inicioLinha + novoTrecho.length;
    }

    if (proximo.length > 1000000) return;
    setConteudo(proximo);
    requestAnimationFrame(() => {
      campo.focus();
      campo.setSelectionRange(selecaoInicio, selecaoFim);
    });
  }

  return (
    <form
      ref={formRef}
      action={salvarPagina}
      className="auth-form arcana-editor-form"
      onSubmit={() => setSalvando(true)}
    >
      <input type="hidden" name="grimoire_id" value={grimoireId} />
      <input type="hidden" name="notebook_id" value={notebookId} />
      <input type="hidden" name="chapter_id" value={chapterId} />
      <input type="hidden" name="page_id" value={pageId} />

      <label htmlFor="arcana-titulo">Título da página</label>
      <input
        id="arcana-titulo"
        name="title"
        value={titulo}
        onChange={(evento) => setTitulo(evento.target.value)}
        minLength={1}
        maxLength={160}
        required
      />

      <div className="arcana-editor-topline">
        <label htmlFor="arcana-conteudo">Conteúdo</label>
        <span className="arcana-editor-status" role="status" aria-live="polite">
          {salvando
            ? "Salvando..."
            : alterado
              ? "Alterações não salvas"
              : "Todas as alterações estão salvas"}
        </span>
      </div>

      <div className="arcana-editor-toolbar" role="group" aria-label="Formatação da página">
        <button type="button" onClick={() => aplicarFormato("titulo")} disabled={salvando}>
          Título
        </button>
        <button type="button" onClick={() => aplicarFormato("negrito")} disabled={salvando}>
          Negrito
        </button>
        <button type="button" onClick={() => aplicarFormato("italico")} disabled={salvando}>
          Itálico
        </button>
        <button type="button" onClick={() => aplicarFormato("lista")} disabled={salvando}>
          Lista
        </button>
        <button
          type="button"
          aria-expanded={mostrarPrevia}
          aria-controls="arcana-previsualizacao"
          onClick={() => setMostrarPrevia((atual) => !atual)}
        >
          {mostrarPrevia ? "Ocultar prévia" : "Pré-visualizar"}
        </button>
      </div>

      <textarea
        ref={textoRef}
        id="arcana-conteudo"
        name="content"
        value={conteudo}
        onChange={(evento) => setConteudo(evento.target.value)}
        rows={18}
        maxLength={1000000}
        placeholder="Escreva suas anotações aqui..."
      />

      {mostrarPrevia && (
        <section id="arcana-previsualizacao" aria-label="Pré-visualização da página">
          <h2>Pré-visualização</h2>
          {conteudo.length > 20000 && (
            <p>Prévia limitada aos primeiros 20.000 caracteres. O texto completo será salvo.</p>
          )}
          <Previa conteudo={conteudo.slice(0, 20000)} />
        </section>
      )}

      <div className="arcana-editor-footer">
        <span>Use Ctrl + S (ou ⌘ + S) para salvar.</span>
        <button type="submit" disabled={salvando}>
          {salvando ? "Salvando..." : "Salvar página"}
        </button>
      </div>
    </form>
  );
}
