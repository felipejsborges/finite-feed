import { describe, expect, it } from "vitest";
import { FailureLimiter } from "../rate-limit";

function limiter(max = 3, windowMs = 1000) {
  let now = 0;
  const instance = new FailureLimiter(max, windowMs, () => now);
  return { instance, advance: (ms: number) => (now += ms) };
}

describe("FailureLimiter", () => {
  it("blocks a key after the maximum number of failures", () => {
    const { instance } = limiter();
    instance.recordFailure("a");
    instance.recordFailure("a");
    expect(instance.retryAfterMs("a")).toBe(0);
    instance.recordFailure("a");
    expect(instance.retryAfterMs("a")).toBe(1000);
  });

  it("counts keys separately", () => {
    const { instance } = limiter(1);
    instance.recordFailure("a");
    expect(instance.retryAfterMs("a")).toBeGreaterThan(0);
    expect(instance.retryAfterMs("b")).toBe(0);
  });

  it("unblocks when the window ends", () => {
    const { instance, advance } = limiter(1);
    instance.recordFailure("a");
    advance(400);
    expect(instance.retryAfterMs("a")).toBe(600);
    advance(600);
    expect(instance.retryAfterMs("a")).toBe(0);
  });

  it("clear forgets a key's failures", () => {
    const { instance } = limiter(1);
    instance.recordFailure("a");
    instance.clear("a");
    expect(instance.retryAfterMs("a")).toBe(0);
  });
});
