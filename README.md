# MSW + Testcontainers EPIPE Reproduction

This repository demonstrates an EPIPE bug that occurs when using MSW (Mock Service Worker) with testcontainers.

## The Issue

When MSW's interceptor is applied **without any request handlers**, high-concurrency requests to Docker's Unix socket (`/var/run/docker.sock`) cause intermittent EPIPE errors.

This affects any testcontainers usage (Kafka, PostgreSQL, etc.) when MSW is active in the test environment.

## Root Cause

When there are no request event listeners attached to the interceptor, `handleRequest()` goes through unnecessary async machinery (`emitAsync()` → `Promise.race()` → `until()`) before calling `passthrough()`.

These async operations create multiple microtask checkpoints, allowing more requests to pile up. When they all passthrough simultaneously, socket contention causes EPIPE errors.

## Reproduction Steps

1. Install dependencies:
   ```bash
   pnpm install
   ```

2. Run the reproduction:
   ```bash
   pnpm repro
   ```

3. Observe the EPIPE error:
   ```
   Starting MSW server (no handlers)...
   Starting Kafka container...
   (This makes many concurrent requests to Docker socket)

   ✗ Failed to start Kafka container:
     write EPIPE

     This is the EPIPE bug! The interceptor's async passthrough
     path causes timing issues with Docker socket requests.
   ```

## The Fix

The fix adds an early return in `handleRequest()` when no listeners are attached:

```typescript
if (options.emitter.listenerCount('request') === 0) {
  return options.controller.passthrough()
}
```

This bypasses the async machinery and calls `passthrough()` immediately, preventing the timing issues.

## Environment

- Node.js 22.x
- MSW 2.x
- @testcontainers/kafka 11.x
- Docker running locally
