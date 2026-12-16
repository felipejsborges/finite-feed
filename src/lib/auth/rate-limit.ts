interface Window {
  failures: number;
  resetAt: number;
}

/**
 * Counts failed attempts per key in fixed time windows, in memory.
 * Good enough for one server process; it resets when the server restarts.
 */
export class FailureLimiter {
  private readonly windows = new Map<string, Window>();

  constructor(
    private readonly maxFailures: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Milliseconds until the key may try again; 0 when it isn't blocked. */
  retryAfterMs(key: string): number {
    const window = this.current(key);
    return window && window.failures >= this.maxFailures ? window.resetAt - this.now() : 0;
  }

  recordFailure(key: string): void {
    const window = this.current(key) ?? { failures: 0, resetAt: this.now() + this.windowMs };
    window.failures += 1;
    this.windows.set(key, window);
    this.prune();
  }

  clear(key: string): void {
    this.windows.delete(key);
  }

  private current(key: string): Window | undefined {
    const window = this.windows.get(key);
    if (window && window.resetAt <= this.now()) {
      this.windows.delete(key);
      return undefined;
    }
    return window;
  }

  /** Drop expired windows so many distinct keys can't grow the map forever. */
  private prune(): void {
    if (this.windows.size < 1000) return;
    for (const [key, window] of this.windows) {
      if (window.resetAt <= this.now()) this.windows.delete(key);
    }
  }
}
