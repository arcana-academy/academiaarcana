"use client";

import {
  lerBackupDocumento,
  LIMITE_BACKUP,
} from "../../../lib/editor/document-recovery";

import {
  criarBackupDocumento,
  nomeArquivoBackup,
} from "../../../lib/editor/document-backup";

import { baixarArquivo } from "../../../lib/baixar-arquivo";
import { criarBackupCompleto } from "../../../lib/editor/image-backup-export";
import { reunirImagensBackup } from "../../../lib/editor/image-backup-collect";
import {
  ehBackupCompleto,
  lerBackupCompleto,
  restaurarImagensBackup,
} from "../../../lib/editor/image-backup-recovery";

import {
  podeEditarVisualmente,
  prepararConteudoVisual,
  podeEditarTextualmente,
  documentoEstruturadoInvalido,
} from "../../../lib/editor/editor-document";


import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { enviarPagina } from "./enviar-pagina";
import { esperaSalvamentoAutomatico } from "../../../lib/editor/salvamento-automatico";
import { verificarPersistenciaImagens } from "../../../lib/editor/image-persistence-guard";
import ArcanaEditor from "../../../components/editor/arcana-editor";
import {
  ProvedorImagensArcana,
  useArmazenamentoImagens,
  useRegistroImagensArcana,
} from "../../../components/editor/image-context";
import { listarImagensConteudo } from "../../../lib/editor/image-storage";
import { enviarImagem } from "../../../lib/editor/image-upload";
import type { JSONContent } from "@tiptap/core";
import {
  validarDocumento,
  verificarCompatibilidadeLegada,
} from "../../../lib/editor/validation";

type Props = {
  grimoireId: string;
  notebookId: string;
  chapterId: string;
  pageId: string;
  initialTitle: string;
  initialContent: string;
  initialUpdatedAt: string;
  imagensArmazenadas: string[];
};

type Formato = "titulo" | "negrito" | "italico" | "lista" | "sublinhado" | "tachado" | "destaque" | "subtitulo" | "numerada" | "citacao" | "separador" | "codigo" | "checklist";

function formatarTrechos(texto: string): ReactNode[] {
  return texto
    .split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|__[^_\n]+__|~~[^~\n]+~~|==[^=\n]+==)/g)
    .map((trecho, indice) => {
      if (trecho.startsWith("**") && trecho.endsWith("**")) {
        return <strong key={indice}>{trecho.slice(2, -2)}</strong>;
      }
      if (trecho.startsWith("*") && trecho.endsWith("*")) {
        return <em key={indice}>{trecho.slice(1, -1)}</em>;
      }
      if (trecho.startsWith("__") && trecho.endsWith("__")) {
        return <u key={indice}>{trecho.slice(2, -2)}</u>;
      }
      if (trecho.startsWith("~~") && trecho.endsWith("~~")) {
        return <s key={indice}>{trecho.slice(2, -2)}</s>;
      }
      if (trecho.startsWith("==") && trecho.endsWith("==")) {
        return <mark key={indice}>{trecho.slice(2, -2)}</mark>;
      }
      return trecho;
    });
}

