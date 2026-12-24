import BotaoEnvio from "./botao-envio";

type Props = {
  action: (formData: FormData) => Promise<void>;
  campos: Record<string, string>;
  acao: string;
  enviando: string;
  titulo: string;
  tipo?: "página" | "capítulo";
};

/** Botão de uma ação sobre uma página ou um capítulo da lista. */
export default function PaginaAcaoForm({
  action,
  campos,
  acao,
  enviando,
  titulo,
  tipo = "página",
}: Props) {
  return (
    <form action={action} className="arcana-acao-pagina">
      {Object.entries(campos).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <BotaoEnvio enviando={enviando} rotulo={`${acao} ${tipo}: ${titulo}`}>
        {acao}
      </BotaoEnvio>
    </form>
  );
}
