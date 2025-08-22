// src/features/library/hooks/usePlaylists.ts
import { useQuery } from '@tanstack/react-query';
import { getMePlaylistsAll } from '@/features/library/services/library.api';

export function usePlaylists() {
  return useQuery({
    queryKey: ['spotify', 'playlists'],
    queryFn: getMePlaylistsAll,
    staleTime: 1000 * 60, // 1 min
  });
}