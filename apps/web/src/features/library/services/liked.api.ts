import { spotifyFetch } from '@/lib/spotify/spotifyClient';
import type { Page } from '@/lib/spotify/types';

export type SavedTrack = { uri: string; added_at: string };

export async function fetchSavedTracksInRange(startISO: string, endISO: string): Promise<SavedTrack[]> {
  const start = Date.parse(startISO);
  const end = Date.parse(endISO);

  const out: SavedTrack[] = [];
  let url: string | null = 'https://api.spotify.com/v1/me/tracks?limit=50';
  let stop = false;

  while (url && !stop) {
    const page: Page<{ added_at: string; track: { uri: string | null } | null }> =
      await spotifyFetch<Page<{ added_at: string; track: { uri: string | null } | null }>>(url);

    for (const it of page.items) {
      const added = Date.parse(it.added_at);
      const uri = it?.track?.uri ?? undefined;

      if (added < start) { stop = true; break; }
      if (uri && added >= start && added <= end) {
        out.push({ uri, added_at: it.added_at });
      }
    }

    url = stop ? null : page.next;
  }

  out.sort((a, b) => Date.parse(a.added_at) - Date.parse(b.added_at));
  return out;
}
