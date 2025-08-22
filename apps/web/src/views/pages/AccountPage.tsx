import { getStoredTokens, loginWithSpotifyPKCE, disconnect } from '@/lib/spotify/spotifyAuth';

export default function AccountPage() {
	const isAuthed = !!getStoredTokens();
	return (
		<div>
			<h2>Compte</h2>
			{isAuthed ? (
				<>
					<p>Connecté à Spotify ✅</p>
					<button onClick={disconnect}>Se déconnecter</button>
				</>
			) : (
				<>
					<p>Non connecté.</p>
					<button onClick={loginWithSpotifyPKCE}>Se connecter à Spotify</button>
				</>
			)}
		</div>
	);
}
