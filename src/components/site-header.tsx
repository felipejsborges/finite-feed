import { LogOutIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { NavLinks } from "@/components/nav-links";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { isSignedIn } from "@/lib/auth/guard";

export function SiteHeader() {
  return (
    <header className="h-(--header-h) shrink-0 border-b">
      <nav
        aria-label="Main"
        className="mx-auto flex h-full w-full max-w-xl items-center justify-between gap-2 px-4"
      >
        <Link href="/" className="font-bold tracking-tight">
          Finite Feed
        </Link>
        <div className="flex items-center gap-1">
          <NavLinks />
          <Suspense fallback={null}>
            <SignOutButton />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}

/** Shown only when sign-in is on and the visitor is signed in. */
async function SignOutButton() {
  await connection(); // depends on env and cookies at request time
  // With invalid env the page explains the problem; the header just hides the button.
  const signedIn = await isSignedIn().catch(() => false);
  if (!signedIn) return null;
  return (
    <form action={signOut}>
      <Button type="submit" variant="ghost" size="icon" aria-label="Sign out" title="Sign out">
        <LogOutIcon />
      </Button>
    </form>
  );
}
