// src/lib/spotify/spotifyClient.ts
import { getStoredTokens, refreshAccessToken, type TokenSet } from './spotifyAuth';

let currentTokens: TokenSet | null = getStoredTokens();

export function setTokens(t: TokenSet | null) {
    currentTokens = t;
}

export async function spotifyFetch<T>(url: string, init: RequestInit = {}, tryCount = 0): Promise<T> {
    if (!currentTokens) throw new Error('Not authenticated');

    const res = await fetch(url, {
        ...init,
        headers: {
            Authorization: `Bearer ${currentTokens.access_token}`,
            'Content-Type': 'application/json',
            ...(init.headers || {}),
        },
    });

    // Refresh token si 401
    if (res.status === 401 && tryCount < 1) {
        currentTokens = await refreshAccessToken(currentTokens);
        return spotifyFetch<T>(url, init, tryCount + 1);
    }

    // Backoff simple si 429
    if (res.status === 429 && tryCount < 3) {
        const retryAfter = Number(res.headers.get('Retry-After') ?? '1') * 1000;
        await new Promise(r => setTimeout(r, Math.min(retryAfter, 5000)));
        return spotifyFetch<T>(url, init, tryCount + 1);
    }

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`${res.status} ${res.statusText} – ${text}`);
    }
    return res.json();
}
