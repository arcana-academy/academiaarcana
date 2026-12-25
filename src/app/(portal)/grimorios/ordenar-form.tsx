"use client";

import { useEffect, useRef, useState } from "react";
import { moverItem } from "../../../lib/ordem-paginas";
import BotaoEnvio from "./botao-envio";
import type { ItemDaSequencia } from "./sequencia-paginas";

type Props = {
  action: (formData: FormData) => Promise<void>;
  campos: Record<string, string>;
  itens: ItemDaSequencia[];
};

export default function OrdenarForm({ action, campos, itens }: Props) {
  const [ordem, setOrdem] = useState(itens);
  const [aviso, setAviso] = useState("");
  const focar = useRef<HTMLButtonElement | null>(null);

  // Mover a linha na tela tira o foco do botão usado; aqui ele volta.
  useEffect(() => {
    focar.current?.focus();
    focar.current = null;
  }, [ordem]);

  function mover(de: number, para: number, botao: HTMLButtonElement) {
    if (para < 0 || para >= ordem.length || para === de) return;

    focar.current = botao;
    setOrdem(moverItem(ordem, de, para));
    setAviso(
      `"${ordem[de].title}" agora está na posição ${para + 1} de ${ordem.length}. Salve para guardar a ordem.`
    );
  }

  return (
    <form
      action={action}
      className="auth-form arcana-ordem-form"
      data-alterado={aviso !== ""}
    >
      {Object.entries(campos).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}

      <ol className="arcana-ordem-lista">
        {ordem.map((item, indice) => {
          const ultima = ordem.length - 1;
          const acoes = [
            { rotulo: "Subir", para: indice - 1, parado: indice === 0 },
            { rotulo: "Descer", para: indice + 1, parado: indice === ultima },
            { rotulo: "Início", para: 0, parado: indice === 0 },
            { rotulo: "Fim", para: ultima, parado: indice === ultima },
          ];

          return (
            <li key={item.id}>
              <input type="hidden" name="item" value={item.id} />
              <span className="arcana-ordem-titulo">
                {indice + 1}. {item.title}
              </span>
              <span className="arcana-ordem-acoes">
                {acoes.map(({ rotulo, para, parado }) => (
                  <button
                    key={rotulo}
                    type="button"
                    aria-disabled={parado}
                    aria-label={`${rotulo}: ${item.title}`}
                    onClick={(evento) =>
                      mover(indice, para, evento.currentTarget)
                    }
                  >
                    {rotulo}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ol>

      <p role="status">{aviso}</p>

      <BotaoEnvio enviando="Salvando...">Salvar ordem</BotaoEnvio>
    </form>
  );
}
