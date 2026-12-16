import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoadProblemNotice } from "@/components/load-problem-notice";
import { LoginForm } from "@/components/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { safeNextPath } from "@/lib/auth/session";
import { getAuthConfig, type AuthConfig } from "@/lib/env";
import { describeLoadProblem, type LoadProblem } from "@/lib/posts/load-problem";

export const metadata = { title: "Sign in | Finite Feed" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <section className="mx-auto w-full max-w-sm pt-6 pb-16">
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
  const auth = readAuthConfig();
  if (auth.problem) return <LoadProblemNotice problem={auth.problem} retryHref="/login" />;
  if (!auth.config) redirect("/"); // sign-in is off
  const { next } = await searchParams;
  return <LoginForm next={safeNextPath(Array.isArray(next) ? next[0] : next)} />;
}

/** Invalid env (e.g. a short SESSION_SECRET) shows what to fix instead of a crash. */
function readAuthConfig(): { config: AuthConfig | null; problem?: LoadProblem } {
  try {
    return { config: getAuthConfig() };
  } catch (error) {
    console.error("[finite-feed] Sign-in is misconfigured:", error);
    return { config: null, problem: describeLoadProblem(error) };
  }
}
