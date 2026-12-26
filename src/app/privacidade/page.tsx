import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Privacidade | Academia Arcana",
};

/** Cada afirmação desta página descreve o que o site faz: mudou lá, muda aqui. */
export default async function PrivacidadePage() {
  // O contato vem do servidor a cada visita: o código do site é público.
  await connection();
  const contato = process.env.CONTATO_PRIVACIDADE?.trim();

  return (
    <main className="auth-page">
      <article className="auth-card texto-longo">
        <h1>Privacidade</h1>
        <p className="texto-longo-resumo">
          A Academia Arcana guarda só o necessário para a sua conta e os seus
          estudos funcionarem. Não há anúncios, e os seus estudos não são
          enviados a serviços de publicidade nem de inteligência artificial.
        </p>

        <h2>Quem pode criar conta</h2>
        <p>
          Nesta fase, o cadastro é para maiores de 18 anos. O uso por escolas,
          com proteção para menores, está em preparação.
        </p>

        <h2>O que fica guardado</h2>
        <ul>
          <li>
            <strong>Sua conta:</strong> o e-mail, o nome que você escolhe no
            perfil e a senha, guardada de forma embaralhada, que não permite
            lê-la.
          </li>
          <li>
            <strong>Seus estudos:</strong> grimórios, cadernos, capítulos,
            páginas e imagens, além de até 30 versões anteriores de cada
            página, para você poder voltar atrás.
          </li>
          <li>
            <strong>Seus acessos:</strong> data, endereço de internet (IP) e
            tipo de navegador de cada entrada, usados para manter a sessão e
            proteger a conta.
          </li>
        </ul>
        <p>
          As imagens são guardadas como você as envia. Uma foto de celular pode
          trazer escondido o lugar em que foi tirada: se isso incomodar, remova
          a localização antes de enviar.
        </p>

        <h2>Cookies</h2>
        <p>
          O site usa apenas os cookies que mantêm você na sua conta. Não há
          cookies de publicidade nem de acompanhamento.
        </p>

        <h2>Quem pode ver</h2>
        <p>
          Dentro do site, cada pessoa só vê o que é dela. Quem administra a
          Academia tem acesso técnico ao banco de dados, para manter o site e
          atender aos seus pedidos. Por isso, evite guardar senhas, documentos
          ou dados de saúde nas páginas.
        </p>

        <h2>Onde fica</h2>
        <p>Três empresas fazem o site funcionar:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> guarda a conta, os textos e as imagens,
            em servidores nos Estados Unidos.
          </li>
          <li>
            <strong>Campos Cloud:</strong> mantém o site no ar.
          </li>
          <li>
            <strong>Cloudflare:</strong> entrega as páginas e protege contra
            ataques.
          </li>
        </ul>

        <h2>Por quanto tempo</h2>
        <p>
          Enquanto a sua conta existir. Arquivar tira da lista, mas não apaga.
          Ainda não há um botão para excluir a conta: a exclusão é feita a
          pedido, e apagamos também os textos e as imagens.
        </p>

        <h2>O que você pode fazer</h2>
        <p>
          Você pode mudar o seu nome no perfil e baixar uma cópia de cada
          caderno quando quiser. A Lei Geral de Proteção de Dados (LGPD) também
          dá a você o direito de saber o que está guardado, corrigir, receber
          uma cópia e pedir a exclusão. Se a resposta não resolver,
          você pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).
        </p>

        <h2>Como pedir</h2>
        <p>
          A responsável pelos seus dados é a administração da Academia Arcana.
        </p>
        {contato ? (
          <p>
            Escreva para <a href={`mailto:${contato}`}>{contato}</a>, usando o
            e-mail da sua conta.
          </p>
        ) : (
          <p>O canal de contato ainda está sendo definido.</p>
        )}

        <p>
          <small>Atualizado em dezembro de 2026.</small>
        </p>
        <Link href="/">Voltar ao início</Link>
      </article>
    </main>
  );
}
