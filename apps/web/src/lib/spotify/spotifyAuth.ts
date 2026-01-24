// src/spotifyAuth.ts
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID!;
const REDIRECT_URI = `${window.location.origin}/callback`;
const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-modify-playback-state',
  'user-read-playback-state',
  'user-library-read',
  'playlist-read-private',
  'playlist-modify-private',
  'playlist-modify-public'
].join(' ');

function base64UrlEncode(buffer: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(len = 64) {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const result = Array.from(crypto.getRandomValues(new Uint8Array(len)))
    .map(x => charset[x % charset.length]).join('');
  return result;
}

async function sha256(str: string) {
  const data = new TextEncoder().encode(str);
  return await crypto.subtle.digest('SHA-256', data);
}

export async function loginWithSpotifyPKCE() {
  const verifier = randomString(96);
  const challenge = base64UrlEncode(await sha256(verifier));
  localStorage.setItem('spotify_pkce_verifier', verifier);

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: SCOPES,
  });

  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export type TokenSet = {
  access_token: string;
  refresh_token: string;
  expires_at: number; // epoch ms
};

export async function handleSpotifyCallback(): Promise<TokenSet> {
  const code = new URLSearchParams(window.location.search).get('code');
  const verifier = localStorage.getItem('spotify_pkce_verifier');
  if (!code || !verifier) throw new Error('Missing code or verifier');

  console.log('verifier :', verifier)

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));

  const expires_at = Date.now() + json.expires_in * 1000;
  const tokens: TokenSet = {
    access_token: json.access_token,
    refresh_token: json.refresh_token,
    expires_at,
  };
  localStorage.setItem('spotify_tokens', JSON.stringify(tokens));
  return tokens;
}

export async function refreshAccessToken(old: TokenSet): Promise<TokenSet> {
  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: old.refresh_token,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));

  const expires_at = Date.now() + json.expires_in * 1000;
  const tokens: TokenSet = {
    access_token: json.access_token,
    refresh_token: json.refresh_token ?? old.refresh_token,
    expires_at,
  };
  localStorage.setItem('spotify_tokens', JSON.stringify(tokens));
  return tokens;
}

export function getStoredTokens(): TokenSet | null {
  const s = localStorage.getItem('spotify_tokens');
  return s ? JSON.parse(s) : null;
}

export function disconnect() {
  localStorage.removeItem('spotify_tokens')
  window.location.reload()
}