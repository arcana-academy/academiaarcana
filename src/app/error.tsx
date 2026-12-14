'use client'

import { useEffect } from 'react'
import { Honeybadger } from '@honeybadger-io/react'
import Image from 'next/image'
import Link from 'next/link'

type ErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Displays the fallback for an uncaught route-segment error.
 *
 * Reports the captured error to Honeybadger whenever it changes. The retry
 * button asks Next.js to attempt to render the segment again.
 */
export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    Honeybadger.notify(error)
  }, [error])

  return (
    <main className="aa-dark-page aa-status-screen">
      <div className="aa-status-card" role="alert" aria-labelledby="route-error-title">
        <Image
          className="aa-status-seal"
          src="/assets/brand/aa-institutional-seal.svg"
          alt=""
          width={72}
          height={72}
        />
        <p className="aa-status-eyebrow">Academia Arcana</p>
        <h1 id="route-error-title">Não foi possível carregar a página</h1>
        <p className="aa-status-description">Ocorreu um erro inesperado. Tente novamente para continuar.</p>
        <div className="aa-status-actions">
          <button className="aa-button aa-button-primary" type="button" onClick={() => reset()}>
            Tentar novamente
          </button>
          <Link className="aa-button aa-button-secondary" href="/">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  )
}
