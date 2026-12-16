import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { LibraryList } from "@/components/library-list";
import { LoadProblemNotice } from "@/components/load-problem-notice";
import { Skeleton } from "@/components/ui/skeleton";
import { LIBRARY_FILTERS, parseLibraryFilter } from "@/lib/posts/format";
import { loadPostsByVerdict } from "@/lib/posts/queries";
import type { Verdict } from "@/lib/posts/types";

export const metadata = { title: "Library | Finite Feed" };

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <div className="pt-6 pb-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Library</h1>
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryData searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LibraryData({ searchParams }: Pick<PageProps<"/library">, "searchParams">) {
  await connection(); // read data at request time, never during `next build`
  const filter = parseLibraryFilter((await searchParams).filter);
  const list = await loadPostsByVerdict(filter);

  return (
    <>
      <FilterNav current={filter} />
      {list.ok ? (
        // key: start a fresh list (and optimistic state) per filter
        <LibraryList key={filter} filter={filter} posts={list.value.posts} hasMore={list.value.hasMore} />
      ) : (
        <LoadProblemNotice problem={list.problem} retryHref={`/library?filter=${filter}`} />
      )}
    </>
  );
}

/** Links, not tabs: each filter is a URL you can bookmark, and it works before JavaScript loads. */
function FilterNav({ current }: { current: Verdict }) {
  return (
    <nav aria-label="Filter" className="mt-4 mb-6">
      <ul className="flex gap-1 rounded-xl bg-muted p-1">
        {LIBRARY_FILTERS.map(({ verdict, label }) => (
          <li key={verdict} className="flex-1">
            <Link
              href={`/library?filter=${verdict}`}
              aria-current={verdict === current ? "page" : undefined}
              className="block rounded-lg py-2.5 text-center text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function LibrarySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading posts" className="mt-4 flex flex-col gap-4">
      <Skeleton className="h-12 w-full rounded-xl" />
      {[0, 1].map((key) => (
        <Skeleton key={key} className="h-48 w-full rounded-xl" />
      ))}
    </div>
  );
}
