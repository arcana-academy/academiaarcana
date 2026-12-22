"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  {
    href: "/academia",
    label: "Início",
  },
  {
    href: "/grimorios",
    label: "Grimórios",
  },
  {
    href: "/perfil",
    label: "Meu perfil",
  },
];

export default function PortalNavigation() {
  const pathname = usePathname();

  return (
    <nav
      className="portal-navigation"
      aria-label="Menu principal"
    >
      {navigation.map((item) => {
        const active =
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              active
                ? "portal-nav-link active"
                : "portal-nav-link"
            }
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}