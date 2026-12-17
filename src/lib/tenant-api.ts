export const AYRA_API_ORIGIN = "https://ayraai.tech";
export const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;

export type TenantEntry = {
  id: string;
  name: string;
  tenant_type: string;
  owner_email: string;
  parent_id: string | null;
  status: string;
  created_at: string;
};

export type TenantProject = {
  id: string;
  name: string;
  status: string;
  created_at: string;
};

export type TenantTask = {
  id: string;
  project_id: string;
  project_name: string;
  title: string;
  status: string;
  note: string | null;
  scheduled_for: string | null;
  started_at: string | null;
  completed_at: string | null;
  retries: number;
  created_at: string;
};

export type TenantDashboardData = {
  tenant: TenantEntry;
  children: TenantEntry[];
  projects: TenantProject[];
  tasks: TenantTask[];
};

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    throw new Error(`AYRA returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String(payload.error)
        : `AYRA request failed (HTTP ${response.status}).`;
    throw new Error(message);
  }
  return payload as T;
}

export async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(`${AYRA_API_ORIGIN}/api/auth/csrf`, {
    credentials: "include",
    cache: "no-store",
  });
  const payload = await parseResponse<{ csrf_token: string }>(response);
  if (!payload.csrf_token) throw new Error("AYRA did not provide a CSRF token.");
  return payload.csrf_token;
}

export async function fetchTenantDashboard(): Promise<TenantDashboardData> {
  const response = await fetch(`${AYRA_API_ORIGIN}/api/tenant/dashboard`, {
    credentials: "include",
    cache: "no-store",
  });
  return parseResponse<TenantDashboardData>(response);
}

async function postJson<T>(path: string, value: unknown): Promise<T> {
  const csrfToken = await fetchCsrfToken();
  const response = await fetch(`${AYRA_API_ORIGIN}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "content-type": "application/json",
      "x-csrf-token": csrfToken,
    },
    body: JSON.stringify(value),
  });
  return parseResponse<T>(response);
}

export function createTenantClient(input: { name: string; owner_email: string; password: string }) {
  return postJson<TenantEntry>("/api/tenant/clients", input);
}

export function createTenantProject(input: { name: string }) {
  return postJson<TenantProject>("/api/tenant/projects", input);
}

export function createTenantTask(input: {
  project_id: string;
  title: string;
  description?: string;
}) {
  return postJson<TenantTask>("/api/tenant/tasks", input);
}

export async function loadProfileAvatar(): Promise<string | null> {
  const response = await fetch(`${AYRA_API_ORIGIN}/api/tenant/profile/avatar`, {
    credentials: "include",
    cache: "no-store",
  });
  if (response.status === 204 || response.status === 404) return null;
  if (!response.ok) throw new Error(`Profile photo could not be loaded (HTTP ${response.status}).`);
  return URL.createObjectURL(await response.blob());
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export async function uploadProfileAvatar(file: File): Promise<void> {
  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }
  if (file.size === 0 || file.size > MAX_PROFILE_IMAGE_BYTES) {
    throw new Error("Profile photos must be between 1 byte and 2 MiB.");
  }
  await postJson<void>("/api/tenant/profile/avatar", {
    mime_type: file.type,
    data_base64: bytesToBase64(new Uint8Array(await file.arrayBuffer())),
  });
}

export async function removeProfileAvatar(): Promise<void> {
  const csrfToken = await fetchCsrfToken();
  const response = await fetch(`${AYRA_API_ORIGIN}/api/tenant/profile/avatar`, {
    method: "DELETE",
    credentials: "include",
    headers: { "x-csrf-token": csrfToken },
  });
  await parseResponse<void>(response);
}
