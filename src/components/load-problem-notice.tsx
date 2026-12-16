import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { LoadProblem } from "@/lib/posts/load-problem";

interface LoadProblemNoticeProps {
  problem: LoadProblem;
  /** The page to load again. */
  retryHref: string;
}

/** Says why posts didn't load and what to change, in place of the list. */
export function LoadProblemNotice({ problem, retryHref }: LoadProblemNoticeProps) {
  return (
    <section aria-labelledby="load-problem-title" className="pt-4">
      <h2 id="load-problem-title" className="text-2xl font-bold tracking-tight">
        {problem.title}
      </h2>
      <div className="mt-3 flex flex-col gap-2 font-reading text-[1.0625rem] leading-[1.65] text-muted-foreground">
        {problem.details.map((detail) => (
          <p key={detail}>{detail}</p>
        ))}
      </div>
      <Button asChild size="lg" className="mt-6">
        <Link href={retryHref} prefetch={false}>
          Try again
        </Link>
      </Button>
    </section>
  );
}
