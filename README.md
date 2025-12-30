# MSW + Testcontainers EPIPE Reproduction

This repository demonstrates an intermittent EPIPE bug that occurs when using MSW (Mock Service Worker) with testcontainers.

## The Issue

When MSW's interceptor is applied without any request handlers, high-concurrency requests to Docker's Unix socket (`/var/run/docker.sock`) cause intermittent EPIPE errors.

## Root Cause Hypothesis

When there are no request event listeners attached to the interceptor, `handleRequest()` goes through unnecessary async machinery (`emitAsync()` → `Promise.race()` → `until()`) before calling `passthrough()`.

These async operations create multiple microtask checkpoints, allowing more requests to pile up. When they all passthrough simultaneously, socket contention causes EPIPE errors.

## Reproduction Steps

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Run the reproduction (it may need running multiple times; the issue is intermittent):

   ```bash
   pnpm repro
   ```

3. Observe the EPIPE error

## Environment

- Node.js 22.x
- MSW 2.x
- @testcontainers/kafka 11.x
- Docker running locally
- Ubuntu 22.04
