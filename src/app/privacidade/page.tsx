import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
import { PRIVACY_DOCUMENT } from "@/lib/legal/legal-documents";
import { pageMetadata } from "@/lib/seo/site-metadata";

export const metadata = pageMetadata("/privacidade");

/** AA-015 — rota canônica da Política de Privacidade (versão candidata). */
export default function PrivacyPage() {
  return <LegalDocumentView document={PRIVACY_DOCUMENT} />;
}
