import Link from "next/link";

export default function HomePage() {
  return (
    <main className="home">
      <h1>Academia Arcana</h1>

      <nav className="home-actions" aria-label="Acesso">
        <Link href="/login" className="auth-button">
          Entrar na Academia
        </Link>

        <Link href="/cadastro" className="auth-button">
          Criar conta
        </Link>
      </nav>
    </main>
  );
}