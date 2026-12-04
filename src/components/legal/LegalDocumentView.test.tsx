import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import PrivacyPage, { metadata as privacyMetadata } from "@/app/privacidade/page";
import TermsPage, { metadata as termsMetadata } from "@/app/termos/page";
import {
  LEGAL_DOCUMENTS,
  LEGAL_DOCUMENT_STATUS,
  PRIVACY_DOCUMENT,
  TERMS_DOCUMENT,
} from "@/lib/legal/legal-documents";
import { listIndexableRoutes } from "@/lib/seo/site-metadata";

const pages = [
  { document: PRIVACY_DOCUMENT, Page: PrivacyPage, metadata: privacyMetadata },
  { document: TERMS_DOCUMENT, Page: TermsPage, metadata: termsMetadata },
] as const;

describe("AA-015 — páginas legais candidatas", () => {
  it.each(pages)("$document.route anuncia a versão candidata antes do conteúdo", ({ document, Page }) => {
    render(<Page />);

    const heading = screen.getByRole("heading", { level: 1, name: document.title });
    const notice = screen.getByRole("note", { name: "Situação deste documento" });

    expect(notice).toHaveTextContent("Versão candidata, ainda sem vigência");
    expect(notice).toHaveTextContent("revisão jurídica");
    // O aviso vem logo depois do título, antes do sumário e das seções.
    expect(
      heading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      notice.compareDocumentPosition(screen.getByRole("navigation", { name: "Sumário" })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it.each(pages)("$document.route tem sumário com âncoras válidas para cada seção", ({ document, Page }) => {
    const { container } = render(<Page />);
    const toc = screen.getByRole("navigation", { name: "Sumário" });
    const links = within(toc).getAllByRole("link");

    expect(links).toHaveLength(document.sections.length + 1);
    for (const link of links) {
      const target = (link.getAttribute("href") ?? "").slice(1);
      const section = container.querySelector(`section#${target}`);
      expect(section).not.toBeNull();
      expect(within(section as HTMLElement).getByRole("heading", { level: 2 })).toBeVisible();
    }
  });

  it.each(pages)("$document.route lista as pendências jurídicas em vez de preenchê-las", ({ document, Page }) => {
    render(<Page />);
    const pendencies = screen.getByRole("region", { name: "Pontos pendentes de definição" });

    expect(within(pendencies).getAllByRole("listitem")).toHaveLength(document.pendencies.length);
    expect(document.pendencies.length).toBeGreaterThan(0);
  });

  it.each(pages)("$document.route fica fora do índice enquanto for candidata", ({ document, metadata }) => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.alternates?.canonical).toBe(document.route);
    expect(listIndexableRoutes()).not.toContain(document.route);
  });

  it("liga as duas páginas entre si e à página inicial", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("link", { name: "Termos de Uso" })).toHaveAttribute("href", "/termos");
    expect(screen.getByRole("link", { name: "Academia Arcana" })).toHaveAttribute("href", "/");
  });

  it("mantém todos os documentos no status candidato", () => {
    for (const document of LEGAL_DOCUMENTS) {
      expect(document.status).toBe(LEGAL_DOCUMENT_STATUS);
      expect(document.status).toBe("CANDIDATA");
    }
  });
});
