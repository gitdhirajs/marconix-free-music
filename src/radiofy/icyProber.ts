import { createInitialSeedStations, GENRE_MAP } from './catalogSeed';
import { resolveCountryQuery, WORLD_COUNTRIES } from './countries';
import {
  getArtistGenreHint,
  getLocationProfile,
  LocationChartArtist,
  LocationChartsResponse,
} from './locationCharts';
import {
  canonicalizeArtistName,
  extractPrimaryArtistName,
  isDedicatedArtistStationName,
  isValidArtistName,
  normalizeTextKey,
  parseIcyStreamTitle,
  scoreStationForArtist,
} from './radiofyLogic';
import {
  ArtistSongTrack,
  ArtistTracksApiResponse,
  RadiofyGenreId,
  RadiofyStation,
} from './types';

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://all.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
] as const;

const MAX_TRACKER_STATIONS = 1800;

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

interface ResolvedSongMeta {
  artist: string | null;
  artworkUrl?: string;
}

const songMetaCache = new Map<string, ResolvedSongMeta>();
const artistArtworkCache = new Map<string, string | null>();
const artistArtworkInFlight = new Map<string, Promise<string | null>>();

const RECOGNIZED_ORIGINAL_SINGERS = new Set([
  'kishore kumar',
  'mohammed rafi',
  'lata mangeshkar',
  'asha bhosle',
  'mukesh',
  'hemlata',
  'kumar sanu',
  'alka yagnik',
  'udit narayan',
  'sonu nigam',
  'shreya ghoshal',
  'arijit singh',
  'jagjit singh',
  'rahat fateh ali khan',
  'nusrat fateh ali khan',
  'atif aslam',
  'sunidhi chauhan',
  'kavita krishnamurthy',
  'abhijeet',
  's p balasubrahmanyam',
  'a r rahman',
  'kk',
  'mohit chauhan',
  'diljit dosanjh',
  'ap dhillon',
  'sidhu moose wala',
  'manna dey',
  'talat mahmood',
  'mahendra kapoor',
  'suresh wadkar',
  'sadhana sargam',
  'anuradha paudwal',
  'pankaj udhas',
  'jubin nautiyal',
  'neha kakkar',
  'b praak',
  'pritam',
  'shaan',
  'armaan malik',
  'darshan raval',
  'taylor swift',
  'bts',
  'blackpink',
  'drake',
  'the weeknd',
  'ed sheeran',
  'coldplay',
  'queen',
  'adele',
  'bad bunny',
  'burna boy',
  'wizkid',
  'bob marley',
  'daft punk',
  'miles davis',
  'stevie wonder',
  'michael jackson',
  'whitney houston',
  'madonna',
  'bruce springsteen',
  'fleetwood mac',
  'pink floyd',
  'led zeppelin',
  'the beatles',
  'beyonce',
  'kendrick lamar',
  'dua lipa',
  'billie eilish',
  'bruno mars',
  'shakira',
  'calvin harris',
]);

function upgradeItunesArtwork(rawUrl?: string): string | undefined {
  if (!rawUrl || !rawUrl.startsWith('https://')) return undefined;
  return rawUrl.replace(/\/\d+x\d+bb\./i, '/300x300bb.');
}

function titleTokenSimilarity(queryTitle: string, candidateTrack: string): number {
  const qTokens = normalizeTextKey(queryTitle)
    .split(' ')
    .filter((w) => w.length >= 2);
  const cNorm = normalizeTextKey(candidateTrack);
  if (qTokens.length === 0 || !cNorm) return 0;
  let hits = 0;
  for (const tok of qTokens) {
    // Allow fuzzy prefix match for transliterated Hindi words (e.g. "akhiyon"/"ankhiyon", "jharokon"/"jharokhon")
    const stem = tok.slice(0, Math.max(3, Math.min(4, tok.length)));
    if (cNorm.includes(tok) || (stem.length >= 3 && cNorm.includes(stem))) {
      hits += 1;
    }
  }
  return hits / qTokens.length;
}

function buildSongMetaCacheKey(
  songTitle: string,
  countryCode: string,
  artistHint?: string,
): { cacheKey: string; storeCountry: string; primaryHint: string; hintNorm: string } | null {
  const norm = normalizeTextKey(songTitle);
  if (!norm || norm.length < 4) return null;
  if (/\b(top\s+\d+|vol\.?\s*\d+|hits\s+of|nonstop|medley|jukebox|broadcast|classic\s+film)\b/i.test(songTitle)) {
    return null;
  }

  const primaryHint = artistHint ? extractPrimaryArtistName(artistHint).trim() : '';
  const hintNorm = primaryHint ? normalizeTextKey(primaryHint) : '';
  const storeCountry =
    countryCode === 'IN' ||
    countryCode === 'PK' ||
    countryCode === 'AE' ||
    (primaryHint &&
      /\b(kumar|rafi|lata|asha|mukesh|arijit|shreya|sonu|udit|sanu|alka|jagjit|rahat|nusrat|diljit|dhillon|moose|rahman|hemlata|manna|pritam|jubin|neha|shaan|atif|tiwari|mithoon)\b/i.test(
        primaryHint,
      ))
      ? 'IN'
      : 'US';
  return {
    cacheKey: `${storeCountry}:${norm}:${hintNorm}`,
    storeCountry,
    primaryHint,
    hintNorm,
  };
}

function peekSongMetadataCache(
  songTitle: string,
  countryCode: string,
  artistHint?: string,
): ResolvedSongMeta | undefined {
  const meta = buildSongMetaCacheKey(songTitle, countryCode, artistHint);
  if (!meta) return undefined;
  return songMetaCache.get(meta.cacheKey);
}

function peekArtistArtworkCache(artistName: string): string | undefined {
  const clean = extractPrimaryArtistName(artistName).trim();
  const key = normalizeTextKey(clean);
  if (!key || key.length < 2) return undefined;
  return artistArtworkCache.get(key) ?? undefined;
}

/**
 * Resolves the real original singer (and album artwork) of a song title when a multi-artist
 * live radio stream sends only the song title without an artist tag (e.g.
 * "Akhiyon Ke Jharokon Se" -> "Hemlata", "Dheere Dheere Pyar Ko" -> "Alka Yagnik & Kumar Sanu").
 */
