import type { AuthResponse, AuthUser, ResearchSessionRecord } from '@/types/vibe'

const API_BASE = '/api'
const TOKEN_KEY = 'ta_auth_token'

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

function authHeaders(): HeadersInit {
  const token = getAuthToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    if (body.detail) {
      return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    }
  } catch {
    /* ignore */
  }
  return `请求失败 (${res.status})`
}

export async function register(
  email: string,
  password: string,
  displayName = '',
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, display_name: displayName }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  const data = (await res.json()) as AuthResponse
  setAuthToken(data.access_token)
  return data
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  const data = (await res.json()) as AuthResponse
  setAuthToken(data.access_token)
  return data
}

export async function fetchMe(): Promise<AuthUser | null> {
  const token = getAuthToken()
  if (!token) return null
  const res = await fetch(`${API_BASE}/auth/me`, { headers: authHeaders() })
  if (!res.ok) {
    clearAuthToken()
    return null
  }
  const body = await res.json()
  return body.user as AuthUser
}

export async function fetchResearchSessions(): Promise<ResearchSessionRecord[]> {
  const res = await fetch(`${API_BASE}/research/sessions`, { headers: authHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  const body = await res.json()
  return body.sessions as ResearchSessionRecord[]
}

export async function registerResearchSession(
  vibeSessionId: string,
  title: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/research/sessions`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ vibe_session_id: vibeSessionId, title }),
  })
  if (!res.ok) throw new Error(await parseError(res))
}

export function logout(): void {
  clearAuthToken()
}
