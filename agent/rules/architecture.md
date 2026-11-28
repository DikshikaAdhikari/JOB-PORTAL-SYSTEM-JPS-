# Application Architecture Rules

These rules apply to every change in this repository. Treat them as required conventions.

## Language and types

- Use TypeScript for all application code on both the client and server. Do not add JavaScript application modules.
- Keep strict typing. Do not introduce `any`, unsafe type assertions, or suppressed compiler/linter errors to bypass a real type problem. Use `unknown` at untrusted boundaries and narrow it before use.
- Keep client and server types aligned for shared concepts such as API inputs, outputs, and domain values. Put a type in a shared location only when both sides genuinely consume it; do not couple the client to backend implementation modules.

## Architecture and dependencies

- Follow the existing application structure and established patterns. Inspect neighboring modules before adding or changing code.
- Keep code feature-based. Place a feature's routes/pages, UI, handlers, services, validation, and feature-specific types with that feature, following the current client and backend layout.
- Keep responsibilities separated: UI handles presentation and interaction; API routes/controllers handle HTTP concerns; services hold business rules; data access stays behind the existing database layer.
- Reuse existing components, utilities, middleware, and services before creating alternatives. Avoid duplicate implementations.
- Do not add a library or framework unless the requirement cannot reasonably be met with the current stack. If a dependency is necessary, choose the smallest suitable addition and explain why it is needed.
- Do not introduce a new architectural pattern, shared abstraction, or cross-feature dependency without a concrete need. Prefer a simple local solution consistent with the surrounding code.
- Keep changes focused. Do not reformat or rewrite unrelated files as part of a feature change.

## API and errors

- Preserve existing endpoint conventions and response shapes unless the task explicitly requires a change.
- Validate and normalize all client-controlled input at the server boundary. Never rely on client-side validation for security or correctness.
- Return deliberate, consistent errors. Do not expose stack traces, SQL/database details, secrets, or internal implementation data in API responses.
- Do not silently swallow errors. Handle expected failures explicitly and let unexpected failures reach the existing error-handling path.

## Client behavior

- Use existing components and styling conventions. Keep UI state and side effects scoped to the feature that owns them.
- Show clear loading, empty, success, and error states for asynchronous user-facing flows where applicable.
- Do not hardcode production data or credentials into UI code. Keep mock data in the existing development/demo data area and do not mistake it for a live API.

## Changes and verification

- Before changing code, inspect relevant files and follow their local conventions.
- Do not claim a change is verified unless the relevant existing build, lint, or checks were actually run and passed.
- Do not make unrelated changes to generated files, lockfiles, or configuration. Update them only when required by the requested implementation.
