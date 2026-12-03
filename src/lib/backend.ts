import type { Analysis, AppData, Note } from "../types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000").replace(
  /\/$/,
  "",
);
const TOKEN_KEY = "zhixu-auth-token";
const USER_KEY = "zhixu-auth-user";

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface AnalysisJob {
  id: string;
  noteId: string;
  status: "queued" | "running" | "succeeded" | "failed";
  progress: number;
  stage: string;
  result: Analysis | null;
  error: string | null;
}

export class BackendError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredAuthUser(): AuthUser | null {
  try {
    const value = localStorage.getItem(USER_KEY);
    return value ? (JSON.parse(value) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function storeAuthSession(session: AuthResponse): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    let message = `Backend request failed: ${response.status}`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) message = payload.detail;
    } catch {
      // Keep the status-based message for non-JSON errors.
    }
    throw new BackendError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function checkBackend(): Promise<boolean> {
  const result = await request<{ status: string }>("/api/health");
  return result.status === "ok";
}

export function fetchBackendState(): Promise<AppData> {
  return request<AppData>("/api/state");
}

export async function login(
  username: string,
  password: string,
): Promise<AuthResponse> {
  const session = await request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  storeAuthSession(session);
  return session;
}

export async function register(input: {
  username: string;
  password: string;
  displayName: string;
}): Promise<AuthResponse> {
  const session = await request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ ...input, withDemoData: true }),
  });
  storeAuthSession(session);
  return session;
}

export function fetchCurrentUser(): Promise<AuthUser> {
  return request<AuthUser>("/api/auth/me");
}

export async function logout(): Promise<void> {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    clearAuthSession();
  }
}

export function saveBackendState(data: AppData): Promise<AppData> {
  return request<AppData>("/api/state", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function createAnalysisJob(note: Note): Promise<AnalysisJob> {
  return request<AnalysisJob>("/api/analysis/jobs", {
    method: "POST",
    body: JSON.stringify({
      noteId: note.id,
      title: note.title,
      content: note.content,
      tags: note.tags,
    }),
  });
}

export function fetchAnalysisJob(jobId: string): Promise<AnalysisJob> {
  return request<AnalysisJob>(`/api/analysis/jobs/${jobId}`);
}
