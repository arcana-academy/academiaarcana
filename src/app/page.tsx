import Link from "next/link";

export default function HomePage() {
  return (
    <main className="home">
      <div className="home-portal">
        <svg
          className="home-arco"
          viewBox="0 0 100 150"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="luz-do-portal" cx="50%" cy="100%" r="95%">
              <stop offset="0" stopColor="#d4af67" stopOpacity=".34" />
              <stop offset=".45" stopColor="#685373" stopOpacity=".34" />
              <stop offset="1" stopColor="#281d35" />
            </radialGradient>
          </defs>
          <path d="M1 149V62C1 34 27 14 50 1c23 13 49 33 49 61v87z" />
          <path
            fill="url(#luz-do-portal)"
            d="M5 149V63C5 38 28 20 50 7c22 13 45 31 45 56v86z"
          />
        </svg>

        <h1>Academia Arcana</h1>
        <p className="home-conceito">O Portal do Conhecimento</p>
        <p>
          Guarde o que você estuda em grimórios, cadernos e capítulos, e
          continue de onde parou.
        </p>

        <nav className="home-actions" aria-label="Acesso">
          <Link href="/login" className="auth-button">
            Entrar na Academia
          </Link>

          <Link href="/cadastro" className="auth-button arcana-botao-discreto">
            Criar conta
          </Link>
        </nav>
      </div>

      <p className="home-assinatura">
        Seu caminho, seu ritmo, suas descobertas.
      </p>
      <Link href="/privacidade" className="home-privacidade">
        Privacidade
      </Link>
    </main>
  );
}