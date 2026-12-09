import { useEffect, useState } from 'react';
import { extractPrimaryArtistName } from './radiofyLogic';

const artCache = new Map<string, string | null>();
const failedAt = new Map<string, number>();
const listeners = new Map<string, Set<() => void>>();
const queue: string[] = [];
const queuedSet = new Set<string>();
let activeRequests = 0;
const MAX_CONCURRENT = 8;
const RETRY_COOLDOWN_MS = 15_000;

function normalizeKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function notifyKey(key: string): void {
  const subs = listeners.get(key);
  if (!subs) return;
  for (const cb of subs) cb();
}

/**
 * Seeds a verified artist portrait URL into the shared client cache so Sidebar,
 * Home cards, and Playlist rows display the same portrait immediately without re-fetching.
 */
export function seedArtistArtwork(artistName?: string | null, url?: string | null): void {
  if (!artistName || !url || !url.startsWith('https://')) return;
  const clean = extractPrimaryArtistName(artistName).trim();
  const key = normalizeKey(clean);
  if (!key) return;
  if (artCache.get(key) === url) return;
  artCache.set(key, url);
  failedAt.delete(key);
  notifyKey(key);
}

function pumpQueue(): void {
  while (activeRequests < MAX_CONCURRENT && queue.length > 0) {
    const rawName = queue.shift()!;
    const key = normalizeKey(rawName);
    queuedSet.delete(key);
    if (artCache.has(key)) continue;

    activeRequests += 1;
    fetch(`/api/radiofy/artist-art?name=${encodeURIComponent(rawName)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data: { artworkUrl?: string | null } | null) => {
        const url =
          data && typeof data.artworkUrl === 'string' && data.artworkUrl.startsWith('https://')
            ? data.artworkUrl
            : null;
        if (url) {
          artCache.set(key, url);
          failedAt.delete(key);
          notifyKey(key);
        } else {
          // Allow retry later if upstream artwork API was temporarily rate-limited
          failedAt.set(key, Date.now());
        }
      })
      .catch(() => {
        // Do not permanently poison cache on transient network errors
        failedAt.set(key, Date.now());
      })
      .finally(() => {
        activeRequests -= 1;
        pumpQueue();
      });
  }
}

export function useArtistArtwork(artistName?: string): string | null {
  const clean = artistName ? extractPrimaryArtistName(artistName).trim() : '';
  const key = clean ? normalizeKey(clean) : '';

  const [, setTick] = useState(0);

  useEffect(() => {
    if (!key || !clean) return;
    // Skip generic station/broadcast labels
    if (
      /\b(radio|fm|am|live|broadcast|akashvani|air|hits|retro|bollywood|classic)\b/i.test(clean) &&
      clean.split(/\s+/).length >= 3
    ) {
      return;
    }

    let subs = listeners.get(key);
    if (!subs) {
      subs = new Set();
      listeners.set(key, subs);
    }
    const onUpdate = () => setTick((n) => n + 1);
    subs.add(onUpdate);

    const lastFail = failedAt.get(key) ?? 0;
    const canAttempt = !artCache.has(key) && Date.now() - lastFail > RETRY_COOLDOWN_MS;
    if (canAttempt && !queuedSet.has(key)) {
      queuedSet.add(key);
      queue.push(clean);
      pumpQueue();
    }

    return () => {
      subs?.delete(onUpdate);
      if (subs && subs.size === 0) {
        listeners.delete(key);
      }
    };
  }, [key, clean]);

  if (!key) return null;
  return artCache.get(key) ?? null;
}
