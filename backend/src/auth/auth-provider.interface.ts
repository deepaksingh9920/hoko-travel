import { AuthenticatedUser } from '../common/interfaces/auth-context.interface';

export const AUTH_TOKEN_VERIFIER = 'AUTH_TOKEN_VERIFIER';

/**
 * Modular authentication abstraction allowing local session verification
 * to be swapped for an external identity provider in future versions.
 */
export interface AuthTokenVerifier {
  verifyBearerToken(token: string): Promise<AuthenticatedUser | null>;
}
