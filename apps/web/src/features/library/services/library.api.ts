// src/features/library/services/library.api.ts
import { spotifyFetch } from '@/lib/spotify/spotifyClient';
import type { Page } from '@/lib/spotify/types';

export type Playlist = {
    id: string;
    name: string;
    images: { url: string; width: number; height: number }[];
    ownerId: string;
    tracksTotal: number;
    isPublic: boolean;
};

function mapPlaylist(p: any): Playlist {
    return {
        id: p.id,
        name: p.name,
        images: p.images ?? [],
        ownerId: p.owner?.id ?? '',
        tracksTotal: p.tracks?.total ?? 0,
        isPublic: !!p.public,
    };
}

export async function getMePlaylistsAll() {
    const items: Playlist[] = [];
    let url: string | null = 'https://api.spotify.com/v1/me/playlists?limit=50';
    while (url) {
        const page: Page<any> = await spotifyFetch<Page<any>>(url);
        items.push(...page.items.map(mapPlaylist));
        url = page.next;
    }
    return items;
}

export async function getPlaylistImages(playlistId: string) {
    return spotifyFetch<Array<{ url: string; width: number; height: number }>>(
        `https://api.spotify.com/v1/playlists/${playlistId}/images`
    );
}

export async function getPlaylistTracksAll(playlistId: string) {
    const items: any[] = [];
    let url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100`;
    while (url) {
        const page = await spotifyFetch<any>(url);
        items.push(...page.items);
        url = page.next;
    }
    return items; // tu peux aussi mapper ici vers un type TrackMini
}
