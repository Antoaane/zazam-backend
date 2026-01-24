// src/views/pages/LikedSplitterPage.tsx
import { useEffect, useState } from 'react';
import { fetchSavedTracksInRange } from '@/features/library/services/liked.api';
import {
  addUrisOneByOne,
  findOrCreatePlaylistByName,
  getPlaylistEntriesChrono,
  getAllMyPlaylists,
  type PlaylistEntry,
} from '@/features/library/services/playlists.api';

// Fenêtre temporelle (UTC, inclusive)
const START_ISO = '2024-08-13T00:00:00Z';
const END_ISO = '2025-08-27T23:59:59Z';

// Playlists cibles (version test)
const TARGET_2024 = '2024';
const TARGET_2025 = '2025';

type LogItem = { ts: string; msg: string };

export default function LikedSplitterPage() {
  const [dryRun, setDryRun] = useState(true);
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [counts, setCounts] = useState({
    candidates2024: 0,
    candidates2025: 0,
    present2024: 0,
    present2025: 0,
    added2024: 0,
    added2025: 0,
  });

  // Contenu actuel des playlists cibles (ordre chronologique)
  const [current2024, setCurrent2024] = useState<PlaylistEntry[]>([]);
  const [current2025, setCurrent2025] = useState<PlaylistEntry[]>([]);

  // Aperçu (dry-run)
  const [preview2024, setPreview2024] = useState<string[]>([]);
  const [preview2025, setPreview2025] = useState<string[]>([]);

  // Progress bars
  const [progress2024, setProgress2024] = useState(0);
  const [progress2025, setProgress2025] = useState(0);

  function log(msg: string) {
    setLogs((prev) => [{ ts: new Date().toLocaleTimeString(), msg }, ...prev].slice(0, 20));
  }

  // 🔹 Fetch initial: lire le contenu des playlists cibles si elles existent
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        log('Chargement initial des playlists cibles…');
        const all = await getAllMyPlaylists();

        const p2024 = all.find((p) => p.name === TARGET_2024);
        const p2025 = all.find((p) => p.name === TARGET_2025);

        if (p2024 && current2024.length === 0) {
          log(`Lecture initiale : "${TARGET_2024}"`);
          const entries = await getPlaylistEntriesChrono(p2024.id);
          if (!cancelled) setCurrent2024(entries);
        } else if (!p2024) {
          log(`Playlist "${TARGET_2024}" introuvable (pas encore créée).`);
        }

        if (p2025 && current2025.length === 0) {
          log(`Lecture initiale : "${TARGET_2025}"`);
          const entries = await getPlaylistEntriesChrono(p2025.id);
          if (!cancelled) setCurrent2025(entries);
        } else if (!p2025) {
          log(`Playlist "${TARGET_2025}" introuvable (pas encore créée).`);
        }
      } catch (e: any) {
        console.error(e);
        log(`Erreur initiale: ${e?.message || e}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run() {
    try {
      setStatus('running');
      setCounts({
        candidates2024: 0,
        candidates2025: 0,
        present2024: 0,
        present2025: 0,
        added2024: 0,
        added2025: 0,
      });
      setPreview2024([]);
      setPreview2025([]);
      setProgress2024(0);
      setProgress2025(0);
      log('Lecture des Titres likés…');

      // 1) saved tracks dans la fenêtre (triés ASC)
      const saved = await fetchSavedTracksInRange(START_ISO, END_ISO);
      const t2024 = saved.filter((t) => new Date(t.added_at).getUTCFullYear() === 2024);
      const t2025 = saved.filter((t) => new Date(t.added_at).getUTCFullYear() === 2025);

      setCounts((c) => ({ ...c, candidates2024: t2024.length, candidates2025: t2025.length }));
      log(`Candidats: 2024=${t2024.length} | 2025=${t2025.length}`);

      // 2) playlists cibles (création si besoin)
      log(`Résolution des playlists cibles "${TARGET_2024}" et "${TARGET_2025}"…`);
      const p2024 = await findOrCreatePlaylistByName(TARGET_2024, false);
      const p2025 = await findOrCreatePlaylistByName(TARGET_2025, false);

      // 3) lire le contenu actuel (ordre chrono) et construire les sets d'URIs
      log('Lecture du contenu actuel des cibles (ordre chronologique)…');
      const [entries2024, entries2025] = await Promise.all([
        getPlaylistEntriesChrono(p2024.id),
        getPlaylistEntriesChrono(p2025.id),
      ]);
      setCurrent2024(entries2024);
      setCurrent2025(entries2025);

      const set2024 = new Set(entries2024.map((e) => e.uri));
      const set2025 = new Set(entries2025.map((e) => e.uri));

      // 4) filtrer les nouvelles URIs (ordre ASC préservé)
      const new2024 = t2024.map((x) => x.uri).filter((u) => !set2024.has(u));
      const new2025 = t2025.map((x) => x.uri).filter((u) => !set2025.has(u));
      setPreview2024(new2024);
      setPreview2025(new2025);

      setCounts((c) => ({
        ...c,
        present2024: t2024.length - new2024.length,
        present2025: t2025.length - new2025.length,
      }));

      // 5) écriture (1 par 1, 1s d'écart), en respectant l'ordre
      if (dryRun) {
        log(
          `[Dry-run] Rien n’est écrit. 2024: ${new2024.length} à ajouter | 2025: ${new2025.length} à ajouter`
        );
      } else {
        if (new2024.length) {
          setProgress2024(0);
          log(`Écriture ${TARGET_2024} (${new2024.length})…`);
          const added = await addUrisOneByOne(p2024.id, new2024, 1000, (done, total) => {
            setProgress2024(Math.round((done / total) * 100));
            setCounts((c) => ({ ...c, added2024: done }));
          });
          log(`OK ${TARGET_2024}: ${added} ajoutés`);
        } else {
          log(`${TARGET_2024}: rien à ajouter`);
          setProgress2024(100);
        }

        if (new2025.length) {
          setProgress2025(0);
          log(`Écriture ${TARGET_2025} (${new2025.length})…`);
          const added = await addUrisOneByOne(p2025.id, new2025, 1000, (done, total) => {
            setProgress2025(Math.round((done / total) * 100));
            setCounts((c) => ({ ...c, added2025: done }));
          });
          log(`OK ${TARGET_2025}: ${added} ajoutés`);
        } else {
          log(`${TARGET_2025}: rien à ajouter`);
          setProgress2025(100);
        }
      }

      setStatus('done');
      log('Terminé ✅');
    } catch (e: any) {
      console.error(e);
      setStatus('error');
      log(`Erreur: ${e?.message || e}`);
      if (String(e?.message || e).includes('403')) {
        log(
          'Scopes insuffisants ? Ajoute "user-library-read", "playlist-read-private", "playlist-modify-private".'
        );
      }
    }
  }

  const running = status === 'running';

  return (
    <div>
      <h2>Liked Splitter</h2>

      {/* Actions */}
      <div className="flex items-center gap-3 mb-3">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            className="toggle toggle-primary"
            checked={dryRun}
            onChange={(e) => setDryRun(e.target.checked)}
          />
          <span className="text-sm opacity-80">Dry-run</span>
        </label>

        <button
          className={`btn ${running ? 'btn-neutral' : 'btn-primary'}`}
          disabled={running}
          onClick={run}
          aria-busy={running}
        >
          {running && (
            <span className="loading loading-spinner loading-sm mr-2" aria-hidden="true" />
          )}
          {running ? 'En cours…' : 'Analyser & synchroniser'}
        </button>
      </div>

      <p className="mt-3 opacity-80">
        Fenêtre: <b>{START_ISO}</b> → <b>{END_ISO}</b> (UTC, inclusif)
      </p>

      {/* Compteurs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xl">
        <div className="card bg-base-100 shadow-sm p-4">
          <h3 className="font-semibold">{TARGET_2024}</h3>
          <p>
            Candidats: <b>{counts.candidates2024}</b>
          </p>
          <p>
            Déjà présents: <b>{counts.present2024}</b>
          </p>
          <p>
            Ajoutés: <b>{counts.added2024}</b>
          </p>
        </div>
        <div className="card bg-base-100 shadow-sm p-4">
          <h3 className="font-semibold">{TARGET_2025}</h3>
          <p>
            Candidats: <b>{counts.candidates2025}</b>
          </p>
          <p>
            Déjà présents: <b>{counts.present2025}</b>
          </p>
          <p>
            Ajoutés: <b>{counts.added2025}</b>
          </p>
        </div>
      </div>

      {/* Progress bars */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
        <div>
          <label className="text-sm opacity-80">{TARGET_2024}</label>
          <progress
            className="progress progress-primary w-full"
            value={progress2024}
            max={100}
          ></progress>
        </div>
        <div>
          <label className="text-sm opacity-80">{TARGET_2025}</label>
          <progress
            className="progress progress-primary w-full"
            value={progress2025}
            max={100}
          ></progress>
        </div>
      </div>

      {/* Contenu actuel des playlists cibles (ordre chronologique) */}
      <h3 className="mt-6">Contenu actuel</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 2024 */}
        <div>
          <h4 className="font-medium">{TARGET_2024}</h4>
          <ol className="mt-2 max-h-80 overflow-auto list-none pl-0">
            {current2024.map((e) => (
              <li
                key={`${e.uri}-${e.added_at}`}
                className="mb-2 flex items-center gap-3"
              >
                <img
                  src={e.image ?? '/default-cover.png'}
                  alt=""
                  width={40}
                  height={40}
                  className="rounded object-cover"
                  loading="lazy"
                />
                <div>
                  <div>
                    <b>{e.name}</b> — {e.artists.join(', ')}
                  </div>
                  <div className="text-xs opacity-65">
                    {new Date(e.added_at).toLocaleDateString()}
                  </div>
                </div>
              </li>
            ))}
            {!current2024.length && (
              <li className="opacity-60">— vide ou inexistante —</li>
            )}
          </ol>
        </div>

        {/* 2025 */}
        <div>
          <h4 className="font-medium">{TARGET_2025}</h4>
          <ol className="mt-2 max-h-80 overflow-auto list-none pl-0">
            {current2025.map((e) => (
              <li
                key={`${e.uri}-${e.added_at}`}
                className="mb-2 flex items-center gap-3"
              >
                <img
                  src={e.image ?? '/default-cover.png'}
                  alt=""
                  width={40}
                  height={40}
                  className="rounded object-cover"
                  loading="lazy"
                />
                <div>
                  <div>
                    <b>{e.name}</b> — {e.artists.join(', ')}
                  </div>
                  <div className="text-xs opacity-65">
                    {new Date(e.added_at).toLocaleDateString()}
                  </div>
                </div>
              </li>
            ))}
            {!current2025.length && (
              <li className="opacity-60">— vide ou inexistante —</li>
            )}
          </ol>
        </div>
      </div>

      {/* Aperçu des ajouts si dry-run */}
      {dryRun && (preview2024.length || preview2025.length) && (
        <>
          <h3 className="mt-6">Aperçu des ajouts (dry-run)</h3>
          <p className="opacity-80">Ordre d’insertion conservé (append en fin de playlist).</p>

          <details className="mb-2">
            <summary>
              {TARGET_2024} — {preview2024.length} titres
            </summary>
            <pre className="whitespace-pre-wrap">{preview2024.join('\n')}</pre>
          </details>

          <details>
            <summary>
              {TARGET_2025} — {preview2025.length} titres
            </summary>
            <pre className="whitespace-pre-wrap">{preview2025.join('\n')}</pre>
          </details>
        </>
      )}

      {/* Logs */}
      <h3 className="mt-4">Logs</h3>
      <ul className="font-mono text-sm leading-tight">
        {logs.map((l, i) => (
          <li key={i}>
            [{l.ts}] {l.msg}
          </li>
        ))}
      </ul>
    </div>
  );
}