async function resolveSongMetadata(
  songTitle: string,
  countryCode: string,
  artistHint?: string,
): Promise<ResolvedSongMeta> {
  const meta = buildSongMetaCacheKey(songTitle, countryCode, artistHint);
  if (!meta) return { artist: null };
  const { cacheKey, storeCountry, primaryHint, hintNorm } = meta;
  if (songMetaCache.has(cacheKey)) {
    return songMetaCache.get(cacheKey)!;
  }

  try {
    const searchTerm = primaryHint ? `${songTitle} ${primaryHint}` : songTitle;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      searchTerm,
    )}&country=${storeCountry}&media=music&entity=song&limit=8`;
    const resp = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(1800),
    });
    if (!resp.ok) {
      return { artist: null };
    }
    const data = (await resp.json()) as {
      results?: Array<{
        artistName?: string;
        trackName?: string;
        collectionName?: string;
        artworkUrl100?: string;
      }>;
    };
    const results = Array.isArray(data.results) ? data.results : [];

    // Pick best-matching original recording (prefer exact song title + matching singer over covers)
    let bestArtist: string | null = null;
    let bestArt: string | undefined;
    let bestScore = 0;
    for (const row of results) {
      const trackName = String(row.trackName || '');
      const artistName = canonicalizeArtistName(String(row.artistName || ''));
      const collectionName = String(row.collectionName || '');
      if (!trackName || !artistName) continue;
      const sim = titleTokenSimilarity(songTitle, trackName);
      if (sim < 0.6) continue;

      const combinedMeta = `${trackName} ${artistName} ${collectionName}`;
      const isDerivative =
        /\b(remix|lofi|lo-fi|jhankar|karaoke|cover|tribute|instrumental|unplugged|piano\s+version|guitar\s+version|flute\s+version|saxophone|dj\s+mix)\b/i.test(
          combinedMeta,
        );
      const isSoundtrack = /\b(original\s+motion\s+picture|soundtrack|from\s+")/i.test(combinedMeta);

      const artistParts = artistName
        .split(/\s*(?:,|&|\band\b|\bfeat\.?\b|\bft\.?\b)\s*/i)
        .map((p) => normalizeTextKey(p))
        .filter(Boolean);
      const hasRecognizedSinger = artistParts.some((p) => RECOGNIZED_ORIGINAL_SINGERS.has(p));
      const matchesHint =
        Boolean(hintNorm) &&
        artistParts.some((p) => p === hintNorm || p.includes(hintNorm) || hintNorm.includes(p));

      const score =
        sim * 100 +
        (matchesHint ? 42 : 0) +
        (hasRecognizedSinger ? 24 : 0) +
        (isSoundtrack ? 10 : 0) -
        (isDerivative ? 35 : 0);

      if (score > bestScore) {
        bestScore = score;
        bestArtist = artistName;
        bestArt = upgradeItunesArtwork(row.artworkUrl100);
      }
    }

    const resolved: ResolvedSongMeta = { artist: bestArtist, artworkUrl: bestArt };
    if (songMetaCache.size > 800) {
      const firstKey = songMetaCache.keys().next().value;
      if (firstKey) songMetaCache.delete(firstKey);
    }
    songMetaCache.set(cacheKey, resolved);
    return resolved;
  } catch {
    return { artist: null };
  }
}

/**
 * Resolves a real high-resolution album/artist artwork URL from iTunes Search API
 * for any singer or band name, cached in memory so each artist is queried at most once.
 */
export async function resolveArtistArtwork(artistName: string): Promise<string | null> {
  const clean = extractPrimaryArtistName(artistName).trim();
  const key = normalizeTextKey(clean);
  if (!key || key.length < 2) return null;

  if (artistArtworkCache.has(key)) {
    return artistArtworkCache.get(key) ?? null;
  }
  const existing = artistArtworkInFlight.get(key);
  if (existing) return existing;

  const task = (async () => {
    try {
      // 1. Try Deezer exact artist search first (fast, high-res artist portraits, zero cloud rate limit)
      try {
        const dzResp = await fetch(
          `https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=5`,
          {
            headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(3000),
          },
        );
        if (dzResp.ok) {
          const dzJson = (await dzResp.json()) as {
            data?: Array<{
              name?: string;
              picture_big?: string;
              picture_medium?: string;
              picture_xl?: string;
            }>;
          };
          const dzList = Array.isArray(dzJson.data) ? dzJson.data : [];
          const dzMatch = dzList.find((a) => {
            const normA = normalizeTextKey(String(a.name || ''));
            return normA === key || normA.includes(key) || key.includes(normA);
          });
          const dzPic = dzMatch?.picture_big || dzMatch?.picture_medium || dzMatch?.picture_xl;
          if (dzPic && dzPic.startsWith('https://')) {
            if (artistArtworkCache.size > 1000) {
              const firstKey = artistArtworkCache.keys().next().value;
              if (firstKey) artistArtworkCache.delete(firstKey);
            }
            artistArtworkCache.set(key, dzPic);
            return dzPic;
          }
        }
      } catch {
        // Fall through to iTunes
      }

      // 2. Fallback to iTunes Search API
      const isIndianHint =
        /\b(kumar|rafi|lata|asha|mukesh|arijit|shreya|sonu|udit|sanu|alka|jagjit|rahat|nusrat|diljit|dhillon|moose|rahman|hemlata|manna|pritam|jubin|neha|shaan|atif|darshan|armaan|ravi\s+shankar|zakir|hariharan|balasubrahmanyam)\b/i.test(
          clean,
        );
      const storeCountry = isIndianHint ? 'IN' : 'US';
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
        clean,
      )}&country=${storeCountry}&media=music&entity=song&limit=6`;
      const resp = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(2800),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        results?: Array<{ artistName?: string; artworkUrl100?: string }>;
      };
      const results = Array.isArray(data.results) ? data.results : [];
      const preferred =
        results.find((r) => {
          const a = normalizeTextKey(String(r.artistName || ''));
          return a === key || a.includes(key) || key.includes(a);
        }) || results[0];

      const artUrl = upgradeItunesArtwork(preferred?.artworkUrl100) || null;
      if (artUrl) {
        if (artistArtworkCache.size > 1000) {
          const firstKey = artistArtworkCache.keys().next().value;
          if (firstKey) artistArtworkCache.delete(firstKey);
        }
        artistArtworkCache.set(key, artUrl);
      }
      return artUrl;
    } catch {
      return null;
    }
  })().finally(() => {
    artistArtworkInFlight.delete(key);
  });

  artistArtworkInFlight.set(key, task);
  return task;
}

interface RawRadioBrowserStation {
  stationuuid?: string;
  name?: string;
  url_resolved?: string;
  url?: string;
  country?: string;
  countrycode?: string;
  state?: string;
  tags?: string;
  bitrate?: number;
  codec?: string;
  lastcheckok?: number;
  clickcount?: number;
}

export function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Lightweight real-time Icecast/Shoutcast ICY metadata reader.
 * Sends `Icy-MetaData: 1`, reads `icy-metaint`, skips exactly `metaint` audio bytes,
 * parses the `StreamTitle='Artist - Song';` block, and immediately aborts the connection.
 */
