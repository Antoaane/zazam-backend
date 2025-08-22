import { usePlaylists } from '@/features/library/hooks/usePlaylists';

export default function PlaylistsList() {
  const { data, isLoading, isError } = usePlaylists();

  if (isLoading) return <p>Chargement des playlists...</p>;
  if (isError) return <p>Erreur lors du chargement des playlists.</p>;

  return (
    <ul style={{ listStyle: 'none', padding: 0 }}>
      {data?.map((playlist) => (
        <li key={playlist.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
          <img
            src={playlist.images[0]?.url || '/default-cover.png'}
            alt={playlist.name}
            width={50}
            height={50}
            style={{ borderRadius: 4, marginRight: 8 }}
          />
          <span>{playlist.name}</span>
        </li>
      ))}
    </ul>
  );
}
