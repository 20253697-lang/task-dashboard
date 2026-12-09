# Review criteria (production readiness)

- Correctness: effect dependencies, stale closures, race conditions, and leaks
  (timers, listeners, subscriptions not cleaned up).
- TypeScript: no `any`, no unchecked casts, no unjustified non-null assertions,
  exhaustive handling of union types.
- TanStack Query: stable query keys, correct invalidation, loading/error/empty
  states handled, server data not copied into local state.
- Accessibility: labelled controls, keyboard support, focus management.
- Performance: no work in render, no avoidable re-renders.
- Hygiene: no console.log or debugger, no commented-out code, no TODO without
  an issue, no hardcoded secrets or URLs, no unhandled promise rejections.
- Maintainability: small focused components, clear naming, comments explain why.
