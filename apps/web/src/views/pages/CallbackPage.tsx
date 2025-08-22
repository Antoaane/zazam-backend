import { useEffect } from 'react';
import { handleSpotifyCallback } from '@/lib/spotify/spotifyAuth';
import { useNavigate } from 'react-router-dom';

export default function CallbackPage() {
  const nav = useNavigate();
  useEffect(() => {
    (async () => {
      await handleSpotifyCallback();
      nav('/', { replace: true });
      location.reload(); // pour recharger les hooks qui lisent localStorage
    })();
  }, [nav]);
  return <p>Connexion en cours…</p>;
}
