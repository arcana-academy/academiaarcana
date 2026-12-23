import Link from "next/link";
import type { TrechoBusca } from "./busca-conteudo";

type Props = {
  itens: {
    id: string;
    titulo: string;
    local: string;
    href: string;
    trecho: TrechoBusca | null;
  }[];
  limitada: boolean;
  erro: boolean;
};

export default function ResultadosBusca({ itens, limitada, erro }: Props) {
  return (
    <div className="arcana-search-results" role="status">
      <h3>Resultados da busca</h3>
      {erro ? (
        <p className="auth-error">Não foi possível buscar as páginas.</p>
      ) : itens.length ? (
        <>
          <p>
            {itens.length} resultado(s) exibido(s).
            {limitada && " Pode haver outros; refine a busca para localizá-los."}
          </p>
          <ul className="arcana-search-result-list">
            {itens.map((item) => (
              <li key={item.id}>
                <Link href={item.href}>{item.titulo}</Link>
                <span>{item.local}</span>
                {item.trecho && (
                  <p className="arcana-search-excerpt">
                    {item.trecho.antes}
                    <mark>{item.trecho.termo}</mark>
                    {item.trecho.depois}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Nenhuma página encontrada com este título ou conteúdo.</p>
      )}
    </div>
  );
}
