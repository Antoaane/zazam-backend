// src/features/library/hooks/usePlaylistTracks.ts
import { useQuery } from '@tanstack/react-query';
import { getPlaylistTracksAll } from '../services/library.api';

export function usePlaylistTracks(playlistId: string) {
  return useQuery({
    queryKey: ['spotify', 'playlist', playlistId, 'tracks'],
    queryFn: () => getPlaylistTracksAll(playlistId),
    enabled: !!playlistId,
    staleTime: 1000 * 60,
  });
}