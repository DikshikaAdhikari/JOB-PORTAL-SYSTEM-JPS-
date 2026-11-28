# Database and Migration Rules

These rules apply to all database and persistence changes.

- **Never change the database schema without first telling the project owner and getting approval.** This includes Prisma models, enums, indexes, constraints, relations, column types, defaults, and database configuration that changes the schema.
- When a feature appears to require a schema change, stop before editing schema or generating/applying a migration. Describe the exact proposed change, why it is needed, and its effect; proceed only after approval.
- Never delete, rewrite, squash, rename, or otherwise alter an existing migration or existing database data unless the project owner explicitly requests that exact action.
- Do not run destructive database commands, resets, seed overwrites, or migrations against a shared or production database without explicit authorization for that operation.
- Preserve existing records when implementing features. Prefer additive, backward-compatible data handling when the current schema supports it.
- Use the existing Prisma setup and database access patterns. Do not add another ORM, query builder, or database client unless necessary and approved.
- Keep database credentials and connection strings out of source code, logs, API responses, and committed files.
- Use parameterized queries and the existing Prisma APIs; never build SQL by concatenating user-controlled values.
