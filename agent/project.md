# Job Portal Project Guidance

Rules in `agent/rules/` apply to the entire application and are mandatory for all implementation work:

- [`architecture.md`](rules/architecture.md) — TypeScript, existing architecture, APIs, reuse, and verification.
- [`database.md`](rules/database.md) — schema approval, migration preservation, and safe data access.
- [`security-and-structure.md`](rules/security-and-structure.md) — secrets, authentication, privacy, and feature-based folders.

When instructions appear to conflict, preserve data and security first, then follow the more specific feature guidance. Ask the project owner before any database schema change as required by `database.md`.
