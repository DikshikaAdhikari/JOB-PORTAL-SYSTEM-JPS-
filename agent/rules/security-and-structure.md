# Security and Project Structure Rules

These rules apply across the client, server, scripts, and documentation.

## Secrets and configuration

- Never write real secrets, passwords, private keys, access tokens, or production credentials into source files or a written environment file such as `.env`.
- Read sensitive values from environment variables at runtime. Commit only clearly fake placeholders in example files, and never copy a real `.env` into an example or documentation.
- Keep environment files out of version control. If an environment file is already tracked, do not expose its contents in output or copy its values elsewhere; flag the tracking issue to the owner.
- Do not log secrets, authentication tokens, passwords, or sensitive personal data. Redact them from errors and diagnostics.

## Authentication and user data

- Enforce authorization on the server for every protected operation. Hiding a UI control is not authorization.
- Hash passwords with the project's existing password-hashing approach. Never store or return plaintext passwords.
- Validate authentication tokens and permissions on the server. Do not trust user IDs, roles, or ownership supplied by the client without checking them against the authenticated principal and stored records.
- Return only the user data needed for the requested operation. Treat job seeker and employer personal information as sensitive.

## Feature-based structure

- Organize new code by feature within the existing `client/src` and `backend/src` structures. Keep feature-specific code close to its feature.
- Put code in shared folders only when it is truly reused across multiple features. Do not use shared folders as a dumping ground.
- Keep the existing project layout; do not move or rename established folders just to impose a new structure.
- Avoid circular dependencies between features. Shared code must not import from feature implementations.

## Safe implementation

- Escape or safely render user-provided content; do not inject untrusted values as raw HTML.
- Apply server-side validation, authorization, and appropriate rate limiting to sensitive operations using existing facilities where available.
- Do not weaken security settings, remove validation, or disable protections to make a feature appear to work.
- Keep logs useful and minimal, and avoid including credentials, tokens, password hashes, or unnecessary personal data.