export async function probeIcyStreamTitle(
  streamUrl: string,
  timeoutMs = 3800,
): Promise<string | null> {
  if (!isSafePublicHttpsUrl(streamUrl)) return null;
  if (/\.m3u8(\?|$)/i.test(streamUrl)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(streamUrl, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        'Icy-MetaData': '1',
        Accept: '*/*',
      },
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!resp.ok || !resp.body) {
      return null;
    }

    const metaintHeader = resp.headers.get('icy-metaint');
    const metaint = metaintHeader ? Number.parseInt(metaintHeader, 10) : 0;
    if (!Number.isFinite(metaint) || metaint <= 0 || metaint > 262144) {
      controller.abort();
      return null;
    }

    const reader = resp.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    // Need metaint + 1 (length byte) + up to 4080 metadata bytes
    const maxBytesNeeded = metaint + 1 + 4080;

    try {
      while (totalBytes < maxBytesNeeded) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        totalBytes += value.byteLength;

        if (totalBytes >= metaint + 1) {
          const combined = concatBytes(chunks, totalBytes);
          const metaLen = combined[metaint] * 16;
          if (metaLen === 0) {
            return null;
          }
          if (combined.byteLength >= metaint + 1 + metaLen) {
            const metaSlice = combined.subarray(metaint + 1, metaint + 1 + metaLen);
            const metaText = new TextDecoder('utf-8', { fatal: false }).decode(metaSlice);
            const match = metaText.match(/StreamTitle='([^']*?)';/i);
            return match?.[1]?.trim() || null;
          }
        }
      }
    } finally {
      controller.abort();
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function concatBytes(chunks: Uint8Array[], totalLength: number): Uint8Array {
  if (chunks.length === 1) return chunks[0];
  const out = new Uint8Array(totalLength);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

function inferGenreFromTags(name: string, tags: string): RadiofyGenreId {
  const hay = normalizeTextKey(`${name} ${tags}`);
  if (
    hay.includes('kishore') ||
    hay.includes('rafi') ||
    hay.includes('lata') ||
    hay.includes('mukesh') ||
    hay.includes('retro') ||
    hay.includes('evergreen') ||
    hay.includes('old hindi')
  ) {
    return 'bollywood-retro';
  }
  if (hay.includes('punjabi') || hay.includes('ghazal') || hay.includes('sufi') || hay.includes('bhangra')) {
    return 'punjabi-sufi';
  }
  if (hay.includes('bollywood') || hay.includes('hindi') || hay.includes('arijit') || hay.includes('desi')) {
    return 'hindi-hits';
  }
  if (hay.includes('kpop') || hay.includes('k pop') || hay.includes('jpop') || hay.includes('j pop') || hay.includes('anime')) {
    return 'kpop-jpop';
  }
  if (hay.includes('hip hop') || hay.includes('hiphop') || hay.includes('rap') || hay.includes('rnb') || hay.includes('r b')) {
    return 'hiphop-rnb';
  }
  if (hay.includes('salsa') || hay.includes('latin') || hay.includes('reggaeton') || hay.includes('bossa')) {
    return 'latin-reggaeton';
  }
  if (hay.includes('afrobeat') || hay.includes('reggae') || hay.includes('dancehall') || hay.includes('world')) {
    return 'afrobeats-world';
  }
  if (hay.includes('edm') || hay.includes('dance') || hay.includes('electronic') || hay.includes('house') || hay.includes('techno')) {
    return 'electronic-dance';
  }
  if (hay.includes('top 40') || hay.includes('charts') || hay.includes('hit music')) {
    return 'pop-hits';
  }
  if (hay.includes('jazz') || hay.includes('swing')) {
    return 'jazz-lounge';
  }
  if (hay.includes('classic rock') || hay.includes('rock') || hay.includes('metal')) {
    return 'classic-rock';
  }
  if (hay.includes('classical') || hay.includes('symphony') || hay.includes('raga') || hay.includes('carnatic')) {
    return 'classical';
  }
  if (hay.includes('indie') || hay.includes('alternative')) {
    return 'indie-alt';
  }
  if (hay.includes('chill') || hay.includes('lofi') || hay.includes('lo fi') || hay.includes('ambient')) {
    return 'lofi-chill';
  }
  return 'pop-80s';
}

function sanitizeDiscoveredStation(
  raw: RawRadioBrowserStation,
  queryHint?: string,
): RadiofyStation | null {
  const streamUrl = String(raw.url_resolved || raw.url || '').trim();
  if (!isSafePublicHttpsUrl(streamUrl)) return null;
  const lower = streamUrl.toLowerCase();
  if (lower.endsWith('.pls') || lower.endsWith('.m3u') || lower.includes('somafm.com/')) {
    return null;
  }
  const name = String(raw.name || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
  if (!name) return null;

  const rawTags = String(raw.tags || '');
  const tags = rawTags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

  const genreId = inferGenreFromTags(name, `${rawTags} ${queryHint || ''}`);
  const genreMeta = GENRE_MAP[genreId];
  const featuredArtists: string[] = [];
  const cleanHint = queryHint
    ? canonicalizeArtistName(
        queryHint
          .trim()
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' '),
      )
    : '';
  const isDedicatedName = Boolean(
    cleanHint && isValidArtistName(cleanHint) && isDedicatedArtistStationName(name, cleanHint),
  );
  if (isDedicatedName && cleanHint) {
    featuredArtists.push(cleanHint);
  }

  const clickCount = Math.max(0, Number(raw.clickcount) || 0);
  return {
    id: `rb-${String(raw.stationuuid || name).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36)}`,
    name,
    streamUrl,
    country: String(raw.country || 'International').trim().slice(0, 32),
    countryCode: String(raw.countrycode || 'INT').toUpperCase().slice(0, 3),
    city: String(raw.state || raw.country || 'Global').trim().slice(0, 32),
    genreId,
    tags: tags.length > 0 ? tags : [genreMeta.shortLabel],
    featuredArtists,
    bitrate: Number(raw.bitrate) || 128,
    codec: String(raw.codec || 'MP3').toUpperCase().slice(0, 10),
    listenersScore: Math.min(96, Math.max(60, Math.round(Math.log10(clickCount + 10) * 24))),
    clickCount,
    isDedicatedArtist: isDedicatedName,
    accentColor: genreMeta.gradientFrom,
    coverKey: genreMeta.coverKey,
    nowPlaying: {
      title: `${name} Live Broadcast`,
      artist: isDedicatedName && featuredArtists[0] ? featuredArtists[0] : '',
      source: 'directory-live',
      updatedAt: Date.now(),
    },
    recentTracks: [],
    isDiscovered: true,
  };
}

/**
 * Returns the dedicated single artist ONLY if the station itself is explicitly named
 * as a dedicated artist radio (e.g. "Kishore Kumar Hits Radio" -> "Kishore Kumar",
 * "Exclusively Drake" -> "Drake"). Rejects unrelated local stations like "Drake Hall Memphis".
 */
function getDedicatedStationArtist(st: RadiofyStation): string | null {
  const first = st.featuredArtists[0];
  if (!first) return null;
  if (isDedicatedArtistStationName(st.name, first)) {
    return canonicalizeArtistName(first);
  }
  return null;
}

/**
 * In-memory real-time radio song tracker for MarconiX.
 * Maintains the live station catalog like a live queryable database, polls ICY `StreamTitle`
 * tags concurrently, resolves true singers when streams omit artist tags, tracks rolling song
 * history per station, and powers background artist-pool discovery.
 */
export class RadiofyLiveTracker {
  private stations: Map<string, RadiofyStation> = new Map();
  private lastScannedAt = 0;
  private scanningPromise: Promise<void> | null = null;
  private scanRotationCursor = 0;
  private worldwideDiscoveryStartedAt = 0;
  private worldwideDiscoveryPromise: Promise<void> | null = null;
  private artistPoolCooldown = new Map<string, number>();
  private onRegisterRelay?: (stations: ReadonlyArray<{ id: string; streamUrl: string }>) => void;

  constructor(
    onRegisterRelay?: (stations: ReadonlyArray<{ id: string; streamUrl: string }>) => void,
  ) {
    this.onRegisterRelay = onRegisterRelay;
    const seeds = createInitialSeedStations(Date.now());
    for (const st of seeds) {
      this.stations.set(st.id, st);
    }
    this.onRegisterRelay?.(seeds);
  }

  public getSnapshot(): {
    stations: RadiofyStation[];
    lastScannedAt: number;
    icyLiveCount: number;
    totalStations: number;
  } {
    const list = Array.from(this.stations.values());
    const icyLiveCount = list.filter((s) => s.nowPlaying.source === 'icy-live').length;
    return {
      stations: list,
      lastScannedAt: this.lastScannedAt,
      icyLiveCount,
      totalStations: list.length,
    };
  }

  public getStreamUrl(stationId: string): string | undefined {
    return this.stations.get(stationId)?.streamUrl;
  }

  public getStation(stationId: string): RadiofyStation | undefined {
    return this.stations.get(stationId);
  }

  public async ensureFreshScan(maxAgeMs = 75_000): Promise<void> {
    if (Date.now() - this.lastScannedAt < maxAgeMs) return;
    await this.scanNowPlaying();
  }

  private backgroundScanningPromise: Promise<void> | null = null;
  private artworkEnrichInFlight = new Set<string>();

  private enrichStationArtworkInBackground(
    st: RadiofyStation,
    title: string,
    artist: string,
  ): void {
    const key = `${st.id}:${normalizeTextKey(title)}:${normalizeTextKey(artist)}`;
    if (this.artworkEnrichInFlight.has(key)) return;
    this.artworkEnrichInFlight.add(key);

    void (async () => {
      try {
        let artworkUrl: string | undefined;
        if (title) {
          const resolvedSong = await resolveSongMetadata(title, st.countryCode, artist || undefined);
          artworkUrl = resolvedSong.artworkUrl;
        }
        if (!artworkUrl && artist) {
          artworkUrl = (await resolveArtistArtwork(artist)) || undefined;
        }
        // Only patch artwork if the station is still playing this exact song
        if (
          artworkUrl &&
          st.nowPlaying.source === 'icy-live' &&
          normalizeTextKey(st.nowPlaying.title) === normalizeTextKey(title)
        ) {
          st.nowPlaying = {
            ...st.nowPlaying,
            artworkUrl,
          };
        }
      } catch {
        // artwork enrichment is best-effort
      } finally {
        this.artworkEnrichInFlight.delete(key);
      }
    })();
  }

  private async applyIcyTitleToStation(st: RadiofyStation, rawTitle: string, now: number): Promise<void> {
    const parsed = parseIcyStreamTitle(rawTitle, st.name, st.featuredArtists);
    if (!parsed) {
      // If a live station switched from a real song to a station jingle / commercial break,
      // clear the stale finished song immediately so users don't click a track that already ended.
      const cleanRaw = rawTitle.trim();
      if (
        cleanRaw.length >= 3 &&
        st.nowPlaying.source === 'icy-live' &&
        st.nowPlaying.rawStreamTitle &&
        normalizeTextKey(cleanRaw) !== normalizeTextKey(st.nowPlaying.rawStreamTitle)
      ) {
        st.recentTracks = [
          {
            title: st.nowPlaying.title,
            artist: st.nowPlaying.artist,
            heardAt: st.nowPlaying.updatedAt,
          },
          ...st.recentTracks,
        ].slice(0, 10);
        const dedicated = getDedicatedStationArtist(st);
        st.nowPlaying = {
          title: `${st.name} Live Broadcast`,
          artist: dedicated || '',
          rawStreamTitle: cleanRaw,
          artworkUrl: dedicated ? peekArtistArtworkCache(dedicated) : undefined,
          source: 'directory-live',
          updatedAt: now,
        };
      }
      return;
    }

    const title = parsed.title;
    let artist = canonicalizeArtistName(parsed.artist);
    const dedicated = !artist ? getDedicatedStationArtist(st) : null;
    if (!artist && dedicated) {
      artist = dedicated;
    }

    // Fast path (0ms): same song still playing -> refresh timestamp immediately, no blocking HTTP calls
    const titleSame = normalizeTextKey(st.nowPlaying.title) === normalizeTextKey(title);
    if (
      titleSame &&
      st.nowPlaying.source === 'icy-live' &&
      (!artist || normalizeTextKey(st.nowPlaying.artist) === normalizeTextKey(artist))
    ) {
      st.nowPlaying = {
        ...st.nowPlaying,
        rawStreamTitle: parsed.rawStreamTitle,
        updatedAt: now,
      };
      if (!st.nowPlaying.artworkUrl) {
        const cachedArt =
          peekSongMetadataCache(title, st.countryCode, st.nowPlaying.artist)?.artworkUrl ||
          (st.nowPlaying.artist ? peekArtistArtworkCache(st.nowPlaying.artist) : undefined);
        if (cachedArt) {
          st.nowPlaying = { ...st.nowPlaying, artworkUrl: cachedArt };
        } else {
          this.enrichStationArtworkInBackground(st, title, st.nowPlaying.artist);
        }
      }
      return;
    }

    let artworkUrl: string | undefined;
    if (!artist) {
      // Multi-artist station omitted the singer tag -> look up true singer via iTunes Search
      const resolved = await resolveSongMetadata(title, st.countryCode);
      artist = resolved.artist || '';
      artworkUrl = resolved.artworkUrl;
    } else {
      // Artist is already known -> check sync cache first and enrich album art in background
      // so song-change detection is instant (sub-second instead of waiting 2-4s on iTunes)
      const cachedSong = peekSongMetadataCache(title, st.countryCode, artist);
      artworkUrl = cachedSong?.artworkUrl || peekArtistArtworkCache(artist);
    }

    const changed =
      normalizeTextKey(st.nowPlaying.title) !== normalizeTextKey(title) ||
      normalizeTextKey(st.nowPlaying.artist) !== normalizeTextKey(artist);

    if (changed && st.nowPlaying.source === 'icy-live') {
      st.recentTracks = [
        {
          title: st.nowPlaying.title,
          artist: st.nowPlaying.artist,
          heardAt: st.nowPlaying.updatedAt,
        },
        ...st.recentTracks,
      ].slice(0, 10);
    }

    st.nowPlaying = {
      title,
      artist,
      rawStreamTitle: parsed.rawStreamTitle,
      artworkUrl,
      source: 'icy-live',
      updatedAt: now,
    };

    if (!artworkUrl || !peekSongMetadataCache(title, st.countryCode, artist)) {
      this.enrichStationArtworkInBackground(st, title, artist);
    }
  }

  private singleProbeInFlight = new Map<string, Promise<RadiofyStation | null>>();
  private icyMissCount = new Map<string, number>();
  private icyMissCooldownUntil = new Map<string, number>();

  private recordIcyResult(stationId: string, gotTitle: boolean): void {
    if (gotTitle) {
      this.icyMissCount.delete(stationId);
      this.icyMissCooldownUntil.delete(stationId);
      return;
    }
    const misses = (this.icyMissCount.get(stationId) ?? 0) + 1;
    this.icyMissCount.set(stationId, misses);
    if (misses >= 2) {
      // Non-ICY or unreachable stream -> cool down for 12 minutes so live ICY music stations scan 5x faster
      this.icyMissCooldownUntil.set(stationId, Date.now() + 12 * 60_000);
    }
  }

  /**
   * Fast single-station live ICY check used immediately on click and every ~1.5s for the
   * actively playing station so song finishes are caught almost immediately.
   */
  public async probeSingleStation(stationId: string, timeoutMs = 2800): Promise<RadiofyStation | null> {
    const st = this.stations.get(stationId);
    if (!st) return null;
    const existing = this.singleProbeInFlight.get(stationId);
    if (existing) return existing;

    const task = (async () => {
      const rawTitle = await probeIcyStreamTitle(st.streamUrl, timeoutMs);
      this.recordIcyResult(st.id, Boolean(rawTitle));
      if (rawTitle) {
        await this.applyIcyTitleToStation(st, rawTitle, Date.now());
      }
      return st;
    })().finally(() => {
      this.singleProbeInFlight.delete(stationId);
    });

    this.singleProbeInFlight.set(stationId, task);
    return task;
  }

  /**
   * Fast parallel live ICY probe for a specific set of visible stations (e.g. an open
   * Artist Radio, Playlist, or Live Airwaves page) so song changes update quickly.
   */
  public async probeStationsBatch(stationIds: string[]): Promise<RadiofyStation[]> {
    const uniqueIds = Array.from(new Set(stationIds.filter(Boolean))).slice(0, 24);
    if (uniqueIds.length === 0) return [];
    const results = await Promise.all(
      uniqueIds.map((id) => this.probeSingleStation(id, 2600).catch(() => null)),
    );
    return results.filter((st): st is RadiofyStation => Boolean(st));
  }

  /**
   * Fast priority ICY scan: probes ALL currently live ICY stations + curated flagships in
   * parallel batches so finished songs clear quickly across the app.
   */
  public async scanNowPlaying(): Promise<void> {
    if (this.scanningPromise) return this.scanningPromise;

    this.scanningPromise = (async () => {
      const all = Array.from(this.stations.values());
      const now = Date.now();

      // Priority set: every curated station (not on long miss cooldown) + every live ICY station
      const prioritySet = new Map<string, RadiofyStation>();
      for (const s of all) {
        if (s.nowPlaying.source === 'icy-live') {
          prioritySet.set(s.id, s);
        } else if (!s.isDiscovered) {
          const coolUntil = this.icyMissCooldownUntil.get(s.id) ?? 0;
          if (now >= coolUntil) {
            prioritySet.set(s.id, s);
          }
        }
      }

      const targets = Array.from(prioritySet.values());
      const batchSize = 28;
      for (let i = 0; i < targets.length; i += batchSize) {
        const batch = targets.slice(i, i + batchSize);
        await Promise.all(
          batch.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 2900);
            this.recordIcyResult(st.id, Boolean(rawTitle));
            if (rawTitle) {
              await this.applyIcyTitleToStation(st, rawTitle, Date.now());
            } else if (
              st.nowPlaying.source === 'icy-live' &&
              now - st.nowPlaying.updatedAt > 6 * 60_000
            ) {
              // Expire unreachable live songs older than 6 minutes so stale tracks never stick
              const dedicated = getDedicatedStationArtist(st);
              st.nowPlaying = {
                title: `${st.name} Live Broadcast`,
                artist: dedicated || '',
                artworkUrl: dedicated ? peekArtistArtworkCache(dedicated) : undefined,
                source: 'directory-live',
                updatedAt: now,
              };
            }
          }),
        );
      }
      this.lastScannedAt = Date.now();
    })().finally(() => {
      this.scanningPromise = null;
    });

    return this.scanningPromise;
  }

  /**
   * Separate background rotation over remaining discovered worldwide stations so slow
   * global streams never block the fast priority loop while continuously finding live
   * songs (Taylor Swift, Drake, Arijit Singh, etc.) across every continent.
   */
  public async scanBackgroundRotation(): Promise<void> {
    if (this.backgroundScanningPromise) return this.backgroundScanningPromise;

    this.backgroundScanningPromise = (async () => {
      const now = Date.now();
      const discoveredIdle = Array.from(this.stations.values()).filter((s) => {
        if (!s.isDiscovered || s.nowPlaying.source === 'icy-live') return false;
        const coolUntil = this.icyMissCooldownUntil.get(s.id) ?? 0;
        return now >= coolUntil;
      });
      if (discoveredIdle.length === 0) return;

      const sliceSize = 64;
      const slice: RadiofyStation[] = [];
      if (discoveredIdle.length <= sliceSize) {
        slice.push(...discoveredIdle);
      } else {
        for (let i = 0; i < sliceSize; i += 1) {
          slice.push(discoveredIdle[(this.scanRotationCursor + i) % discoveredIdle.length]);
        }
        this.scanRotationCursor = (this.scanRotationCursor + sliceSize) % discoveredIdle.length;
      }

      const batchSize = 24;
      for (let i = 0; i < slice.length; i += batchSize) {
        const batch = slice.slice(i, i + batchSize);
        await Promise.all(
          batch.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 3000);
            this.recordIcyResult(st.id, Boolean(rawTitle));
            if (!rawTitle) return;
            await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          }),
        );
      }
    })().finally(() => {
      this.backgroundScanningPromise = null;
    });

    return this.backgroundScanningPromise;
  }

  /**
   * Background live radio pool expansion for an artist (called automatically when viewing
   * or playing an Artist Radio). Respects a 5-minute cooldown per artist so mirrors stay light.
   */
  public async discoverForArtistPool(artistName: string): Promise<RadiofyStation[]> {
    const clean = canonicalizeArtistName(artistName).trim();
    const key = normalizeTextKey(clean);
    if (!key || key.length < 2) return [];
    const lastAt = this.artistPoolCooldown.get(key) ?? 0;
    if (Date.now() - lastAt < 5 * 60_000) {
      return [];
    }
    this.artistPoolCooldown.set(key, Date.now());

    // First, check if a dedicated 24/7 artist stream exists on Exclusive Radio / Uber Radio
    const slug = key.replace(/[^a-z0-9]/g, '');
    const existingUrls = new Set(
      Array.from(this.stations.values()).map((s) => s.streamUrl.toLowerCase()),
    );
    const dedicatedAdditions: RadiofyStation[] = [];
    if (slug.length >= 2) {
      const candidateUrls = [
        `https://streaming.exclusive.radio/er/${slug}/icecast.audio`,
        `https://streaming.exclusive.radio/er-app/${slug}/icecast.audio`,
        `https://drive.uber.radio/uber/bollywood${slug}/icecast.audio`,
      ];
      for (const candidateUrl of candidateUrls) {
        if (existingUrls.has(candidateUrl.toLowerCase())) break;
        const rawTitle = await probeIcyStreamTitle(candidateUrl, 2500);
        if (rawTitle) {
          const genreId = getArtistGenreHint(clean) ?? 'pop-hits';
          const genreMeta = GENRE_MAP[genreId] ?? GENRE_MAP['pop-hits'];
          const st: RadiofyStation = {
            id: `rf-dyn-artist-${slug}`,
            name: `${clean} 24/7 Radio`,
            streamUrl: candidateUrl,
            country: 'Global',
            countryCode: 'US',
            city: 'Worldwide',
            genreId,
            tags: [clean, genreMeta.shortLabel],
            featuredArtists: [clean],
            bitrate: 128,
            codec: 'MP3',
            listenersScore: 95,
            accentColor: genreMeta.gradientFrom,
            coverKey: genreMeta.coverKey,
            nowPlaying: {
              title: `24/7 ${clean} Live Radio`,
              artist: clean,
              source: 'station-program',
              updatedAt: Date.now(),
            },
            recentTracks: [],
            isDiscovered: true,
          };
          await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          this.stations.set(st.id, st);
          dedicatedAdditions.push(st);
          this.onRegisterRelay?.([st]);
          break;
        }
      }
    }

    const rbFound = await this.discoverByQuery(clean, clean);

    // Live worldwide genre sweep: immediately probe stale global stations matching this artist's genre
    // (e.g. Pop / Top 40 stations across US, UK, Europe, Asia, LatAm, Africa, Oceania for Taylor Swift)
    const artistGenre = getArtistGenreHint(clean);
    const now = Date.now();
    const staleGlobalCandidates = Array.from(this.stations.values())
      .filter((st) => {
        if (st.nowPlaying.source === 'icy-live' && now - st.nowPlaying.updatedAt < 12_000) {
          return false;
        }
        const coolUntil = this.icyMissCooldownUntil.get(st.id) ?? 0;
        if (now < coolUntil) return false;
        if (artistGenre && st.genreId === artistGenre) return true;
        if (!artistGenre && st.genreId === 'pop-hits') return true;
        return false;
      })
      .sort((a, b) => (b.clickCount ?? 0) - (a.clickCount ?? 0))
      .slice(0, 48);

    if (staleGlobalCandidates.length > 0) {
      const sweepBatchSize = 24;
      for (let i = 0; i < staleGlobalCandidates.length; i += sweepBatchSize) {
        const batch = staleGlobalCandidates.slice(i, i + sweepBatchSize);
        await Promise.all(
          batch.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 2900);
            this.recordIcyResult(st.id, Boolean(rawTitle));
            if (!rawTitle) return;
            await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          }),
        );
      }
    }

    return [...dedicatedAdditions, ...rbFound];
  }

  /**
   * Discovers additional live internet radio stations from Radio Browser matching a user's
   * search query (by station name, tag/genre, or country), ordered by most-listened clickcount,
   * probes their live ICY metadata immediately, and registers them in the tracker & relay allowlist.
   */
  public async discoverByQuery(rawQuery: string, strictArtist?: string): Promise<RadiofyStation[]> {
    const trimmedRaw = rawQuery.trim();
    const matchedCountry = !strictArtist ? resolveCountryQuery(trimmedRaw) : null;
    const cleanedRaw = matchedCountry
      ? matchedCountry.name
      : canonicalizeArtistName(trimmedRaw) || trimmedRaw;
    const q = cleanedRaw.slice(0, 60);
    if (q.length < 2) return [];

    const existingUrls = new Set(
      Array.from(this.stations.values()).map((s) => s.streamUrl.toLowerCase()),
    );
    const existingNames = new Set(
      Array.from(this.stations.values()).map((s) => normalizeTextKey(s.name)),
    );

    const qNorm = normalizeTextKey(q);

    for (const mirror of RADIO_BROWSER_MIRRORS) {
      try {
        const endpoints: string[] = [];
        if (matchedCountry) {
          // Dedicated country search: pull top 80 most-listened stations strictly from this country
          endpoints.push(
            `${mirror}/json/stations/bycountrycodeexact/${encodeURIComponent(
              matchedCountry.code,
            )}?limit=80&order=clickcount&reverse=true&hidebroken=true`,
          );
        } else {
          endpoints.push(
            `${mirror}/json/stations/search?name=${encodeURIComponent(
              q,
            )}&limit=20&order=clickcount&reverse=true&hidebroken=true`,
          );
          if (!strictArtist && qNorm.split(' ').length <= 3) {
            // Also check bycountry (covers smaller countries not in our alias map!) and by tag
            endpoints.push(
              `${mirror}/json/stations/bycountry/${encodeURIComponent(
                trimmedRaw,
              )}?limit=32&order=clickcount&reverse=true&hidebroken=true`,
            );
            if (qNorm.split(' ').length <= 2) {
              endpoints.push(
                `${mirror}/json/stations/search?tag=${encodeURIComponent(
                  qNorm,
                )}&limit=14&order=clickcount&reverse=true&hidebroken=true`,
              );
            }
          }
        }

        const batches = await Promise.all(
          endpoints.map(async (ep) => {
            try {
              const resp = await fetch(ep, {
                headers: { 'User-Agent': 'MarconiX/1.0', Accept: 'application/json' },
                signal: AbortSignal.timeout(4200),
              });
              if (!resp.ok) return [] as RawRadioBrowserStation[];
              const rows = (await resp.json()) as RawRadioBrowserStation[];
              return Array.isArray(rows) ? rows : [];
            } catch {
              return [] as RawRadioBrowserStation[];
            }
          }),
        );

        const combinedRows = batches.flat();
        if (combinedRows.length === 0) continue;

        // Sort combined rows by clickcount descending so most-popular stations are picked first
        combinedRows.sort((a, b) => (Number(b.clickcount) || 0) - (Number(a.clickcount) || 0));

        const maxDiscover = matchedCountry ? 40 : strictArtist ? 8 : 16;
        const discovered: RadiofyStation[] = [];
        for (const row of combinedRows) {
          if (row.lastcheckok === 0) continue;
          const st = sanitizeDiscoveredStation(row, strictArtist ? q : undefined);
          if (!st) continue;
          const urlKey = st.streamUrl.toLowerCase();
          const nameKey = normalizeTextKey(st.name);
          if (existingUrls.has(urlKey)) continue;
          if (matchedCountry && nameKey && existingNames.has(nameKey)) continue;
          existingUrls.add(urlKey);
          if (nameKey) existingNames.add(nameKey);
          discovered.push(st);
          if (discovered.length >= maxDiscover) break;
        }

        // Probe ICY titles on the top newly discovered stations in parallel (keep latency fast)
        const probeBatch = discovered.slice(0, 14);
        await Promise.all(
          probeBatch.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 2400);
            if (!rawTitle) return;
            await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          }),
        );

        // When discovering for a specific artist pool, only keep stations genuinely dedicated to
        // or currently spinning that artist (filters out false matches like "Drake Hall Memphis")
        const accepted = strictArtist
          ? discovered.filter(
              (st) =>
                isDedicatedArtistStationName(st.name, strictArtist) ||
                scoreStationForArtist(st, strictArtist) >= 100,
            )
          : discovered;

        // Keep cache bounded cleanly while preserving newly discovered country stations
        for (const st of accepted) {
          if (this.stations.size >= MAX_TRACKER_STATIONS) break;
          this.stations.set(st.id, st);
        }
        if (accepted.length > 0) {
          this.onRegisterRelay?.(accepted);
        }
        return accepted;
      } catch {
        // try next mirror
      }
    }

    return [];
  }

  private countryDiscoveryCooldown = new Map<string, number>();

  /**
   * Automatically pulls live HTTPS most-listened stations from Radio Browser for the user's
   * selected country (ordered by clickcount descending).
   */
  public async discoverByCountry(countryCode: string): Promise<RadiofyStation[]> {
    const cc = String(countryCode || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
    if (cc.length !== 2) return [];
    const lastAt = this.countryDiscoveryCooldown.get(cc) ?? 0;
    if (Date.now() - lastAt < 10 * 60_000) return [];
    this.countryDiscoveryCooldown.set(cc, Date.now());

    const existingUrls = new Set(
      Array.from(this.stations.values()).map((s) => s.streamUrl.toLowerCase()),
    );

    for (const mirror of RADIO_BROWSER_MIRRORS) {
      try {
        const url = `${mirror}/json/stations/bycountrycodeexact/${encodeURIComponent(
          cc,
        )}?limit=24&order=clickcount&reverse=true&hidebroken=true`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': 'MarconiX/1.0', Accept: 'application/json' },
          signal: AbortSignal.timeout(4000),
        });
        if (!resp.ok) continue;
        const rows = (await resp.json()) as RawRadioBrowserStation[];
        if (!Array.isArray(rows)) continue;

        const discovered: RadiofyStation[] = [];
        for (const row of rows) {
          if (row.lastcheckok === 0) continue;
          const st = sanitizeDiscoveredStation(row);
          if (!st) continue;
          if (existingUrls.has(st.streamUrl.toLowerCase())) continue;
          existingUrls.add(st.streamUrl.toLowerCase());
          discovered.push(st);
          if (discovered.length >= 8) break;
        }

        await Promise.all(
          discovered.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 2600);
            if (!rawTitle) return;
            await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          }),
        );

        for (const st of discovered) {
          if (this.stations.size >= MAX_TRACKER_STATIONS) break;
          this.stations.set(st.id, st);
        }
        if (discovered.length > 0) {
          this.onRegisterRelay?.(discovered);
        }
        return discovered;
      } catch {
        // try next mirror
      }
    }
    return [];
  }

  /**
   * Discovers the most-listened live radios for all key countries in a selected region
   * (Global, India, Europe, Asia, Australia) in parallel.
   */
  public async discoverPopularRadiosForRegion(locationCode: string): Promise<RadiofyStation[]> {
    const profile = getLocationProfile(locationCode);
    const codes = profile.discoveryCountryCodes.slice(0, 4);
    if (codes.length === 0) return [];
    const results = await Promise.all(codes.map((cc) => this.discoverByCountry(cc)));
    return results.flat();
  }

  /**
   * Non-blocking worldwide bootstrap that pulls verified HTTPS music broadcasters from
   * EVERY part of the world (all 212 countries, up to 1,800 live stations):
   * - Phase 1: Single fast `topclick/2000` fetch (~90-100 countries in ~3s) + immediate ICY probes
   * - Phase 2: Global music tag sweeps (pop, top40, hits, bollywood, hiphop, rock, latin, kpop, afrobeats)
   * - Phase 3: Fill every remaining country from all 212 countries that still has < 2 stations
   */
  public async discoverWorldwideStations(): Promise<void> {
    if (this.worldwideDiscoveryPromise) return this.worldwideDiscoveryPromise;
    if (Date.now() - this.worldwideDiscoveryStartedAt < 20 * 60_000) return;
    this.worldwideDiscoveryStartedAt = Date.now();

    this.worldwideDiscoveryPromise = (async () => {
      const existingUrls = new Set(
        Array.from(this.stations.values()).map((s) => s.streamUrl.toLowerCase()),
      );
      const existingNames = new Set(
        Array.from(this.stations.values()).map((s) => normalizeTextKey(s.name)),
      );
      const countByCountry = new Map<string, number>();
      for (const s of this.stations.values()) {
        const cc = (s.countryCode || '').toUpperCase();
        if (cc.length === 2) countByCountry.set(cc, (countByCountry.get(cc) ?? 0) + 1);
      }

      const ingestRows = (
        rows: RawRadioBrowserStation[],
        maxPerBatch: number,
        maxPerCountry = 35,
      ): RadiofyStation[] => {
        const added: RadiofyStation[] = [];
        for (const row of rows) {
          if (row.lastcheckok === 0) continue;
          const st = sanitizeDiscoveredStation(row);
          if (!st) continue;
          const cc = (st.countryCode || '').toUpperCase();
          if (cc.length === 2 && (countByCountry.get(cc) ?? 0) >= maxPerCountry) continue;
          const urlKey = st.streamUrl.toLowerCase();
          const nameKey = normalizeTextKey(st.name);
          if (existingUrls.has(urlKey) || (nameKey && existingNames.has(nameKey))) continue;
          existingUrls.add(urlKey);
          if (nameKey) existingNames.add(nameKey);
          if (this.stations.size >= MAX_TRACKER_STATIONS) break;
          this.stations.set(st.id, st);
          if (cc.length === 2) countByCountry.set(cc, (countByCountry.get(cc) ?? 0) + 1);
          added.push(st);
          if (added.length >= maxPerBatch) break;
        }
        if (added.length > 0) {
          this.onRegisterRelay?.(added);
        }
        return added;
      };

      const fetchMirrorRows = async (
        path: string,
        timeoutMs = 7000,
      ): Promise<RawRadioBrowserStation[]> => {
        for (const mirror of RADIO_BROWSER_MIRRORS) {
          try {
            const resp = await fetch(`${mirror}${path}`, {
              headers: { 'User-Agent': 'MarconiX/1.0', Accept: 'application/json' },
              signal: AbortSignal.timeout(timeoutMs),
            });
            if (!resp.ok) continue;
            const rows = (await resp.json()) as RawRadioBrowserStation[];
            if (Array.isArray(rows)) return rows;
          } catch {
            // try next mirror
          }
        }
        return [];
      };

      // Phase 1: Single global top-clicked sweep covering ~90-100 countries in one fast call
      const globalTopRows = await fetchMirrorRows('/json/stations/topclick/2000?hidebroken=true', 12000);
      if (globalTopRows.length > 0) {
        const added = ingestRows(globalTopRows, 850, 28);
        // Immediately probe top global MP3/AAC music stations so live songs appear fast
        const probeFirst = added
          .filter((s) => s.codec === 'MP3' || s.codec === 'AAC' || s.codec === 'AAC+')
          .slice(0, 36);
        await Promise.all(
          probeFirst.map(async (st) => {
            const rawTitle = await probeIcyStreamTitle(st.streamUrl, 3000);
            this.recordIcyResult(st.id, Boolean(rawTitle));
            if (!rawTitle) return;
            await this.applyIcyTitleToStation(st, rawTitle, Date.now());
          }),
        );
      }

      // Phase 2: Music genre sweeps worldwide (Pop / Top 40 / Hits / Bollywood / Hip-Hop / Rock / Latin / K-Pop / Afrobeats)
      const musicTags = ['pop', 'top40', 'hits', 'bollywood', 'hiphop', 'rock', 'latin', 'kpop', 'afrobeats'];
      for (let i = 0; i < musicTags.length; i += 2) {
        if (this.stations.size >= MAX_TRACKER_STATIONS - 320) break;
        const pair = musicTags.slice(i, i + 2);
        await Promise.all(
          pair.map(async (tag) => {
            const rows = await fetchMirrorRows(
              `/json/stations/bytagexact/${encodeURIComponent(tag)}?limit=120&order=clickcount&reverse=true&hidebroken=true`,
              7000,
            );
            if (rows.length > 0) {
              ingestRows(rows, 55, 35);
            }
          }),
        );
      }

      // Phase 3: Fill EVERY remaining country across all 212 world countries without missing any region
      const missingCountries = WORLD_COUNTRIES
        .map((c) => c.code.toUpperCase())
        .filter((cc) => (countByCountry.get(cc) ?? 0) < 2);

      const waveSize = 3;
      for (let i = 0; i < missingCountries.length; i += waveSize) {
        if (this.stations.size >= MAX_TRACKER_STATIONS) break;
        const wave = missingCountries.slice(i, i + waveSize);
        await Promise.all(
          wave.map(async (cc) => {
            const rows = await fetchMirrorRows(
              `/json/stations/bycountrycodeexact/${encodeURIComponent(cc)}?limit=8&order=clickcount&reverse=true&hidebroken=true`,
              5500,
            );
            if (rows.length > 0) {
              ingestRows(rows, 3, 5);
            }
          }),
        );
      }
    })().finally(() => {
      this.worldwideDiscoveryPromise = null;
    });

    return this.worldwideDiscoveryPromise;
  }
}

