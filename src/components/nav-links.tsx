"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Feed" },
  { href: "/library", label: "Library" },
] as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex gap-1 text-sm">
      {links.map((link) => {
        const current = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? "page" : undefined}
              className="rounded-md px-2.5 py-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
