interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class MemoryCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();

  set<T>(key: string, data: T, ttlMs: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now() + ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry || Date.now() > entry.timestamp) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  invalidate(pattern: string): void {
    // Delete all keys starting with pattern
    Array.from(this.cache.keys())
      .filter((key) => key.startsWith(pattern))
      .forEach((key) => this.cache.delete(key));
  }

  clear(): void {
    this.cache.clear();
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Singleton instance
export const cache = new MemoryCache();

// TTL configuration (in milliseconds)
export const CACHE_TTL = {
  CONTACTS: 10 * 60 * 1000, // 10 minutes (rarely changes)
  COMPANIES: 10 * 60 * 1000, // 10 minutes (rarely changes)
  RETAINERS: 5 * 60 * 1000, // 5 minutes (changes sometimes)
  TIME_ENTRIES: 2 * 60 * 1000, // 2 minutes (changes frequently)
  INVOICES: 5 * 60 * 1000, // 5 minutes (changes sometimes)
  TASKS: 2 * 60 * 1000, // 2 minutes (changes frequently)
};
