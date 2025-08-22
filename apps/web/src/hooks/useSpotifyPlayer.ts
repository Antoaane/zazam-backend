// src/useSpotifyPlayer.ts
import { useEffect, useRef, useState } from "react";
import {
    getStoredTokens,
    refreshAccessToken,
    type TokenSet,
} from "../lib/spotify/spotifyAuth";

declare global {
    interface Window {
        onSpotifyWebPlaybackSDKReady?: () => void;
        Spotify: any;
    }
}

let sdkReadyResolve: (() => void) | null = null;
const sdkReadyPromise: Promise<void> = new Promise(
    (res) => (sdkReadyResolve = res)
);

function ensureSpotifySDKLoaded() {
    // 1) si déjà présent, on résout tout de suite
    if (window.Spotify) {
        sdkReadyResolve?.();
        return;
    }

    // 2) callback global DOIT exister avant le chargement du script
    if (!window.onSpotifyWebPlaybackSDKReady) {
        window.onSpotifyWebPlaybackSDKReady = () => {
            sdkReadyResolve?.();
        };
    }

    // 3) injecter le script une seule fois
    if (!document.getElementById("spotify-player-sdk")) {
        const s = document.createElement("script");
        s.id = "spotify-player-sdk";
        s.src = "https://sdk.scdn.co/spotify-player.js";
        s.async = true;
        document.body.appendChild(s);
    }
}

export function useSpotifyPlayer() {
    const [tokens, setTokens] = useState<TokenSet | null>(() =>
        getStoredTokens()
    );
    const [deviceId, setDeviceId] = useState<string | null>(null);
    const playerRef = useRef<any>(null);

    // Charger le SDK tout de suite (avec callback défini)
    useEffect(() => {
        ensureSpotifySDKLoaded();
    }, []);

    // Refresh auto du token
    useEffect(() => {
        if (!tokens) return;
        const ms = Math.max(10_000, tokens.expires_at - Date.now() - 60_000);
        const id = setTimeout(async () => {
            try {
                const t = await refreshAccessToken(tokens);
                setTokens(t);
            } catch (e) {
                console.error(e);
            }
        }, ms);
        return () => clearTimeout(id);
    }, [tokens]);

    // Init player quand SDK prêt + token dispo
    useEffect(() => {
        if (!tokens) return;
        let cancelled = false;

        (async () => {
            await sdkReadyPromise;
            if (cancelled || playerRef.current) return;

            const player = new window.Spotify.Player({
                name: "Zazam✨",
                getOAuthToken: (cb: (t: string) => void) => cb(tokens.access_token),
                volume: 0.8,
            });

            player.addListener("ready", ({ device_id }: any) =>
                setDeviceId(device_id)
            );
            player.addListener("not_ready", ({ device_id }: any) => {
                if (deviceId === device_id) setDeviceId(null);
            });

            await player.connect();
            playerRef.current = player;
        })();

        return () => {
            cancelled = true;
        };
    }, [tokens]);

    async function activateAudio() {
        await playerRef.current?.activateElement?.();
    }

    async function transferHere(play = true) {
        if (!tokens || !deviceId) return;
        await fetch("https://api.spotify.com/v1/me/player", {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${tokens.access_token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ device_ids: [deviceId], play }),
        });
    }

    async function playUris(uris: string[]) {
        if (!tokens || !deviceId) return;
        await fetch(
            `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${tokens.access_token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ uris }),
            }
        );
    }

    const controls = {
        pause: () => playerRef.current?.pause(),
        resume: () => playerRef.current?.resume(),
        next: () => playerRef.current?.nextTrack(),
        prev: () => playerRef.current?.previousTrack(),
        seek: (ms: number) => playerRef.current?.seek(ms),
    };

    return {
        tokens,
        setTokens,
        deviceId,
        activateAudio,
        transferHere,
        playUris,
        controls,
    };
}