function Previa({
  conteudo,
  aoAlternarTarefa,
  bloqueado,
}: {
  conteudo: string;
  aoAlternarTarefa: (indice: number) => void;
  bloqueado: boolean;
}) {
  const linhas = conteudo.replace(/\r\n/g, "\n").split("\n");
  const blocos: ReactNode[] = [];

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    if (/^- \[[ xX]\] /.test(linha)) {
      const concluida = /^- \[[xX]\] /.test(linha);
      const indiceLinha = i;

      blocos.push(
        <label
          key={i}
          className={`arcana-checklist-item ${concluida ? "concluida" : ""}`}
        >
          <input
            type="checkbox"
            checked={concluida}
            disabled={bloqueado}
            onChange={() => aoAlternarTarefa(indiceLinha)}
          />
          <span>{formatarTrechos(linha.slice(6))}</span>
        </label>
      );
    } else if (linha.startsWith("- ")) {
      const itens: string[] = [];
      const chave = i;
      while (i < linhas.length && linhas[i].startsWith("- ") && !/^- \[[ xX]\] /.test(linhas[i])) {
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
    } else if (/^\d+\. /.test(linha)) {
      const itens: string[] = [];
      const chave = i;
      const inicio = Number(linha.match(/^\d+/)?.[0] ?? 1);

      while (i < linhas.length && /^\d+\. /.test(linhas[i])) {
        itens.push(linhas[i].replace(/^\d+\. /, ""));
        i++;
      }

      blocos.push(
        <ol key={chave} start={inicio}>
          {itens.map((item, indice) => (
            <li key={indice}>{formatarTrechos(item)}</li>
          ))}
        </ol>
      );
      i--;
    } else if (linha.startsWith("> ")) {
      blocos.push(
        <blockquote key={i}>
          {formatarTrechos(linha.slice(2))}
        </blockquote>
      );
    } else if (linha.trim() === "---") {
      blocos.push(<hr key={i} />);
    } else if (linha.trim() === "```") {
      const chave = i;
      const trecho: string[] = [];
      i++;

      while (i < linhas.length && linhas[i].trim() !== "```") {
        trecho.push(linhas[i]);
        i++;
      }

      blocos.push(
        <pre key={chave}><code>{trecho.join("\n")}</code></pre>
      );
    } else if (linha.startsWith("### ")) {
      blocos.push(<h4 key={i}>{formatarTrechos(linha.slice(4))}</h4>);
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

export default function EditorPaginaForm(props: Props) {
  return (
    <ProvedorImagensArcana
      key={props.pageId}
      paginaId={props.pageId}
      imagensArmazenadas={props.imagensArmazenadas}
    >
      <EditorPaginaFormInterno {...props} />
    </ProvedorImagensArcana>
  );
}

function EditorPaginaFormInterno({
  grimoireId,
  notebookId,
  chapterId,
  pageId,
  initialTitle,
  initialContent,
  initialUpdatedAt,
}: Props) {
  const [titulo, setTitulo] = useState(initialTitle);
  const [historico, setHistorico] = useState<{
    passado: string[];
    presente: string;
    futuro: string[];
  }>({
    passado: [],
    presente: initialContent,
    futuro: [],
  });

  const conteudo = historico.presente;

  const [modoVisual, setModoVisual] = useState(
    () => podeEditarVisualmente(initialContent)
  );

  const [conteudoVisualInicial, setConteudoVisualInicial] =
    useState(initialContent);

  const [erroVisual, setErroVisual] = useState("");
  const erroVisualRef = useRef("");

  const documentoProtegido =
    documentoEstruturadoInvalido(initialContent);

  const modoTextualPermitido =
    podeEditarTextualmente(conteudo);

  const registroImagens = useRegistroImagensArcana();
  const { armazenadas, confirmarArmazenada } =
    useArmazenamentoImagens();

  // Imagens novas, com arquivo nesta sessao, sao enviadas ao salvar.
  // Somente referencias sem arquivo algum bloqueiam o salvamento.
  const imagensNovas = listarImagensConteudo(conteudo).filter(
    (id) => !armazenadas.has(id) && registroImagens?.possui(id)
  );

  const imagensDisponiveis = new Set([
    ...armazenadas,
    ...imagensNovas,
  ]);

  const persistenciaImagens =
    verificarPersistenciaImagens(conteudo, imagensDisponiveis);

  const imagensPendentes =
    persistenciaImagens.permitido === false &&
    persistenciaImagens.motivo === "imagens-pendentes";

  const persistenciaBloqueada =
    persistenciaImagens.permitido === false;

  function setConteudo(valor: string | ((atual: string) => string)) {
    setHistorico((atual) => {
      const proximo =
        typeof valor === "function"
          ? valor(atual.presente)
          : valor;

      if (proximo === atual.presente || proximo.length > 1000000) {
        return atual;
      }

      return {
        passado: [...atual.passado, atual.presente].slice(-30),
        presente: proximo,
        futuro: [],
      };
    });
  }

  function desfazer() {
    if (recuperandoRef.current) return;
    setHistorico((atual) => {
      if (atual.passado.length === 0) return atual;

      return {
        passado: atual.passado.slice(0, -1),
        presente: atual.passado[atual.passado.length - 1],
        futuro: [atual.presente, ...atual.futuro].slice(0, 30),
      };
    });
  }

  function refazer() {
    if (recuperandoRef.current) return;
    setHistorico((atual) => {
      if (atual.futuro.length === 0) return atual;

      return {
        passado: [...atual.passado, atual.presente].slice(-30),
        presente: atual.futuro[0],
        futuro: atual.futuro.slice(1),
      };
    });
  }
  const [salvando, setSalvando] = useState(false);

  // AA-ET17.12D.7A.4.40 - Salvamento automatico
  const [salvandoSozinho, setSalvandoSozinho] = useState(false);
  const [salvoAs, setSalvoAs] = useState("");
  const [falhasSeguidas, setFalhasSeguidas] = useState(0);

  // Texto que o servidor recusou: so tenta de novo se ele mudar.
  const [recusado, setRecusado] =
    useState<{ titulo: string; conteudo: string } | null>(null);

  // Uma copia recuperada so e gravada quando a pessoa mandar.
  const [aguardandoRevisao, setAguardandoRevisao] = useState(false);

  // Link clicado com texto ainda nao salvo: abre depois de salvar.
  const [destino, setDestino] = useState("");

  const alteradoDesdeRef = useRef(0);

  // Continuam valendo depois que a tela fecha, quando o estado ja nao muda.
  const router = useRouter();
  const versaoRef = useRef(initialUpdatedAt);
  const salvouRef = useRef(false);
  const envioAtualRef = useRef<Promise<void>>(Promise.resolve());

  const [progressoImagens, setProgressoImagens] = useState("");

  const exportandoRef = useRef(false);

  const [copiaCompleta, setCopiaCompleta] = useState<{
    estado: "criando" | "pronta" | "falhou";
    texto: string;
  } | null>(null);

  const salvandoRef = useRef(false);

  // AA-ET17.12D.7A.4.10
  // Ctrl + S durante um envio: salvar de novo quando ele terminar.
  const salvarEmSeguidaRef = useRef(false);

  // Ultimo envio cujo resultado nao chegou ao navegador.
  const envioNaoConfirmadoRef = useRef<FormData | null>(null);

  const recuperandoRef = useRef(false);

  // AA-ET17.12D.5D.3B
  const inserindoImagemRef = useRef(false);

  const [inserindoImagem, setInserindoImagem] =
    useState(false);

  function iniciarInsercaoImagem(): (() => void) | null {
    if (
      inserindoImagemRef.current ||
      salvandoRef.current ||
      recuperandoRef.current ||
      documentoProtegido ||
      erroVisualRef.current ||
      conflitoSalvamento
    ) {
      return null;
    }

    inserindoImagemRef.current = true;
    setInserindoImagem(true);

    let liberado = false;

    return () => {
      if (liberado) return;

      liberado = true;
      inserindoImagemRef.current = false;
      setInserindoImagem(false);
    };
  }

  const arquivoBackupRef =
    useRef<HTMLInputElement>(null);

  const [recuperando, setRecuperando] =
    useState(false);

  const [revisaoEditor, setRevisaoEditor] =
    useState(0);

  const [tituloSalvo, setTituloSalvo] =
    useState(initialTitle);

  const [conteudoSalvo, setConteudoSalvo] =
    useState(initialContent);

  const [versaoAtual, setVersaoAtual] =
    useState(initialUpdatedAt);

  const [mensagemSalvamento, setMensagemSalvamento] =
    useState("");

  const [erroSalvamento, setErroSalvamento] =
    useState(false);

  const [conflitoSalvamento, setConflitoSalvamento] =
    useState(false);
  const [mostrarPrevia, setMostrarPrevia] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const textoRef = useRef<HTMLTextAreaElement>(null);

  const alterado =
    titulo.trim() !== tituloSalvo.trim() ||
    conteudo !== conteudoSalvo ||
    Boolean(erroVisual);

  const salvamentoImpedido =
    inserindoImagem ||
    recuperando ||
    aguardandoRevisao ||
    documentoProtegido ||
    conflitoSalvamento ||
    persistenciaBloqueada ||
    Boolean(erroVisual) ||
    (recusado?.titulo === titulo && recusado.conteudo === conteudo);

  async function recuperarCopiaSeguranca(arquivo: File) {
    if (
      inserindoImagemRef.current ||
      exportandoRef.current ||
      salvandoRef.current ||
      recuperandoRef.current ||
      documentoProtegido ||
      erroVisualRef.current ||
      conflitoSalvamento
    ) {
      return;
    }

    recuperandoRef.current = true;
    setRecuperando(true);
    setCopiaCompleta(null);

    // Retira da sessao as imagens da copia se ela nao chegar ao editor.
    let desfazerImagens = () => {};

    try {
      const completo = (await ehBackupCompleto(arquivo))
        ? await lerBackupCompleto(arquivo, pageId)
        : null;

      if (!completo && arquivo.size > LIMITE_BACKUP) {
        throw new Error("Arquivo acima do limite de 8 MiB.");
      }

      const resultado = completo
        ? { valido: true as const, ...completo.manifesto.pagina }
        : lerBackupDocumento(await arquivo.text(), pageId);

      if (resultado.valido === false) {
        throw new Error(resultado.erro);
      }

      if (
        !podeEditarTextualmente(conteudoSalvo) &&
        podeEditarTextualmente(resultado.conteudo)
      ) {
        throw new Error(
          "Uma cópia legada não pode substituir um documento V2."
        );
      }

      if (resultado.versaoOriginal !== versaoAtual) {
        throw new Error(
          "Esta cópia pertence a outra revisão da página. " +
          "A recuperação direta foi bloqueada para proteger " +
          "o documento atual. Preserve o arquivo original."
        );
      }

      if (completo && completo.imagens.length > 0) {
        if (!registroImagens) {
          throw new Error("O editor ainda está abrindo. Tente novamente.");
        }

        desfazerImagens = await restaurarImagensBackup(
          completo.imagens,
          registroImagens,
          armazenadas
        );
      }

      const confirmado = window.confirm(
        "Recuperar as anotações desta cópia?\n" +
        "Titulo: " + resultado.titulo + "\n" +
        (completo ? `Imagens: ${completo.imagens.length}\n` : "") +
        "O conteúdo aberto será substituído no editor." +
        "\nNenhuma gravação será realizada automaticamente."
      );

      if (!confirmado) return;

      desfazerImagens = () => {};

      setAguardandoRevisao(true);
      setTitulo(resultado.titulo);

      setHistorico({
        passado: [],
        presente: resultado.conteudo,
        futuro: [],
      });

      setConteudoVisualInicial(resultado.conteudo);

      setModoVisual(
        podeEditarVisualmente(resultado.conteudo)
      );

      setRevisaoEditor(anterior => anterior + 1);

      erroVisualRef.current = "";
      setErroVisual("");

      setErroSalvamento(false);

      setMensagemSalvamento(
        "Cópia recuperada no editor. " +
        "Revise as anotações e clique em Salvar página. " +
        "Até lá, nada é salvo automaticamente."
      );
    } catch (erro) {
      setErroSalvamento(true);

      setMensagemSalvamento(
        erro instanceof Error
          ? erro.message
          : "Não foi possível recuperar a cópia."
      );
    } finally {
      desfazerImagens();
      recuperandoRef.current = false;
      setRecuperando(false);
    }
  }

  // AA-ET17.7.2I.3
  function exportarCopiaSeguranca() {
    if (inserindoImagemRef.current || salvandoRef.current || recuperandoRef.current || erroVisualRef.current) return;

    try {
      const backup = criarBackupDocumento({
        titulo,
        conteudo,
        versao: versaoAtual,
        paginaId: pageId,
      });

      const arquivo = new Blob(
        [backup],
        { type: "application/json;charset=utf-8" }
      );

      baixarArquivo(arquivo, nomeArquivoBackup(titulo));
    } catch {
      window.alert(
        "Não foi possível iniciar a exportação. " +
        "Seu documento continua aberto."
      );
    }
  }

  // AA-ET17.12D.7A.4.26
  async function exportarCopiaCompleta() {
    if (
      inserindoImagemRef.current ||
      exportandoRef.current ||
      salvandoRef.current ||
      recuperandoRef.current ||
      erroVisualRef.current
    ) {
      return;
    }

    exportandoRef.current = true;
    setCopiaCompleta({ estado: "criando", texto: "Reunindo as imagens..." });

    try {
      const imagens = await reunirImagensBackup(
        pageId,
        conteudo,
        registroImagens
      );

      const { arquivo, nome, manifesto } = await criarBackupCompleto(
        { paginaId: pageId, titulo, conteudo, versao: versaoAtual },
        imagens
      ).catch(() => {
        throw new Error("O conteúdo da página não pôde ser conferido.");
      });

      baixarArquivo(arquivo, nome);

      const quantidade = manifesto.imagens.length;
      setCopiaCompleta({
        estado: "pronta",
        texto:
          "Cópia criada com o texto e " +
          (quantidade === 1 ? "1 imagem" : `${quantidade} imagens`) +
          `. Guarde o arquivo ${nome}.`,
      });
    } catch (erro) {
      setCopiaCompleta({
        estado: "falhou",
        texto:
          (erro instanceof Error ? erro.message : "Ocorreu um erro.") +
          " A cópia não foi criada e a página continua aberta.",
      });
    } finally {
      exportandoRef.current = false;
    }
  }

  function atualizarDocumentoVisual(documento: JSONContent) {
    if (recuperandoRef.current) return;
    const resultado = prepararConteudoVisual(
      documento,
      conteudoVisualInicial
    );

    if (resultado.valido === false) {
      erroVisualRef.current = resultado.erro;
      setErroVisual(resultado.erro);
      return;
    }

    erroVisualRef.current = "";
    setErroVisual("");
    setConteudo(resultado.conteudo);
  }

  function alternarModo() {
    if (inserindoImagemRef.current || salvandoRef.current || recuperandoRef.current || erroVisualRef.current || documentoProtegido) return;

    if (modoVisual) {
      if (!modoTextualPermitido) return;

      setHistorico({
        passado: [],
        presente: conteudo,
        futuro: [],
      });

      setModoVisual(false);
      return;
    }

    const resultado = verificarCompatibilidadeLegada(conteudo);

    if (resultado.valido === false) {
      window.alert(resultado.erro);
      return;
    }

    setConteudoVisualInicial(conteudo);
    setModoVisual(true);
  }

  useEffect(() => {
    function aoPressionar(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "s") {
        evento.preventDefault();

        if (salvandoRef.current) {
          salvarEmSeguidaRef.current = true;
          return;
        }

        if (
          !inserindoImagemRef.current &&
          !recuperandoRef.current &&
          !persistenciaBloqueada
        ) {
          formRef.current?.requestSubmit();
        }
      }
    }
    window.addEventListener("keydown", aoPressionar);
    return () => window.removeEventListener("keydown", aoPressionar);
  }, [salvando, persistenciaBloqueada]);

  useEffect(() => {
    if (salvando || !salvarEmSeguidaRef.current) return;

    salvarEmSeguidaRef.current = false;

    if (erroSalvamento) return;

    if (!alterado) {
      setMensagemSalvamento("Página salva com sucesso.");
    } else if (!persistenciaBloqueada) {
      formRef.current?.requestSubmit();
    }
  }, [salvando, alterado, erroSalvamento, persistenciaBloqueada]);

  useEffect(() => {
    if (!alterado && !salvando && !inserindoImagem) return;
    function avisarSaida(evento: BeforeUnloadEvent) {
      evento.preventDefault();
      evento.returnValue = "";
    }
    window.addEventListener("beforeunload", avisarSaida);
    return () => window.removeEventListener("beforeunload", avisarSaida);
  }, [alterado, salvando, inserindoImagem]);

  async function salvar({ sozinho = false } = {}) {
    if (
      inserindoImagemRef.current ||
      recuperandoRef.current ||
      erroVisualRef.current ||
      salvandoRef.current ||
      documentoProtegido ||
      conflitoSalvamento
    ) {
      return;
    }

    const verificacao =
      verificarPersistenciaImagens(conteudo, imagensDisponiveis);

    if (verificacao.permitido === false) {
      setErroSalvamento(true);
      setMensagemSalvamento(
        verificacao.motivo === "imagens-pendentes"
          ? "Existem imagens sem arquivo nesta página. " +
            "Suas alterações continuam abertas."
          : "Documento inválido para salvamento."
      );
      return;
    }

    const dados = new FormData();

    dados.set("grimoire_id", grimoireId);
    dados.set("notebook_id", notebookId);
    dados.set("chapter_id", chapterId);
    dados.set("page_id", pageId);
    dados.set("title", titulo);
    dados.set("content", conteudo);
    dados.set("expected_updated_at", versaoRef.current);

    salvandoRef.current = true;
    setSalvando(true);
    setSalvandoSozinho(sozinho);

    // Sozinho, um aviso de erro so sai quando a pagina for salva: apagar e
    // repetir o aviso moveria o texto e incomodaria o leitor de tela.
    if (!sozinho) {
      setMensagemSalvamento("");
      setErroSalvamento(false);
    }

    try {
      for (const [indice, id] of imagensNovas.entries()) {
        setProgressoImagens(
          `Guardando imagem ${indice + 1} de ${imagensNovas.length}...`
        );

        const imagem = registroImagens?.obter(id);

        try {
          if (!imagem) {
            throw new Error("O arquivo de uma imagem não está disponível.");
          }

          await enviarImagem(pageId, imagem);
        } catch (falha) {
          setErroSalvamento(true);
          setFalhasSeguidas((atual) => atual + 1);
          setMensagemSalvamento(
            (falha instanceof Error
              ? falha.message
              : "Não foi possível guardar uma imagem.") +
            " A página não foi salva e suas alterações continuam abertas."
          );
          return;
        }

        confirmarArmazenada(id);
      }

      setProgressoImagens("");

      // Se o envio anterior ficou sem resposta, confirma-lo antes
      // evita tratar o proprio salvamento como conflito.
      const anterior = envioNaoConfirmadoRef.current;

      if (anterior) {
        const confirmacao = await enviarPagina(anterior);

        if (confirmacao.ok === true) {
          dados.set("expected_updated_at", confirmacao.versao);
          versaoRef.current = confirmacao.versao;
          setVersaoAtual(confirmacao.versao);
        }

        envioNaoConfirmadoRef.current = null;
      }

      envioNaoConfirmadoRef.current = dados;
      const resultado = await enviarPagina(dados);
      envioNaoConfirmadoRef.current = null;

      if (resultado.ok === true) {
        // O titulo pode ter mudado enquanto o envio ocorria. Sozinho, o
        // campo fica como esta: a pessoa pode ter parado apos um espaco.
        if (!sozinho) {
          setTitulo((atual) =>
            atual === titulo ? resultado.titulo : atual
          );
        }
        setTituloSalvo(resultado.titulo);
        setConteudoSalvo(conteudo);
        versaoRef.current = resultado.versao;
        salvouRef.current = true;
        setVersaoAtual(resultado.versao);

        setSalvoAs(
          new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
        setFalhasSeguidas(0);
        setRecusado(null);
        setAguardandoRevisao(false);
        setErroSalvamento(false);

        if (!sozinho) {
          setMensagemSalvamento("Página salva com sucesso.");
        } else if (erroSalvamento) {
          setMensagemSalvamento("");
        }

        return;
      }

      setErroSalvamento(true);

      if (resultado.estado === "erro") {
        setFalhasSeguidas((atual) => atual + 1);
      } else {
        setRecusado({ titulo, conteudo });
      }

      switch (resultado.estado) {
        case "imagens-pendentes":
          setMensagemSalvamento(
            "O armazenamento das imagens ainda não foi confirmado. " +
            "Nenhuma alteração foi salva. " +
            "Seu documento continua aberto."
          );
          break;

        case "conflito":
          setConflitoSalvamento(true);
          setMensagemSalvamento(
            "Esta página foi modificada em outra sessão. " +
            "Suas alterações continuam abertas. " +
            "Copie suas anotações antes de recarregar."
          );
          break;

        case "sessao":
          setMensagemSalvamento(
            "Sua sessão expirou. Entre novamente em outra aba " +
            "e tente salvar sem fechar este editor."
          );
          break;

        case "invalido":
          setMensagemSalvamento(
            "Revise o título e o conteúdo. " +
            "Suas alterações foram preservadas no editor."
          );
          break;

        case "protegido":
          setMensagemSalvamento(
            "O documento armazenado está protegido. " +
            "Nenhum conteúdo foi substituído."
          );
          break;

        default:
          setMensagemSalvamento(
            "Não foi possível confirmar o salvamento. " +
            "Suas alterações continuam abertas."
          );
      }
    } catch {
      setErroSalvamento(true);
      setFalhasSeguidas((atual) => atual + 1);
      setMensagemSalvamento(
        "O servidor não confirmou o salvamento. " +
        "Suas anotações continuam abertas. " +
        "Uma nova tentativa será feita automaticamente."
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
      setSalvandoSozinho(false);
      setProgressoImagens("");
    }
  }

  // Sempre a versao deste desenho da tela, com o texto mais recente.
  const salvarSozinhoRef = useRef(() => {});

  useEffect(() => {
    salvarSozinhoRef.current = () => {
      if (alterado && !salvamentoImpedido && titulo.trim()) {
        // Um pedido recusado por ja haver envio nao toma o lugar dele.
        if (salvandoRef.current) return;
        envioAtualRef.current = salvar({ sozinho: true });
      }
    };
  });

  useEffect(() => {
    if (!alterado) {
      alteradoDesdeRef.current = 0;
      return;
    }

    alteradoDesdeRef.current ||= Date.now();
    if (salvando) return;

    const espera = esperaSalvamentoAutomatico({
      alterado,
      impedido: salvamentoImpedido,
      titulo,
      falhas: falhasSeguidas,
      semSalvarMs: Date.now() - alteradoDesdeRef.current,
    });
    if (espera === null) return;

    const relogio = setTimeout(() => {
      // O texto que chegar durante o envio conta a partir de agora.
      alteradoDesdeRef.current = Date.now();
      salvarSozinhoRef.current();
    }, espera);

    return () => clearTimeout(relogio);
  }, [
    alterado,
    salvando,
    salvamentoImpedido,
    titulo,
    conteudo,
    falhasSeguidas,
  ]);

  // No celular, trocar de aplicativo pode fechar a aba sem aviso.
  useEffect(() => {
    function aoEsconder() {
      if (document.visibilityState === "hidden") salvarSozinhoRef.current();
    }
    function aoVoltarInternet() {
      salvarSozinhoRef.current();
    }
    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("online", aoVoltarInternet);
    return () => {
      document.removeEventListener("visibilitychange", aoEsconder);
      window.removeEventListener("online", aoVoltarInternet);
    };
  }, []);

  // O botao Voltar do navegador fecha a tela sem perguntar: salva o que
  // faltou e descarta a copia antiga que o Next guarda desta pagina.
  useEffect(() => {
    return () => {
      void envioAtualRef.current
        .then(() => {
          salvarSozinhoRef.current();
          return envioAtualRef.current;
        })
        .then(() => {
          if (salvouRef.current) router.refresh();
        });
    };
  }, [router]);

  // Os links do portal trocam de tela sem o aviso de saida do navegador.
  useEffect(() => {
    if (!alterado && !salvando) return;
    function aoClicar(evento: MouseEvent) {
      const link =
        evento.target instanceof Element && evento.target.closest("a");

      if (
        !link ||
        evento.button !== 0 ||
        evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey ||
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        link.origin !== window.location.origin ||
        (link.hash && link.pathname === window.location.pathname)
      ) {
        return;
      }

      evento.preventDefault();
      evento.stopPropagation();
      setDestino(link.href);
    }
    window.addEventListener("click", aoClicar, true);
    return () => window.removeEventListener("click", aoClicar, true);
  }, [alterado, salvando]);

  // Fica depois do aviso de saida: sem conseguir salvar, e ele que pergunta.
  useEffect(() => {
    if (!destino || salvando) return;

    if (
      alterado && !salvamentoImpedido && !erroSalvamento && titulo.trim()
    ) {
      salvarSozinhoRef.current();
      return;
    }

    setDestino("");
    window.location.assign(destino);
  }, [destino, salvando, alterado, salvamentoImpedido, erroSalvamento, titulo]);

  function atalhosHistorico(evento: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (recuperandoRef.current || evento.nativeEvent.isComposing) return;

    if (!evento.ctrlKey && !evento.metaKey) return;
    if (evento.altKey) return;

    const tecla = evento.key.toLowerCase();

    if (tecla === "z") {
      evento.preventDefault();

      if (evento.shiftKey) {
        refazer();
      } else {
        desfazer();
      }
    } else if (tecla === "y") {
      evento.preventDefault();
      refazer();
    }
  }

  function alternarTarefa(indice: number) {
    if (recuperandoRef.current) return;

    setConteudo((atual) => {
      const partes = atual.split(/(\r\n|\n)/);
      const posicao = indice * 2;
      const linha = partes[posicao];

      if (!linha || !/^- \[[ xX]\] /.test(linha)) {
        return atual;
      }

      partes[posicao] = linha.replace(
        /^- \[([ xX])\] /,
        (_, estado: string) =>
          estado === " " ? "- [x] " : "- [ ] "
      );

      return partes.join("");
    });
  }

  function aplicarFormato(formato: Formato) {
    const campo = textoRef.current;
    if (!campo || recuperandoRef.current) return;
    const inicio = campo.selectionStart;
    const fim = campo.selectionEnd;
    let proximo = "";
    let selecaoInicio = inicio;
    let selecaoFim = fim;

    if (formato === "negrito" || formato === "italico" || formato === "sublinhado" || formato === "tachado" || formato === "destaque") {
      const marcador = formato === "negrito" ? "**" : formato === "italico" ? "*" : formato === "sublinhado" ? "__" : formato === "tachado" ? "~~" : "==";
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
      const prefixo =
        formato === "titulo" ? "## " :
        formato === "subtitulo" ? "### " :
        formato === "citacao" ? "> " : "- ";

      let novoTrecho: string;

      if (formato === "checklist") {
        novoTrecho = trecho.split("\n")
          .map((linha) =>
            /^- \[[ xX]\] /.test(linha)
              ? linha
              : "- [ ] " + linha.replace(/^- /, "")
          )
          .join("\n");
      } else if (formato === "numerada") {
        novoTrecho = trecho.split("\n")
          .map((linha, indice) => `${indice + 1}. ${linha}`)
          .join("\n");
      } else if (formato === "separador") {
        novoTrecho = trecho ? trecho + "\n---\n" : "---\n";
      } else if (formato === "codigo") {
        novoTrecho = "```\n" + trecho + "\n```";
      } else {
        novoTrecho = trecho.split("\n")
          .map((linha) => prefixo + linha)
          .join("\n");
      }

      proximo = conteudo.slice(0, inicioLinha)
        + novoTrecho
        + conteudo.slice(fimLinha);

      selecaoInicio = inicioLinha;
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

      className="auth-form arcana-editor-form"
      data-alterado={alterado}
      onSubmit={(evento) => {
        evento.preventDefault();

        // Durante um salvamento automatico, o pedido fica para logo depois.
        if (salvandoRef.current) {
          salvarEmSeguidaRef.current = true;
          return;
        }

        envioAtualRef.current = salvar();
      }}
    >
      <input type="hidden" name="grimoire_id" value={grimoireId} />
      <input type="hidden" name="notebook_id" value={notebookId} />
      <input type="hidden" name="chapter_id" value={chapterId} />
      <input type="hidden" name="page_id" value={pageId} />
      <input
        type="hidden"
        name="expected_updated_at"
        value={versaoAtual}
      />

      <label htmlFor="arcana-titulo">Título da página</label>
      <input
        id="arcana-titulo"
        name="title"
        value={titulo}
        onChange={(evento) => {
          if (recuperandoRef.current) return;
          setTitulo(evento.target.value);
        }}
        readOnly={recuperando || documentoProtegido}
        minLength={1}
        maxLength={160}
        required
      />

      <div className="arcana-editor-topline">
        <label htmlFor="arcana-conteudo">Conteúdo</label>
        {/* Muda a cada pausa: o leitor de tela so ouve os avisos abaixo. */}
        <span className="arcana-editor-status" role="status" aria-live="off">
          {salvando
            ? progressoImagens || "Salvando..."
            : imagensPendentes
              ? "Imagens sem arquivo nesta página"
              : persistenciaBloqueada
                ? "Salvamento bloqueado"
                : alterado
                  ? "Alterações não salvas"
                  : salvoAs
                    ? `Salvo às ${salvoAs}`
                    : "Todas as alterações estão salvas"}
        </span>
      </div>

      <div className="arcana-editor-modos">
        {!modoTextualPermitido && !documentoProtegido && (
          <span className="arcana-formato-v2">
            Documento Arcano V2
          </span>
        )}
        <button
          type="button"
          onClick={alternarModo}
          hidden={documentoProtegido || !modoTextualPermitido}
          disabled={inserindoImagem || salvando || recuperando || Boolean(erroVisual) || documentoProtegido}
        >
          {modoVisual
            ? "Alternar para modo textual"
            : "Abrir editor visual"}
        </button>

        <span>
          {modoVisual
            ? "Modo visual ativo"
            : "Modo textual de compatibilidade"}
        </span>
      </div>

      {mensagemSalvamento && (
        <div
          role={erroSalvamento ? "alert" : "status"}
          className={
            erroSalvamento
              ? "arcana-editor-alerta"
              : "auth-success"
          }
        >
          {mensagemSalvamento}
        </div>
      )}

      {inserindoImagem && (
        <div
          className="arcana-editor-alerta"
          role="status"
          aria-live="polite"
        >
          Validando imagem local. Aguarde antes de salvar,
          recuperar ou exportar o documento.
        </div>
      )}

      {imagensPendentes && (
        <div
          className="arcana-editor-alerta"
          id="arcana-imagens-pendentes"
          role="status"
          aria-live="polite"
        >
          <strong>Há imagens sem arquivo nesta página.</strong>
          <p>
            Isso acontece, por exemplo, quando uma imagem é
            copiada de outra página. Remova a imagem indicada
            como indisponível e insira o arquivo novamente
            para liberar o salvamento.
          </p>
          <p>
            Você pode continuar editando. A exportação preserva
            o texto e as referências das imagens, mas não inclui
            os arquivos originais.
          </p>
        </div>
      )}

      {erroVisual && (
        <div className="arcana-editor-alerta" role="alert">
          <strong>Salvamento temporariamente bloqueado.</strong>
          <p>{erroVisual}</p>
          <p>
            Desfaça a última alteração ou ajuste a formatação.
            Seu documento continua aberto no editor.
          </p>
        </div>
      )}

      {documentoProtegido ? (
        <div className="arcana-editor-alerta" role="alert">
          <strong>Documento protegido.</strong>
          <p>
            Este documento possui um formato inválido ou
            uma versão ainda não suportada.
          </p>
          <p>
            O conteúdo original foi preservado.
            A edição e o salvamento estão bloqueados.
          </p>
        </div>
      ) : modoVisual ? (
        <>
          <input
            type="hidden"
            name="content"
            value={conteudo}
          />

          <fieldset
            disabled={recuperando}
            style={{
              border: 0,
              padding: 0,
              margin: 0,
              minWidth: 0
            }}
          >
            <ArcanaEditor
              key={revisaoEditor}
              conteudoInicial={conteudoVisualInicial}
              aoAlterar={atualizarDocumentoVisual}
              bloqueado={recuperando}
              insercaoBloqueada={salvando || recuperando}
              iniciarInsercaoImagem={iniciarInsercaoImagem}
            />
          </fieldset>
        </>
      ) : (
        <>
      <div className="arcana-editor-toolbar" role="group" aria-label="Formatação da página">
        <button
          type="button"
          onClick={desfazer}
          disabled={recuperando || historico.passado.length === 0}
          title="Ctrl + Z"
        >
          Desfazer
        </button>
        <button
          type="button"
          onClick={refazer}
          disabled={recuperando || historico.futuro.length === 0}
          title="Ctrl + Y"
        >
          Refazer
        </button>
        <button type="button" onClick={() => aplicarFormato("titulo")} disabled={recuperando}>
          Título
        </button>
        <button type="button" onClick={() => aplicarFormato("negrito")} disabled={recuperando}>
          Negrito
        </button>
        <button type="button" onClick={() => aplicarFormato("italico")} disabled={recuperando}>
          Itálico
        </button>
        <button type="button" onClick={() => aplicarFormato("sublinhado")} disabled={recuperando}>
          Sublinhado
        </button>
        <button type="button" onClick={() => aplicarFormato("tachado")} disabled={recuperando}>
          Tachado
        </button>
        <button type="button" onClick={() => aplicarFormato("destaque")} disabled={recuperando}>
          Marca-texto
        </button>
        <button type="button" onClick={() => aplicarFormato("subtitulo")} disabled={recuperando}>
          Subtítulo
        </button>
        <button type="button" onClick={() => aplicarFormato("numerada")} disabled={recuperando}>
          Lista numerada
        </button>
        <button type="button" onClick={() => aplicarFormato("citacao")} disabled={recuperando}>
          Citação
        </button>
        <button type="button" onClick={() => aplicarFormato("separador")} disabled={recuperando}>
          Separador
        </button>
        <button type="button" onClick={() => aplicarFormato("codigo")} disabled={recuperando}>
          Código
        </button>
        <button
          type="button"
          onClick={() => {
            aplicarFormato("checklist");
            setMostrarPrevia(true);
          }}
          disabled={recuperando}
        >
          Checklist
        </button>
        <button type="button" onClick={() => aplicarFormato("lista")} disabled={recuperando}>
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
        onChange={(evento) => {
          if (recuperandoRef.current) return;
          setConteudo(evento.target.value);
        }}
        onKeyDown={atalhosHistorico}
        readOnly={recuperando}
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
          <Previa
            conteudo={conteudo.slice(0, 20000)}
            aoAlternarTarefa={alternarTarefa}
            bloqueado={recuperando}
          />
        </section>
      )}

      <div className="arcana-editor-contadores" aria-label="Estatisticas do texto">
        <span>{conteudo.trim() ? conteudo.trim().split(/\s+/).length : 0} palavras</span>
        <span>{conteudo.length.toLocaleString("pt-BR")} caracteres</span>
      </div>

        </>
      )}

      {copiaCompleta && (
        <div
          role={copiaCompleta.estado === "falhou" ? "alert" : "status"}
          className={
            copiaCompleta.estado === "falhou"
              ? "arcana-editor-alerta"
              : "auth-success"
          }
        >
          {copiaCompleta.texto}
        </div>
      )}

      <div className="arcana-editor-footer">

        <input
          ref={arquivoBackupRef}
          type="file"
          accept=".json,.arcana,application/json,application/octet-stream"
          hidden
          onChange={(evento) => {
            const arquivo = evento.target.files?.[0];
            evento.target.value = "";

            if (arquivo) {
              void recuperarCopiaSeguranca(arquivo);
            }
          }}
        />

        <button
          type="button"
          className="arcana-editor-backup"
          disabled={
            inserindoImagem ||
            salvando ||
            recuperando ||
            copiaCompleta?.estado === "criando" ||
            documentoProtegido ||
            Boolean(erroVisual) ||
            conflitoSalvamento
          }
          onClick={() => {
            if (
              inserindoImagemRef.current ||
              salvandoRef.current ||
              recuperandoRef.current
            ) return;

            if (alterado) {
              const confirmado = window.confirm(
                "Existem alterações não salvas. " +
                "Exporte uma cópia antes de recuperar outro documento. " +
                "Deseja continuar?"
              );

              if (!confirmado) return;
            }

            arquivoBackupRef.current?.click();
          }}
        >
          {recuperando
            ? "Recuperando..."
            : "Recuperar cópia de segurança"}
        </button>
        <button
          type="button"
          className="arcana-editor-backup"
          onClick={exportarCopiaSeguranca}
          disabled={inserindoImagem || salvando || recuperando || Boolean(erroVisual)}
          title="Exportar uma cópia do documento atual"
        >
          {listarImagensConteudo(conteudo).length > 0
            ? "Exportar texto e referências"
            : "Exportar cópia de segurança"}
        </button>
        {listarImagensConteudo(conteudo).length > 0 && (
          <button
            type="button"
            className="arcana-editor-backup"
            onClick={() => void exportarCopiaCompleta()}
            disabled={
              copiaCompleta?.estado === "criando" ||
              inserindoImagem ||
              salvando ||
              recuperando ||
              Boolean(erroVisual)
            }
          >
            Baixar cópia com imagens
          </button>
        )}
        <span>
          A página é salva sozinha. Use Ctrl + S (ou ⌘ + S) para salvar já.
        </span>
        <button
          type="submit"
          aria-describedby={
            imagensPendentes
              ? "arcana-imagens-pendentes"
              : undefined
          }
          disabled={
            inserindoImagem ||
            (salvando && !salvandoSozinho) ||
            recuperando ||
            Boolean(erroVisual) ||
            documentoProtegido ||
            conflitoSalvamento ||
            persistenciaBloqueada
          }
        >
          {salvando && !salvandoSozinho
            ? "Salvando..."
            : imagensPendentes
              ? "Imagens sem arquivo"
              : persistenciaBloqueada
                ? "Salvamento bloqueado"
                : "Salvar página"}
        </button>
      </div>
    </form>
  );
}
