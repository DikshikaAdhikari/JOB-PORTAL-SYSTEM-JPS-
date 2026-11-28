# Authentication

## Roles
CANDIDATE, RECRUITER, ADMIN.

## Admin account
The admin account is NOT documented here. It is created by `pnpm --prefix backend run seed`
from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`. Never write credentials in docs or source files.

## User flow
1. A visitor opens the website and goes to Register.
2. Registration fields: email, password, role (CANDIDATE or RECRUITER), name.
   Recruiters also provide a company name (a company profile is created with the account).
3. After registering, the user is redirected to Login (email + password).
4. After a successful login the user is redirected to the dashboard for their role.

## API (base path /api)
- POST /auth/register
- POST /auth/login -> returns user { id, name, email, role }, accessToken (short-lived) and refreshToken (long-lived)
- POST /auth/refresh -> exchanges a valid refreshToken for a new accessToken (added in Phase 2)
- POST /auth/logout -> client deletes tokens and user data from localStorage

## Security rules
- Passwords are hashed with bcrypt and never returned by the API.
- Access and refresh tokens use different secrets (JWT_SECRET, JWT_REFRESH_SECRET) and carry a token type.
- Every protected request re-checks the account in the database: BANNED or INACTIVE users are blocked immediately.
- Admin accounts cannot be banned or deactivated, and admins cannot change their own status.