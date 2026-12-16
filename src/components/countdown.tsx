import { remainingLabel } from "@/lib/posts/format";

/** Above this many posts the meter becomes one continuous bar instead of segments. */
const MAX_SEGMENTS = 40;

interface CountdownProps {
  remaining: number;
  /** Posts in the feed when the page was opened (or more, if new ones arrived). */
  total: number;
  hasMore: boolean;
}

/**
 * The feed's signature element: how many posts are left, and a meter of the
 * session's posts that turns grey from the left as each one gets a verdict.
 */
export function Countdown({ remaining, total, hasMore }: CountdownProps) {
  const done = Math.max(total - remaining, 0);

  return (
    <section aria-label="Progress" className="mb-4 shrink-0">
      <p aria-live="polite" className="flex items-baseline gap-2">
        <span className="text-5xl leading-none font-extrabold tracking-tighter tabular-nums">
          {remainingLabel(remaining, hasMore)}
        </span>{" "}
        <span className="text-lg font-medium text-muted-foreground">left</span>
      </p>

      {total > 0 ? (
        <div aria-hidden="true" className="mt-3 flex h-1.5 gap-1">
          {total <= MAX_SEGMENTS ? (
            Array.from({ length: total }, (_, index) => (
              <span
                key={index}
                className={`flex-1 rounded-full transition-colors duration-500 motion-reduce:transition-none ${
                  index < done ? "bg-foreground/15" : "bg-primary"
                }`}
              />
            ))
          ) : (
            <span className="flex-1 overflow-hidden rounded-full bg-foreground/15">
              <span
                className="block h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${(remaining / total) * 100}%`, marginLeft: "auto" }}
              />
            </span>
          )}
        </div>
      ) : null}
    </section>
  );
}