const locationChartsCache = new Map<
  string,
  { expiresAt: number; payload: LocationChartsResponse }
>();

/**
 * Fetches live country Top Chart artists from Apple Music / iTunes public RSS feeds and
 * blends them with curated iconic regional & global artists so Global defaults to iconic
 * stars (The Weeknd, Taylor Swift, Drake, Billie Eilish, etc.) while India, Indonesia,
 * Korea, Japan, Brazil, Nigeria, UK, etc. show real local top chart artists + real artwork.
 */
export async function fetchLocationTopCharts(
  rawLocationCode: string,
): Promise<LocationChartsResponse> {
  const profile = getLocationProfile(rawLocationCode);
  const cached = locationChartsCache.get(profile.code);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const liveEntries: Array<{ artist: string; song: string; artworkUrl?: string; genre?: string }> = [];

  try {
    const url = `https://rss.applemarketingtools.com/api/v2/${profile.chartStoreCode}/music/most-played/25/songs.json`;
    const resp = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(3500),
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        feed?: {
          results?: Array<{
            artistName?: string;
            name?: string;
            artworkUrl100?: string;
            genres?: Array<{ name?: string }>;
          }>;
        };
      };
      for (const row of json.feed?.results ?? []) {
        const rawArtist = String(row.artistName || '').trim();
        const primary = canonicalizeArtistName(
          rawArtist.split(/\s*(?:,|;|&|\bfeat\.?\b|\bft\.?\b)\s*/i)[0] || rawArtist,
        );
        if (!isValidArtistName(primary)) continue;
        liveEntries.push({
          artist: primary,
          song: String(row.name || '').trim(),
          artworkUrl: upgradeItunesArtwork(row.artworkUrl100),
          genre: row.genres?.[0]?.name || '',
        });
      }
    }
  } catch {
    // Fallback below
  }

  if (liveEntries.length === 0) {
    try {
      const url = `https://itunes.apple.com/${profile.chartStoreCode}/rss/topsongs/limit=25/json`;
      const resp = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(3500),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          feed?: {
            entry?: Array<{
              'im:artist'?: { label?: string };
              'im:name'?: { label?: string };
              'im:image'?: Array<{ label?: string }>;
              category?: { attributes?: { label?: string } };
            }>;
          };
        };
        for (const row of json.feed?.entry ?? []) {
          const rawArtist = String(row['im:artist']?.label || '').trim();
          const primary = canonicalizeArtistName(
            rawArtist.split(/\s*(?:,|;|&|\bfeat\.?\b|\bft\.?\b)\s*/i)[0] || rawArtist,
          );
          if (!isValidArtistName(primary)) continue;
          const images = row['im:image'] ?? [];
          const bestImg = images[images.length - 1]?.label;
          liveEntries.push({
            artist: primary,
            song: String(row['im:name']?.label || '').trim(),
            artworkUrl: upgradeItunesArtwork(bestImg) || bestImg,
            genre: row.category?.attributes?.label || '',
          });
        }
      }
    } catch {
      // Curated regional icons still populate cleanly
    }
  }

  const seen = new Set<string>();
  const merged: LocationChartArtist[] = [];
  const curatedFirstCount = profile.code === 'GLOBAL' ? 6 : 4;

  const pushCurated = (idx: number) => {
    const c = profile.curatedTopArtists[idx];
    if (!c) return;
    const key = normalizeTextKey(c.name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    const liveMatch = liveEntries.find((l) => normalizeTextKey(l.artist) === key);
    merged.push({
      name: c.name,
      topSong: liveMatch?.song,
      artworkUrl: liveMatch?.artworkUrl,
      genreId: c.genreId,
      coverKey: c.coverKey,
      accentColor: c.accentColor,
      source: liveMatch ? 'live-chart' : 'curated-top',
      rank: merged.length + 1,
      tag: liveMatch?.song ? `Charting · ${liveMatch.song}` : c.tag,
    });
  };

  for (let i = 0; i < curatedFirstCount; i++) {
    pushCurated(i);
  }

  for (const item of liveEntries) {
    if (merged.length >= 16) break;
    const key = normalizeTextKey(item.artist);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const inferredGenre = inferGenreFromTags(item.artist, item.genre || profile.defaultGenreId);
    const genreMeta = GENRE_MAP[inferredGenre] ?? GENRE_MAP[profile.defaultGenreId];
    merged.push({
      name: item.artist,
      topSong: item.song || undefined,
      artworkUrl: item.artworkUrl,
      genreId: genreMeta.id,
      coverKey: genreMeta.coverKey,
      accentColor: genreMeta.gradientFrom,
      source: 'live-chart',
      rank: merged.length + 1,
      tag: item.song ? `Top Chart · ${item.song}` : `${profile.shortLabel} Top Chart`,
    });
  }

  for (let i = curatedFirstCount; i < profile.curatedTopArtists.length; i++) {
    if (merged.length >= 16) break;
    pushCurated(i);
  }

  const payload: LocationChartsResponse = {
    locationCode: profile.code,
    locationLabel: profile.label,
    artists: merged.slice(0, 16),
    fetchedAt: Date.now(),
    liveChartActive: liveEntries.length > 0,
  };

  locationChartsCache.set(profile.code, {
    expiresAt: Date.now() + 30 * 60_000,
    payload,
  });

  return payload;
}

