import Link from "next/link";
import BotaoEnvio from "./botao-envio";

export type GrupoDestino = {
  id: string;
  rotulo: string;
  opcoes: { id: string; rotulo: string }[];
};

type Props = {
  action: (formData: FormData) => Promise<void>;
  campos: Record<string, string>;
  rotulo: string;
  botao: string;
  semDestino: string;
  grupos: GrupoDestino[] | null;
  estado?: string | string[];
  voltar: string;
};

export default function MoverForm({
  action,
  campos,
  rotulo,
  botao,
  semDestino,
  grupos,
  estado,
  voltar,
}: Props) {
  return (
    <>
      {estado === "invalido" && (
        <p role="alert" className="auth-error">
          Escolha um destino diferente do atual.
        </p>
      )}

      {estado === "erro" && (
        <p role="alert" className="auth-error">
          Não foi possível mover. Nada foi alterado.
        </p>
      )}

      {!grupos ? (
        <p role="alert" className="auth-error">
          Não foi possível carregar os destinos.
        </p>
      ) : grupos.length ? (
        <form action={action} className="auth-form">
          {Object.entries(campos).map(([nome, valor]) => (
            <input key={nome} type="hidden" name={nome} value={valor} />
          ))}

          <div className="arcana-filter-field">
            <label htmlFor="mover-destino">{rotulo}</label>
            <select id="mover-destino" name="destino" defaultValue="" required>
              <option value="" disabled>Escolha o destino</option>
              {grupos.map((grupo) => (
                <optgroup key={grupo.id} label={grupo.rotulo}>
                  {grupo.opcoes.map((opcao) => (
                    <option key={opcao.id} value={opcao.id}>
                      {opcao.rotulo}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <BotaoEnvio enviando="Movendo...">{botao}</BotaoEnvio>
        </form>
      ) : (
        <p>{semDestino}</p>
      )}

      <p>
        <Link href={voltar} className="arcana-link-secundario">Cancelar</Link>
      </p>
    </>
  );
}
