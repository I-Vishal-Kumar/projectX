# tRPC Architecture Options

## Current Setup: Next.js API Route (Integrated)

**Flow:**
```
User Request → Next.js API Route (/api/trpc) → tRPC Router → Response
```

**How it works:**
- The API route (`/api/trpc/[trpc]/route.ts`) IS the tRPC server
- `fetchRequestHandler` is the tRPC HTTP adapter (handles protocol, batching, etc.)
- Directly calls router procedures - no extra layer
- Runs in the same Next.js process

**Pros:**
- ✅ Simple setup - no separate server to manage
- ✅ Shared authentication context with Next.js
- ✅ Easy deployment (single app)
- ✅ No network overhead (same process)
- ✅ Type-safe end-to-end

**Cons:**
- ❌ Tied to Next.js deployment
- ❌ Can't scale tRPC independently
- ❌ Background jobs run in Next.js process

---

## Alternative: Standalone tRPC Server

**Flow:**
```
User Request → Standalone Node.js Server (port 3001) → tRPC Router → Response
```

**How it works:**
- Separate Express/Fastify server running tRPC
- Next.js app makes HTTP requests to the tRPC server
- Can run on different ports/machines

**Pros:**
- ✅ Independent scaling
- ✅ Can run background jobs separately
- ✅ Framework-agnostic (can use any HTTP server)
- ✅ Better for microservices architecture

**Cons:**
- ❌ More complex setup
- ❌ Network overhead (HTTP between services)
- ❌ Need to manage two servers
- ❌ Auth context needs to be passed via headers/tokens

---

## Recommendation

**Start with Current Setup (Next.js API Route):**
- Perfect for MVP and small-medium apps
- Simpler to develop and deploy
- The `@workspace/server` package is already structured to be extracted later

**Extract to Standalone Server When:**
- You need to scale tRPC independently
- You want to run background jobs separately
- You have multiple frontend apps using the same API
- You're building a microservices architecture

---

## How to Extract Later (If Needed)

1. Create new app: `apps/api` (Express/Fastify server)
2. Move tRPC setup there, reuse `@workspace/server` package
3. Update client URL in `lib/trpc.ts`:
   ```typescript
   httpBatchLink({
     url: process.env.NEXT_PUBLIC_TRPC_URL, // "http://localhost:3001"
   })
   ```
4. Keep Server Actions in Next.js for simple mutations

