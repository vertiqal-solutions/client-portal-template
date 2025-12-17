# CRITICAL CACHING FIX - API Usage Reduction

## Problem
The application was making 1000+ Airtable API calls in 10-15 minutes due to:

1. **No proper caching** - In-memory cache doesn't work in serverless/dev environments
2. **Every page load** triggers multiple API calls
3. **Sidebar renders on every page** - fetches company data every time
4. **`getCompanyAccess()` on every page** - calls `getContactByEmail()` and `getCompanyById()` uncached

## Solution: Next.js `unstable_cache`

Implemented Next.js's built-in caching with proper deduplication:

### Cached Functions (5-minute revalidation):
- `getContactByEmail()` - Tag: `contacts`
- `getCompanyById()` - Tag: `companies`
- `getAllCompanies()` - Tag: `companies`
- `getAllRetainers()` - Tag: `retainers`
- `getAllTimeEntries()` - Tag: `timeTracking`
- `getAllInvoices()` - Tag: `invoices`

### How It Works:
1. **Request deduplication**: Multiple simultaneous requests return the same cached result
2. **Automatic revalidation**: Cache invalidates after 5 minutes
3. **Works in production**: Unlike in-memory cache, this works with Vercel/serverless
4. **Tagged cache**: Can be manually invalidated by tag if needed

### Expected API Usage:
- **First page load**: ~6 API calls (one per table)
- **Navigation**: 0 API calls (cached)
- **After 5 minutes**: ~6 API calls (revalidation)

### Cache Tags (for manual invalidation if needed):
```typescript
import { revalidateTag } from 'next/cache'

// Examples:
revalidateTag('companies')
revalidateTag('timeTracking')
revalidateTag('invoices')
```

## Monitoring
Check Airtable API usage to confirm reduction from 1000+/15min to <10/15min.

