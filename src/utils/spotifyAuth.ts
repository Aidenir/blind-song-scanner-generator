import {
  SPOTIFY_AUTH_BASE,
  SPOTIFY_CLIENT_ID,
  SPOTIFY_REDIRECT_URI,
  SPOTIFY_SCOPES,
} from '../data/config.ts';

// Authorization Code with PKCE. This flow is meant for public clients (browser
// apps) that can't keep a secret, so it only needs the client ID.

const ACCESS_TOKEN_KEY = 'spotify_access_token';
const REFRESH_TOKEN_KEY = 'spotify_refresh_token';
const EXPIRES_AT_KEY = 'spotify_expires_at';
const CODE_VERIFIER_KEY = 'spotify_code_verifier';
const STATE_KEY = 'spotify_auth_state';
const RETURN_TO_KEY = 'spotify_return_to';

// Path to return to after the OAuth round-trip (the redirect URI is a single
// fixed page, so we remember where login started). Consumed once.
export function takeReturnTo(): string | null {
  const value = localStorage.getItem(RETURN_TO_KEY);
  localStorage.removeItem(RETURN_TO_KEY);
  return value;
}

// Refresh slightly before the token actually expires to avoid edge-of-expiry
// 401s.
const EXPIRY_MARGIN_MS = 60_000;

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

function generateRandomString(length: number): string {
  const possible =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => possible[v % possible.length]).join('');
}

async function sha256(plain: string): Promise<ArrayBuffer> {
  const data = new TextEncoder().encode(plain);
  return crypto.subtle.digest('SHA-256', data);
}

function base64UrlEncode(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function storeTokens(data: TokenResponse): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, data.access_token);
  // Spotify only returns a refresh_token on the first exchange; keep the
  // existing one on refresh responses that omit it.
  if (data.refresh_token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);
  }
  localStorage.setItem(
    EXPIRES_AT_KEY,
    String(Date.now() + data.expires_in * 1000),
  );
}

function clearUrlParams(): void {
  window.history.replaceState({}, document.title, window.location.pathname);
}

export function isConnected(): boolean {
  return localStorage.getItem(ACCESS_TOKEN_KEY) !== null;
}

export function logout(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(EXPIRES_AT_KEY);
}

export async function redirectToSpotifyLogin(): Promise<void> {
  if (!SPOTIFY_CLIENT_ID) {
    throw new Error('VITE_SPOTIFY_CLIENT_ID is not set');
  }

  const verifier = generateRandomString(64);
  const challenge = base64UrlEncode(await sha256(verifier));
  const state = generateRandomString(16);

  localStorage.setItem(CODE_VERIFIER_KEY, verifier);
  localStorage.setItem(STATE_KEY, state);
  // Keep the query string too (e.g. ?playlist=...) so a curated-deck import
  // resumes on the same page after the OAuth round-trip.
  localStorage.setItem(
    RETURN_TO_KEY,
    window.location.pathname + window.location.search,
  );

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: SPOTIFY_CLIENT_ID,
    scope: SPOTIFY_SCOPES,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    state,
  });

  window.location.href = `${SPOTIFY_AUTH_BASE}/authorize?${params.toString()}`;
}

// Detects a `?code=` redirect from Spotify, exchanges it for tokens, and clears
// the params from the URL. No-op when there is nothing to handle.
export async function handleAuthRedirect(): Promise<void> {
  const params = new URLSearchParams(window.location.search);
  const authError = params.get('error');
  const code = params.get('code');
  const returnedState = params.get('state');

  if (authError) {
    clearUrlParams();
    throw new Error(`Spotify authorization failed: ${authError}`);
  }
  if (!code) {
    return;
  }

  const verifier = localStorage.getItem(CODE_VERIFIER_KEY);
  const storedState = localStorage.getItem(STATE_KEY);
  clearUrlParams();
  localStorage.removeItem(CODE_VERIFIER_KEY);
  localStorage.removeItem(STATE_KEY);

  if (!verifier || returnedState !== storedState) {
    throw new Error('Spotify authorization state mismatch. Please try again.');
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    client_id: SPOTIFY_CLIENT_ID,
    code_verifier: verifier,
  });

  const response = await fetch(`${SPOTIFY_AUTH_BASE}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    throw new Error('Failed to obtain Spotify access token');
  }

  storeTokens(await response.json());
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    throw new Error('Not connected to Spotify');
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: SPOTIFY_CLIENT_ID,
  });

  const response = await fetch(`${SPOTIFY_AUTH_BASE}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!response.ok) {
    logout();
    throw new Error('Spotify session expired. Please reconnect.');
  }

  const data: TokenResponse = await response.json();
  storeTokens(data);
  return data.access_token;
}

// Returns a valid access token, transparently refreshing it when expired.
export async function getAccessToken(): Promise<string> {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY) ?? 0);

  if (!token) {
    throw new Error('Not connected to Spotify');
  }
  if (Date.now() < expiresAt - EXPIRY_MARGIN_MS) {
    return token;
  }
  return refreshAccessToken();
}
