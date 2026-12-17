import type { RoleKey } from "@/lib/roles";
import { AYRA_API_ORIGIN, fetchCsrfToken } from "@/lib/tenant-api";

export const EXISTING_LOGIN_URL = "https://ayraai.tech/login";

export type AuthenticatedSession = {
  role: RoleKey;
  user: { id: string; email: string };
};

type AuthResponse = {
  authenticated: boolean;
  user: { id: string; email: string; role: string } | null;
};

let sessionRequest: Promise<AuthenticatedSession | null> | null = null;

export function mapAyraRole(role: string): RoleKey | null {
  if (role === "franchise" || role === "franchise_owner") return "franchise";
  if (role === "reseller" || role === "reseller_owner") return "reseller";
  return null;
}

export function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!sessionRequest) {
    sessionRequest = fetch(`${AYRA_API_ORIGIN}/api/auth/me`, {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) return null;
        if (!response.ok) throw new Error(`AYRA session check failed (HTTP ${response.status}).`);
        const payload = (await response.json()) as AuthResponse;
        if (!payload.authenticated || !payload.user) return null;
        const role = mapAyraRole(payload.user.role);
        return role ? { role, user: { id: payload.user.id, email: payload.user.email } } : null;
      })
      .catch((error: unknown) => {
        sessionRequest = null;
        throw error;
      });
  }
  return sessionRequest;
}

export async function getAuthenticatedRole(): Promise<RoleKey | null> {
  return (await getAuthenticatedSession())?.role ?? null;
}

export async function signOut(): Promise<void> {
  const csrfToken = await fetchCsrfToken();
  const response = await fetch(`${AYRA_API_ORIGIN}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrfToken,
    },
    body: "{}",
  });
  if (!response.ok) throw new Error(`AYRA sign out failed (HTTP ${response.status}).`);
  sessionRequest = Promise.resolve(null);
}
