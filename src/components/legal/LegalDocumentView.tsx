import Image from "next/image";
import Link from "next/link";

import type { LegalDocument, LegalSection } from "@/lib/legal/legal-documents";

import styles from "./LegalDocumentView.module.css";

const DATE_FORMAT = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const PENDENCIES_ID = "pendencias";
const PENDENCIES_TITLE = "Pontos pendentes de definição";

/**
 * Formata uma data ISO (AAAA-MM-DD) por extenso em português, sem depender do
 * fuso horário local.
 *
 * @param isoDate - data no formato AAAA-MM-DD
 * @returns a data por extenso, por exemplo "04 de dezembro de 2026"
 */
function formatDraftDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

/** Aviso que impede ler o texto como vigente; vem antes de qualquer conteúdo. */
function CandidateNotice({ draftedOn }: { draftedOn: string }) {
  return (
    <aside
      className={styles.candidateNotice}
      role="note"
      aria-label="Situação deste documento"
    >
      <p className={styles.noticeTitle}>Versão candidata, ainda sem vigência</p>
      <p>
        Este texto aguarda revisão jurídica e aprovação da Fundadora. Ele
        descreve o funcionamento atual da plataforma, mas ainda não constitui
        um documento legal em vigor.
      </p>
      <p className={styles.noticeMeta}>
        Redigido em <time dateTime={draftedOn}>{formatDraftDate(draftedOn)}</time>
      </p>
    </aside>
  );
}

/** Sumário com âncoras para cada seção e para as pendências. */
function TableOfContents({ sections }: { sections: readonly LegalSection[] }) {
  const entries = [
    ...sections.map(({ id, title }) => ({ id, title })),
    { id: PENDENCIES_ID, title: PENDENCIES_TITLE },
  ];

  return (
    <nav className={styles.toc} aria-label="Sumário">
      <h2 className={styles.tocTitle}>Sumário</h2>
      <ol>
        {entries.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`}>{title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Lista simples de itens de texto. */
function TextList({ items }: { items: readonly string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Uma seção do documento, rotulada pelo próprio título. */
function SectionView({
  id,
  title,
  paragraphs,
  items,
  className = styles.section,
}: LegalSection & { className?: string }) {
  return (
    <section id={id} className={className} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{title}</h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {items ? <TextList items={items} /> : null}
    </section>
  );
}

/** Barra superior com o retorno à página inicial e o link para o outro documento legal. */
function LegalTopBar({ crossLink }: { crossLink: { href: string; label: string } }) {
  return (
    <nav className={styles.topbar} aria-label="Navegação da página legal">
      <Link className={styles.brand} href="/">
        <Image
          className={styles.brandSeal}
          src="/assets/brand/aa-institutional-seal.svg"
          alt=""
          width={36}
          height={36}
        />
        Academia Arcana
      </Link>
      <Link className={styles.crossLink} href={crossLink.href}>
        {crossLink.label}
      </Link>
    </nav>
  );
}

/** Cabeçalho com o título (h1) e o resumo do documento. */
function LegalHeader({
  headingId,
  title,
  summary,
}: {
  headingId: string;
  title: string;
  summary: string;
}) {
  return (
    <header className={styles.header}>
      <p className={styles.eyebrow}>Documento legal</p>
      <h1 id={headingId}>{title}</h1>
      <p className={styles.summary}>{summary}</p>
    </header>
  );
}

/** Seções do documento seguidas da lista de pendências jurídicas. */
function LegalBody({ document }: { document: LegalDocument }) {
  return (
    <div className={styles.body}>
      {document.sections.map((section) => (
        <SectionView key={section.id} {...section} />
      ))}
      <SectionView
        id={PENDENCIES_ID}
        title={PENDENCIES_TITLE}
        className={`${styles.section} ${styles.pendencies}`}
        paragraphs={[
          "Os itens abaixo serão definidos na revisão jurídica e publicados aqui antes de qualquer vigência.",
        ]}
        items={document.pendencies}
      />
    </div>
  );
}

/**
 * Renderiza uma página legal candidata (AA-015).
 *
 * O aviso de versão candidata vem logo após o título e é anunciado como nota,
 * para que ninguém leia o texto como vigente.
 */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  const headingId = `${document.route.slice(1)}-title`;
  const otherDocument =
    document.route === "/privacidade"
      ? { href: "/termos", label: "Termos de Uso" }
      : { href: "/privacidade", label: "Política de Privacidade" };

  return (
    <main className={`aa-dark-page ${styles.page}`} aria-labelledby={headingId}>
      <div className={styles.shell}>
        <LegalTopBar crossLink={otherDocument} />
        <LegalHeader
          headingId={headingId}
          title={document.title}
          summary={document.summary}
        />
        <CandidateNotice draftedOn={document.draftedOn} />
        <TableOfContents sections={document.sections} />
        <LegalBody document={document} />
      </div>
    </main>
  );
}
