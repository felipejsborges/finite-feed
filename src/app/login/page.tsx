import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/session";
import { getAuthConfig } from "@/lib/env";

export const metadata = { title: "Sign in | Finite Feed" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <section className="mx-auto max-w-sm pt-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
      <p className="mt-2 font-reading text-[1.0625rem] leading-[1.65] text-muted-foreground">
        Enter the password for this feed.
      </p>
      <Suspense fallback={<Skeleton className="mt-6 h-36 w-full" />}>
        <LoginFormData searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function LoginFormData({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  await connection(); // env and search params are request-time
  if (!getAuthConfig()) redirect("/"); // sign-in is off
  const { next } = await searchParams;
  return <LoginForm next={safeNextPath(Array.isArray(next) ? next[0] : next)} />;
}
