# Linting Errors - Fix Plan

## Summary

We have 36 linting errors to fix. Most are:

1. `any` type usage (should use proper types)
2. Private class properties naming (need `_` prefix)
3. Unused imports
4. `crypto` not defined (need to import)
5. Stripe API property names (snake_case from Stripe SDK)
6. TSConfig not including test files

## Fixes Applied

### 1. Fix `any` types in mappers

- Replace `any` with proper Prisma types
- Use type imports from `@codezest-academy/db`

### 2. Fix private property naming

- Add `_` prefix to private static properties in singletons

### 3. Fix crypto usage

- Import `crypto` from Node.js

### 4. Fix Stripe property names

- Disable ESLint naming convention for Stripe SDK objects (they use snake_case)

### 5. Fix unused imports

- Remove unused `SubscriptionError` and `NotFoundError`

### 6. Fix TSConfig for tests

- Update tsconfig.json to include test files

## Next Steps

Apply fixes systematically to each file.
