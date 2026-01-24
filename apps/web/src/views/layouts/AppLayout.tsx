import { Outlet, NavLink } from 'react-router-dom';
import { Suspense } from 'react';
import { disconnect, getStoredTokens, loginWithSpotifyPKCE } from '@/lib/spotify/spotifyAuth';

export default function AppLayout() {
	const isAuthed = !!getStoredTokens();

	return (
		<div className="app-shell">
			<header className="app-header">
				<h1>Zazam ✨</h1>
				<div className="spacer" />
				{isAuthed ? (
					<button className="btn" onClick={disconnect}>Logout</button>
				) : (
					<button className="btn" onClick={loginWithSpotifyPKCE}>Login</button>
				)}
			</header>

			<main className="app-main">
				<Suspense fallback={<p>Chargement…</p>}>
					<Outlet />
				</Suspense>
			</main>

			<nav className="app-nav">
				<NavLink to="/" end>Accueil</NavLink>
				<NavLink to="/playlists">Playlists</NavLink>
				<NavLink to="/player">Player</NavLink>
				<NavLink to="/liked-splitter">Liked Splitter</NavLink> {/* ⬅️ */}
				<NavLink to="/account">Compte</NavLink>
			</nav>

		</div>
	);
}
