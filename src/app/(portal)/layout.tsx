import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { sair } from "../auth/actions";
import PortalNavigation from "./navigation";

type Props = {
  children: ReactNode;
};

export default async function PortalLayout({
  children,
}: Props) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <div className="portal-shell">

      <aside className="portal-sidebar">

        <Link
          href="/academia"
          className="portal-brand"
        >
          Academia Arcana
        </Link>

        <PortalNavigation />

        <div className="portal-sidebar-footer">

          <p className="portal-account-email">
            {user.email}
          </p>

          <form action={sair}>
            <button
              type="submit"
              className="portal-signout"
            >
              Sair da conta
            </button>
          </form>

        </div>

      </aside>

      <main className="portal-main">
        {children}
      </main>

    </div>
  );
}