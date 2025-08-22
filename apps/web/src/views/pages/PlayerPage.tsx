import { useSpotifyPlayer } from '@/hooks/useSpotifyPlayer';

export default function PlayerPage() {
  const { deviceId, activateAudio, transferHere, playUris, controls } = useSpotifyPlayer();

  return (
    <div>
      <h2>Player</h2>
      <button onClick={activateAudio}>Autoriser l’audio</button>
      <button disabled={!deviceId} onClick={() => transferHere(true)}>
        Basculer la lecture ici {deviceId ? '✅' : '⏳'}
      </button>
      <div style={{ marginTop: 12 }}>
        <button onClick={() => playUris(['spotify:track:11dFghVXANMlKmJXsNCbNl'])}>Jouer un titre (test)</button>
        <button onClick={() => controls.pause()}>Pause</button>
        <button onClick={() => controls.resume()}>Play</button>
        <button onClick={() => controls.prev()}>⏮️</button>
        <button onClick={() => controls.next()}>⏭️</button>
      </div>
    </div>
  );
}
