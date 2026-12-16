"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True when the element's content is taller than the element (it is cut off),
 * kept up to date as the element or its children resize (fonts, images, viewport).
 * Measures only while `active`; the last result is kept otherwise.
 */
export function useOverflows(ref: RefObject<HTMLElement | null>, active = true): boolean {
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    // ResizeObserver calls back once on observe, so this also takes the first measurement.
    const observer = new ResizeObserver(() => {
      setOverflows(element.scrollHeight > element.clientHeight + 1);
    });
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [ref, active]);

  return overflows;
}
