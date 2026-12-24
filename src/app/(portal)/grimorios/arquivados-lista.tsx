import Link from "next/link";
import PaginaAcaoForm from "./pagina-acao-form";

export const LIMITE_ARQUIVADOS = 100;

type Props = {
  tipo: "caderno" | "grimório";
  itens: { id: string; title: string }[] | null;
  total: number | null;
  estado?: string | string[];
  vazio: string;
  endereco: (id: string) => string;
  campos: (id: string) => Record<string, string>;
  restaurar: (formData: FormData) => Promise<void>;
};

/** Cadernos ou grimórios arquivados, com o botão para restaurar cada um. */
export default function ArquivadosLista({
  tipo,
  itens,
  total,
  estado,
  vazio,
  endereco,
  campos,
  restaurar,
}: Props) {
  const nome = tipo === "caderno" ? "Caderno" : "Grimório";

  return (
    <section className="arcana-collection">
      <p>
        {nome}s arquivados e tudo o que está dentro deles não aparecem nas
        listas nem na busca. Os textos e as imagens continuam guardados.
      </p>

      {estado === "restaurado" && (
        <p role="status" className="auth-success">
          {nome} restaurado com tudo o que está dentro dele.
        </p>
      )}

      {estado === "erro" && (
        <p role="alert" className="auth-error">
          Não foi possível restaurar o {tipo}.
        </p>
      )}

      {!itens ? (
        <p role="alert" className="auth-error">
          Não foi possível carregar os {tipo}s arquivados.
        </p>
      ) : itens.length ? (
        <>
          {total !== null && total > LIMITE_ARQUIVADOS && (
            <p className="arcana-page-count">
              Mostrando os {LIMITE_ARQUIVADOS} arquivados mais recentes, de{" "}
              {total}.
            </p>
          )}
          <div className="grimorios-grid">
            {itens.map((item) => (
              <article
                key={item.id}
                className="portal-panel grimorio-card arcana-item-card"
              >
                <span className="arcana-card-kind">{nome} arquivado</span>
                <h2>{item.title}</h2>

                <Link
                  href={endereco(item.id)}
                  className="auth-button"
                  aria-label={`Abrir ${tipo}: ${item.title}`}
                >
                  Abrir {tipo}
                </Link>

                <PaginaAcaoForm
                  action={restaurar}
                  campos={campos(item.id)}
                  acao="Restaurar"
                  enviando="Restaurando..."
                  titulo={item.title}
                  tipo={tipo}
                />
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="portal-panel">
          <p>{vazio}</p>
        </div>
      )}
    </section>
  );
}
