"use client"; // error boundaries must be Client Components

import { Button } from "@/components/ui/button";

/**
 * Last resort for unexpected render errors. Known problems (setup, Notion
 * access, outages) are explained in place by the pages themselves; in
 * production this component only receives a digest, never the message.
 */
export default function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <section aria-labelledby="page-error-title" className="pt-6 pb-16">
      <h1 id="page-error-title" className="text-2xl font-bold tracking-tight">
        This page didn&apos;t load
      </h1>
      <p className="mt-3 font-reading text-[1.0625rem] leading-[1.65] text-muted-foreground">
        Something unexpected went wrong. Try again. If it keeps happening, the server log has the
        details.
      </p>
      {error.digest ? (
        <p className="mt-2 text-sm text-muted-foreground">Error reference: {error.digest}</p>
      ) : null}
      <Button size="lg" className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </section>
  );
}
