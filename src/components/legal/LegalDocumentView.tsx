import Link from "next/link";

import type { LegalDocument } from "@/lib/legal/legal-documents";

import styles from "./LegalDocumentView.module.css";

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatDraftDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

/**
 * Renderiza uma página legal candidata (AA-015).
 *
 * O aviso de versão candidata vem antes de qualquer conteúdo e é anunciado
 * como nota, para que ninguém leia o texto como vigente.
 */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  const headingId = `${document.route.slice(1)}-title`;
  const otherDocument =
    document.route === "/privacidade"
      ? { href: "/termos", label: "Termos de Uso" }
      : { href: "/privacidade", label: "Política de Privacidade" };

  return (
    <main className={styles.page} aria-labelledby={headingId}>
      <div className={styles.shell}>
        <nav className={styles.topbar} aria-label="Navegação da página legal">
          <Link className={styles.brand} href="/">
            Academia Arcana
          </Link>
          <Link className={styles.crossLink} href={otherDocument.href}>
            {otherDocument.label}
          </Link>
        </nav>

        <header className={styles.header}>
          <p className={styles.eyebrow}>Documento legal</p>
          <h1 id={headingId}>{document.title}</h1>
          <p className={styles.summary}>{document.summary}</p>
        </header>

        <aside
          className={styles.candidateNotice}
          role="note"
          aria-label="Situação deste documento"
        >
          <p className={styles.noticeTitle}>
            Versão candidata, ainda sem vigência
          </p>
          <p>
            Este texto aguarda revisão jurídica e aprovação da Fundadora. Ele
            descreve o funcionamento atual da plataforma, mas ainda não
            constitui um documento legal em vigor.
          </p>
          <p className={styles.noticeMeta}>
            Redigido em{" "}
            <time dateTime={document.draftedOn}>
              {formatDraftDate(document.draftedOn)}
            </time>
          </p>
        </aside>

        <nav className={styles.toc} aria-label="Sumário">
          <h2 className={styles.tocTitle}>Sumário</h2>
          <ol>
            {document.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
            <li>
              <a href="#pendencias">Pontos pendentes de definição</a>
            </li>
          </ol>
        </nav>

        <div className={styles.body}>
          {document.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={styles.section}
              aria-labelledby={`${section.id}-heading`}
            >
              <h2 id={`${section.id}-heading`}>{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.items ? (
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <section
            id="pendencias"
            className={`${styles.section} ${styles.pendencies}`}
            aria-labelledby="pendencias-heading"
          >
            <h2 id="pendencias-heading">Pontos pendentes de definição</h2>
            <p>
              Os itens abaixo serão definidos na revisão jurídica e publicados
              aqui antes de qualquer vigência.
            </p>
            <ul>
              {document.pendencies.map((pendency) => (
                <li key={pendency}>{pendency}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
