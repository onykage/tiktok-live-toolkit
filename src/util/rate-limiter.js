export class RateLimiter {
  constructor(maxTokens, refillMs) {
    this.maxTokens = maxTokens;
    this.refillMs = refillMs;
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
  }

  tryConsume() {
    this.refill();
    if (this.tokens > 0) {
      this.tokens--;
      return true;
    }
    return false;
  }

  refill() {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const newTokens = Math.floor(elapsed / this.refillMs);
    if (newTokens > 0) {
      this.tokens = Math.min(this.maxTokens, this.tokens + newTokens);
      this.lastRefill = now;
    }
  }
}
