import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '@/views/layouts/AppLayout';
import { getStoredTokens } from '@/lib/spotify/spotifyAuth';
import RouteError from '@/views/pages/RouteError';

const HomePage = lazy(() => import('@/views/pages/HomePage'));
const PlaylistsPage = lazy(() => import('@/views/pages/PlaylistsPage'));
const PlayerPage = lazy(() => import('@/views/pages/PlayerPage'));
const AccountPage = lazy(() => import('@/views/pages/AccountPage'));
const CallbackPage = lazy(() => import('@/views/pages/CallbackPage'));

function requireAuth(element: JSX.Element) {
  return getStoredTokens() ? element : <Navigate to="/account" replace />;
}

const LikedSplitterPage = lazy(() => import('@/views/pages/LikedSplitterPage'));

export const routerConfig = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'playlists', element: requireAuth(<PlaylistsPage />) },
      { path: 'player', element: requireAuth(<PlayerPage />) },
      { path: 'account', element: <AccountPage /> },
      { path: 'liked-splitter', element: requireAuth(<LikedSplitterPage />) }, // ⬅️
      { path: 'callback', element: <CallbackPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