const artistTracksCache = new Map<
  string,
  { expiresAt: number; payload: ArtistTracksApiResponse }
>();

/**
 * Fetches verified top songs strictly belonging to the requested artist via Deezer's
 * exact artist endpoint (`/search/artist` -> `/artist/:id/top`) so clicking any artist
 * (e.g. "The Weeknd", "Rahat Fateh Ali Khan", "Billie Eilish") ALWAYS shows real songs
 * by THAT exact artist — never unrelated singers.
 */
export async function fetchArtistTopTracks(
  rawArtistName: string,
): Promise<ArtistTracksApiResponse> {
  const clean = canonicalizeArtistName(rawArtistName).trim();
  const key = normalizeTextKey(clean);
  if (!key || key.length < 2) {
    return { artist: clean, artistArtworkUrl: null, tracks: [] };
  }

  const cached = artistTracksCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  let artistArtworkUrl: string | null = null;
  const tracks: ArtistSongTrack[] = [];

  try {
    const searchResp = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=6`,
      {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (searchResp.ok) {
      const searchJson = (await searchResp.json()) as {
        data?: Array<{
          id?: number;
          name?: string;
          picture_big?: string;
          picture_medium?: string;
          picture_xl?: string;
        }>;
      };
      const artists = Array.isArray(searchJson.data) ? searchJson.data : [];
      const matched =
        artists.find((a) => normalizeTextKey(String(a.name || '')) === key) ||
        artists.find((a) => {
          const n = normalizeTextKey(String(a.name || ''));
          return n.includes(key) || (n.length >= 4 && key.includes(n));
        });

      if (matched?.id) {
        artistArtworkUrl =
          matched.picture_big || matched.picture_medium || matched.picture_xl || null;
        if (artistArtworkUrl) {
          artistArtworkCache.set(key, artistArtworkUrl);
        }

        const topResp = await fetch(
          `https://api.deezer.com/artist/${matched.id}/top?limit=25`,
          {
            headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(4500),
          },
        );
        if (topResp.ok) {
          const topJson = (await topResp.json()) as {
            data?: Array<{
              id?: number;
              title?: string;
              duration?: number;
              preview?: string;
              artist?: { id?: number; name?: string };
              contributors?: Array<{ id?: number; name?: string }>;
              album?: { title?: string; cover_medium?: string; cover_big?: string };
            }>;
          };
          const seenTitles = new Set<string>();
          for (const row of topJson.data ?? []) {
            const title = String(row.title || '').trim();
            const previewUrl = String(row.preview || '').trim();
            if (!title || !previewUrl.startsWith('https://')) continue;
            const titleKey = normalizeTextKey(title);
            if (!titleKey || seenTitles.has(titleKey)) continue;

            // Format credit honestly while making sure the requested artist is always credited
            const contributorNames = (row.contributors ?? [])
              .map((c) => canonicalizeArtistName(String(c.name || '')))
              .filter(Boolean);
            const mainArtist = canonicalizeArtistName(String(row.artist?.name || clean));
            const allCredits =
              contributorNames.length > 0 ? contributorNames : [mainArtist];
            const hasTarget = allCredits.some(
              (c) => normalizeTextKey(c) === key || normalizeTextKey(c).includes(key),
            );
            const creditLabel = hasTarget
              ? Array.from(new Set(allCredits)).slice(0, 3).join(', ')
              : `${clean}, ${mainArtist}`;

            seenTitles.add(titleKey);
            tracks.push({
              id: `dz-${row.id}`,
              title,
              artist: creditLabel,
              album: String(row.album?.title || `${clean} Essentials`).trim(),
              durationSec: Number(row.duration) || 180,
              artworkUrl:
                row.album?.cover_big ||
                row.album?.cover_medium ||
                artistArtworkUrl ||
                '',
              previewUrl,
            });
            if (tracks.length >= 15) break;
          }
        }
      }
    }
  } catch {
    // Graceful empty fallback if upstream is temporarily slow
  }

  const payload: ArtistTracksApiResponse = {
    artist: clean,
    artistArtworkUrl,
    tracks,
  };

  if (tracks.length > 0) {
    if (artistTracksCache.size > 400) {
      const oldest = artistTracksCache.keys().next().value;
      if (oldest) artistTracksCache.delete(oldest);
    }
    artistTracksCache.set(key, {
      expiresAt: Date.now() + 10 * 60_000,
      payload,
    });
  }

  return payload;
}

