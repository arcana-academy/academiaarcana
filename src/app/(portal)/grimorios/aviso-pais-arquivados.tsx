type Props = {
  grimorioId: string;
  grimorioArquivado: boolean;
  cadernoId?: string;
  cadernoArquivado?: boolean;
};

/** Avisa que o grimório ou o caderno que contém o item aberto está arquivado. */
export default function AvisoPaisArquivados({
  grimorioId,
  grimorioArquivado,
  cadernoId,
  cadernoArquivado,
}: Props) {
  const grimorio = `/grimorios/${grimorioId}`;

  return (
    <>
      {grimorioArquivado && (
        <p className="arcana-aviso-arquivada">
          Este conteúdo fica em um grimório arquivado.{" "}
          <a href={grimorio}>Abrir o grimório para restaurar</a>
        </p>
      )}
      {cadernoArquivado && (
        <p className="arcana-aviso-arquivada">
          Este conteúdo fica em um caderno arquivado.{" "}
          <a href={`${grimorio}/cadernos/${cadernoId}`}>
            Abrir o caderno para restaurar
          </a>
        </p>
      )}
    </>
  );
}
