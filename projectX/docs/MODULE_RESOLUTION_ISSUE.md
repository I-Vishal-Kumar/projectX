# Module Resolution Issue - Summary

## Problem

Turbopack (Next.js 16's bundler) cannot resolve `.js` extensions in TypeScript files when using `moduleResolution: "Bundler"`. The server package uses `moduleResolution: "NodeNext"` which requires `.js` extensions, creating a conflict.

## Current State

1. ✅ **Server package builds successfully** - Fixed import paths in model files (`../types/enums.js` → `../../types/enums.js`)
2. ✅ **Server package typecheck passes** - All TypeScript errors resolved
3. ❌ **Next.js build fails** - Turbopack can't resolve `.js` extensions in server package imports

## Root Cause

When Next.js imports from `@workspace/server`:
- It resolves to `packages/server/src/index.nextjs.ts` (or `index.ts`)
- That file imports from other files like `./trpc/router.js`
- Those files internally use `.js` extensions (e.g., `../routers/submission.js`)
- Turbopack tries to resolve `submission.js` but only finds `submission.ts`
- Turbopack fails because it uses Bundler resolution which doesn't understand `.js` extensions for TypeScript files

## Solutions

### Option 1: Build Server Package First (Recommended for Production)
- Build the server package before Next.js build
- Update package.json exports to point to built files
- **Pros**: Works, maintains NodeNext for server
- **Cons**: Requires build step, slower development

### Option 2: Don't Import Server Package Directly in Next.js
- Only import types from server package
- Keep server code separate
- **Pros**: Clean separation
- **Cons**: Code duplication, defeats purpose of monorepo

### Option 3: Use Extensionless Imports in Server Package
- Remove `.js` extensions from all server package imports
- **Pros**: Works with Turbopack
- **Cons**: Breaks NodeNext, requires different tsconfig

### Option 4: Wait for Turbopack Support
- Turbopack may add support for resolving `.js` extensions to `.ts` files
- **Pros**: Future-proof
- **Cons**: Not available now

## Recommended Approach

For now, **Option 1** is recommended:
1. Build server package first: `pnpm --filter @workspace/server build`
2. Update package.json exports to use built files in production
3. Keep source files for development

## Files Modified

- ✅ Fixed import paths in model files
- ✅ Created `index.nextjs.ts` (excluded from server build)
- ✅ Updated Next.js tsconfig to use `index.nextjs.ts`
- ✅ Fixed Next.js config (moved `serverExternalPackages` out of experimental)

## Next Steps

1. Update server package.json to export built files
2. Configure Next.js to use built files in production
3. Or: Consider using a different approach for server/client code sharing
