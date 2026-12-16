import Link from "next/link";

const links = [
  { href: "/", label: "Feed" },
  { href: "/library", label: "Library" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b">
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-xl items-center justify-between px-4 py-3"
      >
        <Link href="/" className="font-semibold tracking-tight">
          Finite Feed
        </Link>
        <ul className="flex gap-4 text-sm">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-muted-foreground hover:text-foreground">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
