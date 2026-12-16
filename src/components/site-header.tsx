import Link from "next/link";
import { NavLinks } from "@/components/nav-links";

export function SiteHeader() {
  return (
    <header className="border-b">
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-xl items-center justify-between px-4 py-3"
      >
        <Link href="/" className="font-bold tracking-tight">
          Finite Feed
        </Link>
        <NavLinks />
      </nav>
    </header>
  );
}
