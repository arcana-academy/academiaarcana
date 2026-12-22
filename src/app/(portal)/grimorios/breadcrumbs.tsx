import Link from "next/link";

type Item = {
  label: string;
  href?: string;
};

export default function ArcanaBreadcrumbs({
  items,
}: {
  items: Item[];
}) {
  return (
    <nav
      className="arcana-breadcrumbs"
      aria-label="Localização nos cadernos"
    >
      <ol>
        {items.map((item, index) => (
          <li key={index}>
            {item.href ? (
              <Link href={item.href}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
