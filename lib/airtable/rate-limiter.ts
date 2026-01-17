class RateLimiter {
  private tokens: number;
  private maxTokens: number = 4; // Airtable allows 5 req/sec, we'll use 4 to be safe
  private refillRate: number = 4; // 4 tokens/sec
  private lastRefill: number = Date.now();

  constructor() {
    this.tokens = this.maxTokens;
  }

  async acquire(): Promise<void> {
    this.refill();

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }

    // Wait until we have a token
    const waitTime = ((1 - this.tokens) / this.refillRate) * 1000;
    await new Promise((resolve) => setTimeout(resolve, waitTime));
    this.tokens = 0;
  }

  private refill(): void {
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000;
    const tokensToAdd = timePassed * this.refillRate;

    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  getStats() {
    this.refill();
    return {
      availableTokens: Math.floor(this.tokens),
      maxTokens: this.maxTokens,
      refillRate: this.refillRate,
    };
  }
}

// Singleton instance
export const rateLimiter = new RateLimiter();

