import Image from "next/image";
import Link from "next/link";

/**
 * Página 404 da Academia Arcana, no tema Dark Fantasy.
 *
 * Mostra o selo institucional, explica que o caminho não existe e oferece
 * dois caminhos de volta: a página inicial e o Santuário.
 */
export default function NotFound() {
  return (
    <main className="aa-dark-page aa-status-screen" aria-labelledby="not-found-title">
      <div className="aa-status-card">
        <Image
          className="aa-status-seal"
          src="/assets/brand/aa-institutional-seal.svg"
          alt=""
          width={72}
          height={72}
          priority
        />
        <p className="aa-status-eyebrow">Academia Arcana</p>
        <h1 id="not-found-title">Página não encontrada</h1>
        <p className="aa-status-description">
          O caminho solicitado não existe ou já não está disponível.
        </p>
        <div className="aa-status-actions">
          <Link className="aa-button aa-button-primary" href="/">
            Voltar ao início
          </Link>
          <Link className="aa-button aa-button-secondary" href="/santuario">
            Abrir Santuário
          </Link>
        </div>
      </div>
    </main>
  );
}
