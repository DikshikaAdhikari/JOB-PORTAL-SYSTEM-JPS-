// Logout is handled client-side by removing the tokens and user data from localStorage.
// This endpoint is provided as a convenience stub if you need server-side logout
// tracking in the future (e.g., token blacklisting with Redis).

export class LogoutService {
  /**
   * Optional: add server-side token invalidation logic here (e.g., token blacklisting).
   * Currently, JWT logout is stateless — the client removes the token from localStorage.
   */
  async logout(_userId: string): Promise<void> {
    // Stateless JWT logout: nothing to do server-side.
    // Add token blacklist logic here when needed.
  }
}

export const logoutService = new LogoutService();
