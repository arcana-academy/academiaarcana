import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { VerifiedSignOutBoundary } from "@/components/layout/VerifiedSignOutBoundary";
import { AccessibilityPanel } from "@/components/accessibility/AccessibilityPanel";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { SanctuaryMobileDock } from "@/components/layout/SanctuaryMobileDock";
import { Sidebar } from "@/components/layout/Sidebar";
import { navigationItems, type AuthenticatedRouteHref } from "@/config/navigation";

/** Target of the skip link; the content wrapper takes focus when it is followed. */
export const MAIN_CONTENT_ID = "conteudo-principal";

type AuthenticatedShellProps = {
  currentPath: AuthenticatedRouteHref;
  children: React.ReactNode;
};

/**
 * Authenticated layout: sidebar, top bar and page content.
 *
 * The skip link comes first in the tab order so keyboard and screen-reader
 * users can bypass the 15 sidebar destinations and the top bar on every page
 * (WCAG 2.4.1, bypass blocks).
 */
export function AuthenticatedShell({ currentPath, children }: AuthenticatedShellProps) {
  const currentNavigationItem = navigationItems.find((item) => item.href === currentPath);

  return (
    <div className="aa-shell">
      <a className="aa-skip-link" href={`#${MAIN_CONTENT_ID}`}>
        Pular para o conteúdo principal
      </a>
      <Sidebar currentPath={currentPath} />

      <div className="aa-shell-main">
        <header className="aa-topbar">
          <div className="aa-topbar-mobile">
            <MobileNavigation currentPath={currentPath} />
            <div className="aa-topbar-mobile-brand">
              <span className="aa-brand-mark" aria-hidden="true"><Image src="/assets/brand/aa-institutional-seal.svg" alt="" width={40} height={40} priority /></span>
              <span>Arcana</span>
            </div>
          </div>

          <div className="aa-topbar-context">
            <span className="aa-topbar-eyebrow">Academia Arcana</span>
            <span className="aa-topbar-divider" aria-hidden="true">/</span>
            <span>{currentNavigationItem?.label ?? "Jornada de aprendizagem"}</span>
          </div>

          <div className="aa-topbar-actions">
            <AccessibilityPanel variant="quick" />
            <Link className="aa-topbar-route" href="/grimorios">Meus grimórios</Link>
            <Link className="aa-topbar-route" href="/perfil">Meu perfil</Link>
            <Suspense fallback={<button className="aa-button aa-button-ghost aa-button-sm" disabled>Verificando sessão…</button>}>
              <VerifiedSignOutBoundary />
            </Suspense>
          </div>
        </header>

        <div id={MAIN_CONTENT_ID} className="aa-main-content" tabIndex={-1}>
          {children}
        </div>
        {currentPath === "/santuario" ? <SanctuaryMobileDock /> : null}
      </div>
    </div>
  );
}
