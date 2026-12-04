import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { TERMS_DOCUMENT } from "@/lib/legal/legal-documents";
import { pageMetadata } from "@/lib/seo/site-metadata";

export const metadata = pageMetadata("/termos");

/** AA-015 — rota canônica dos Termos de Uso (versão candidata). */
export default function TermsPage() {
  return <LegalDocumentView document={TERMS_DOCUMENT} />;
}
