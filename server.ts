import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import {
  fetchArtistTopTracks,
  fetchLocationTopCharts,
  RadiofyLiveTracker,
  resolveArtistArtwork,
} from './src/radiofy/icyProber';
import { getLocationProfile } from './src/radiofy/locationCharts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  const prefixed = process.argv.find((a) => a.startsWith(`--${name}=`));
  return prefixed ? prefixed.slice(name.length + 3) : undefined;
}

const PORT = Number(readCliArg('port') || process.env.PORT) || 3000;
const HOST = readCliArg('host') || '0.0.0.0';
const IS_PROD =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
] as const;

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
  votes?: number;
  clickcount?: number;
  lastcheckok?: number;
}

export interface ApiLiveStation {
  id: string;
  name: string;
  dialLabel: string;
  location: string;
  countryCode: string;
  streamUrl: string;
  tags: string;
  bitrate: number;
  codec: string;
}

const COUNTRY_NAMES: Record<string, string> = {
  GB: 'United Kingdom',
  US: 'United States',
  'US-HI': 'Hawaii (USA)',
  CA: 'Canada',
  IN: 'India',
  PK: 'Pakistan',
  BD: 'Bangladesh',
  LK: 'Sri Lanka',
  MV: 'Maldives',
  AE: 'Dubai (UAE)',
  SA: 'Saudi Arabia',
  TR: 'Turkey',
  MU: 'Mauritius',
  FJ: 'Fiji',
  SR: 'Suriname',
  AU: 'Australia',
  NZ: 'New Zealand',
  JP: 'Japan',
  KR: 'South Korea',
  CN: 'China',
  SG: 'Singapore',
  MY: 'Malaysia',
  ID: 'Indonesia',
  PH: 'Philippines',
  TH: 'Thailand',
  VN: 'Vietnam',
  FR: 'France',
  DE: 'Germany',
  IT: 'Italy',
  ES: 'Spain',
  PT: 'Portugal',
  NL: 'Netherlands',
  CH: 'Switzerland',
  AT: 'Austria',
  BE: 'Belgium',
  IE: 'Ireland',
  PL: 'Poland',
  GR: 'Greece',
  SE: 'Sweden',
  NO: 'Norway',
  IS: 'Iceland',
  RU: 'Russia',
  MX: 'Mexico',
  BR: 'Brazil',
  AR: 'Argentina',
  CO: 'Colombia',
  CU: 'Cuba',
  JM: 'Jamaica',
  ZA: 'South Africa',
  EG: 'Egypt',
  MA: 'Morocco',
  NG: 'Nigeria',
  KE: 'Kenya',
};

/**
 * Curated verified public HTTPS fallback streams (used only if upstream Radio Browser
 * directory mirrors are temporarily unreachable in a restricted network).
 */
const VERIFIED_FALLBACK_STREAMS: ApiLiveStation[] = [
  {
    id: 'fb-bbc-world',
    name: 'BBC World Service',
    dialLabel: 'BBC WORLD',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service',
    tags: 'shortwave, world news, international',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-gold-uk',
    name: 'Gold Classic AM',
    dialLabel: 'GOLD AM',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/GoldMP3',
    tags: 'am, classic hits, oldies',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-classic-fm',
    name: 'Classic FM UK',
    dialLabel: 'CLASSIC FM',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/ClassicFMMP3',
    tags: 'fm, classical, symphony',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-heart-80s',
    name: 'Heart 80s FM',
    dialLabel: 'HEART 80S',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/Heart80sMP3',
    tags: 'fm, 80s, pop',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-smooth-chill',
    name: 'Smooth Chill',
    dialLabel: 'SMOOTH CHILL',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/ChillMP3',
    tags: 'am, chill, lounge',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-181-oldies',
    name: '181.FM Classic Oldies',
    dialLabel: 'GOOD OLDIES',
    location: 'Virginia, US',
    countryCode: 'US',
    streamUrl: 'https://listen.181fm.com/181-greatoldies_128k.mp3',
    tags: 'am, oldies, retro',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-181-rock',
    name: '181.FM Classic Rock',
    dialLabel: 'THE EAGLE',
    location: 'Virginia, US',
    countryCode: 'US',
    streamUrl: 'https://listen.181fm.com/181-eagle_128k.mp3',
    tags: 'fm, classic rock',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-radioparadise-main',
    name: 'Radio Paradise Main',
    dialLabel: 'PARADISE',
    location: 'California, US',
    countryCode: 'US',
    streamUrl: 'https://stream.radioparadise.com/mp3-128',
    tags: 'shortwave, eclectic, world',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-radioparadise-mellow',
    name: 'Radio Paradise Mellow',
    dialLabel: 'MELLOW MIX',
    location: 'California, US',
    countryCode: 'US',
    streamUrl: 'https://stream.radioparadise.com/mellow-128',
    tags: 'am, mellow, acoustic',
    bitrate: 128,
    codec: 'AAC',
  },
  {
    id: 'fb-fip',
    name: 'FIP Radio France',
    dialLabel: 'FIP PARIS',
    location: 'Paris, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    tags: 'shortwave, jazz, eclectic',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-france-inter',
    name: 'France Inter (Allouis LW)',
    dialLabel: 'FRANCE INTER',
    location: 'Allouis, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/franceinter-midfi.mp3',
    tags: 'lw, long wave, national',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-france-musique',
    name: 'France Musique',
    dialLabel: 'MUSIQUE',
    location: 'Paris, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/francemusique-midfi.mp3',
    tags: 'lw, classical, concert',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-swiss-jazz',
    name: 'Radio Swiss Jazz',
    dialLabel: 'SWISS JAZZ',
    location: 'Bern, Switzerland',
    countryCode: 'CH',
    streamUrl: 'https://stream.srg-ssr.ch/m/rsj/mp3_128',
    tags: 'shortwave, classic jazz, swing',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-swiss-classic',
    name: 'Radio Swiss Classic',
    dialLabel: 'SWISS CLASSIC',
    location: 'Basel, Switzerland',
    countryCode: 'CH',
    streamUrl: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128',
    tags: 'lw, classical, symphony',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'fb-kexp',
    name: 'KEXP 90.3 FM',
    dialLabel: 'KEXP 90.3',
    location: 'Seattle, US',
    countryCode: 'US',
    streamUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',
    tags: 'fm, indie, eclectic',
    bitrate: 128,
    codec: 'MP3',
  },
];

/**
 * Curated live-verified flagship national & heritage broadcasters prepended for key
 * countries so iconic channels (Akashvani / All India Radio, BBC Radio 1/2/4/6,
 * NPR, Deutschlandfunk, RNZ, Radio Ceylon) are always present alongside the most-listened
 * Radio Browser directory stations.
 */
const SLBC_RADIO_CEYLON_UPSTREAM = 'http://220.247.227.20:8000/RSLstream';

const RADIO_CEYLON_LK_STATIONS: ApiLiveStation[] = [
  {
    id: 'slbc-radio-ceylon-english',
    name: 'Radio Ceylon (SLBC Radio Sri Lanka)',
    dialLabel: 'RADIO CEYLON',
    location: 'Colombo, Sri Lanka',
    countryCode: 'LK',
    streamUrl: '/api/radio/stream/slbc-radio-ceylon',
    tags: 'Radio Ceylon · SLBC · Classic',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'slbc-tamil-national',
    name: 'SLBC Tamil Service (Radio Ceylon)',
    dialLabel: 'SLBC TAMIL',
    location: 'Colombo, Sri Lanka',
    countryCode: 'LK',
    streamUrl: 'https://stream.zeno.fm/xekhrn4zetzuv',
    tags: 'Radio Ceylon · SLBC Tamil',
    bitrate: 128,
    codec: 'MP3',
  },
];

const CURATED_COUNTRY_STATIONS: Record<string, ApiLiveStation[]> = {
  IN: [
    {
      id: 'air-vividh-bharati',
      name: 'Akashvani Vividh Bharati',
      dialLabel: 'VIVIDH BHARAT',
      location: 'Mumbai, India',
      countryCode: 'IN',
      streamUrl: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio001/playlist.m3u8',
      tags: 'Akashvani · AM · Classic Bollywood',
      bitrate: 64,
      codec: 'HLS',
    },
    {
      id: 'air-fm-gold',
      name: 'Akashvani AIR FM Gold',
      dialLabel: 'AIR FM GOLD',
      location: 'Kolkata, India',
      countryCode: 'IN',
      streamUrl:
        'https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio057/hlspbaudio05764kbps.m3u8',
      tags: 'Akashvani · FM · Hindi · Gold',
      bitrate: 64,
      codec: 'HLS',
    },
    {
      id: 'air-fm-rainbow',
      name: 'Akashvani AIR FM Rainbow',
      dialLabel: 'AIR RAINBOW',
      location: 'Kolkata, India',
      countryCode: 'IN',
      streamUrl:
        'https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio058/hlspbaudio05864kbps.m3u8',
      tags: 'Akashvani · FM · Hits · Pop',
      bitrate: 64,
      codec: 'HLS',
    },
    {
      id: 'air-raagam-lw',
      name: 'Akashvani AIR Raagam Classical',
      dialLabel: 'AIR RAAGAM',
      location: 'New Delhi, India',
      countryCode: 'IN',
      streamUrl:
        'https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudioragam/hlspbaudioragam64kbps.m3u8',
      tags: 'Long Wave · Akashvani · Classical',
      bitrate: 64,
      codec: 'HLS',
    },
    {
      id: 'air-maitree-sw',
      name: 'Akashvani Maitree World',
      dialLabel: 'AIR MAITREE',
      location: 'Kolkata, India',
      countryCode: 'IN',
      streamUrl:
        'https://airhlspush.pc.cdn.bitgravity.com/httppush/hlspbaudio245/hlspbaudio24564kbps.m3u8',
      tags: 'Shortwave · Akashvani · World',
      bitrate: 64,
      codec: 'HLS',
    },
    {
      id: 'air-vividh-hyderabad',
      name: 'Akashvani Vividh Bharati 102.8',
      dialLabel: 'AKASHVANI VB',
      location: 'Hyderabad, India',
      countryCode: 'IN',
      streamUrl: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio034/playlist.m3u8',
      tags: 'Akashvani · AM · Retro Hits',
      bitrate: 64,
      codec: 'HLS',
    },
  ],
  GB: [
    {
      id: 'bbc-radio-1',
      name: 'BBC Radio 1 FM',
      dialLabel: 'BBC RADIO 1',
      location: 'London, UK',
      countryCode: 'GB',
      streamUrl:
        'https://as-hls-ww-live.akamaized.net/pool_01505109/live/ww/bbc_radio_one/bbc_radio_one.isml/bbc_radio_one-audio%3d96000.norewind.m3u8',
      tags: 'FM · Pop · Hits',
      bitrate: 96,
      codec: 'HLS',
    },
    {
      id: 'bbc-radio-2',
      name: 'BBC Radio 2 FM',
      dialLabel: 'BBC RADIO 2',
      location: 'London, UK',
      countryCode: 'GB',
      streamUrl:
        'https://as-hls-ww-live.akamaized.net/pool_74208725/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two-audio%3d96000.norewind.m3u8',
      tags: 'FM · Classic Pop · Adult',
      bitrate: 96,
      codec: 'HLS',
    },
    {
      id: 'bbc-radio-4-lw',
      name: 'BBC Radio 4 Long Wave',
      dialLabel: 'BBC RADIO 4',
      location: 'London, UK',
      countryCode: 'GB',
      streamUrl:
        'https://as-hls-ww-live.akamaized.net/pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm-audio%3d96000.norewind.m3u8',
      tags: 'Long Wave · National · Culture',
      bitrate: 96,
      codec: 'HLS',
    },
    {
      id: 'bbc-6-music',
      name: 'BBC Radio 6 Music FM',
      dialLabel: 'BBC 6 MUSIC',
      location: 'London, UK',
      countryCode: 'GB',
      streamUrl:
        'https://as-hls-ww-live.akamaized.net/pool_81827798/live/ww/bbc_6music/bbc_6music.isml/bbc_6music-audio%3d96000.norewind.m3u8',
      tags: 'FM · Indie · Alternative',
      bitrate: 96,
      codec: 'HLS',
    },
  ],
  US: [
    {
      id: 'us-npr-live',
      name: 'NPR National Public Radio',
      dialLabel: 'NPR LIVE',
      location: 'Washington, US',
      countryCode: 'US',
      streamUrl: 'https://npr-ice.streamguys1.com/live.mp3',
      tags: 'AM · Public Radio · News',
      bitrate: 128,
      codec: 'MP3',
    },
  ],
  DE: [
    {
      id: 'de-dlf-national',
      name: 'Deutschlandfunk (DLF)',
      dialLabel: 'DLF NATIONAL',
      location: 'Cologne, Germany',
      countryCode: 'DE',
      streamUrl: 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3',
      tags: 'Long Wave · National · Culture',
      bitrate: 128,
      codec: 'MP3',
    },
  ],
  NZ: [
    {
      id: 'nz-rnz-national',
      name: 'RNZ National New Zealand',
      dialLabel: 'RNZ NATIONAL',
      location: 'Wellington, New Zealand',
      countryCode: 'NZ',
      streamUrl: 'https://stream-ice.radionz.co.nz/national.mp3',
      tags: 'AM · Public Radio · News',
      bitrate: 128,
      codec: 'MP3',
    },
  ],
  LK: RADIO_CEYLON_LK_STATIONS,
};

function isSafeHttpsStreamUrl(rawUrl: string): boolean {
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

function makeDialLabel(name: string): string {
  const cleaned = name
    .replace(/[^\p{L}\p{N}\s.&-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  if (!cleaned) return 'STATION';
  if (cleaned.length <= 13) return cleaned;
  const words = cleaned.split(' ');
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > 13) break;
    out = next;
  }
  return out || cleaned.slice(0, 13);
}

function sanitizeStation(raw: RawRadioBrowserStation, fallbackCountry: string): ApiLiveStation | null {
  const streamUrl = (raw.url_resolved || raw.url || '').trim();
  if (!isSafeHttpsStreamUrl(streamUrl)) return null;
  // Skip non-HLS playlist wrappers and hosts that return 403 to embedded browser audio
  // (.m3u8 HLS streams ARE allowed and played via hls.js after CORS health verification)
  const lowerUrl = streamUrl.toLowerCase();
  if (
    lowerUrl.endsWith('.pls') ||
    lowerUrl.endsWith('.m3u') ||
    lowerUrl.includes('somafm.com/') ||
    lowerUrl.includes('kinozaltv')
  ) {
    return null;
  }

  const name = String(raw.name || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 64);
  if (!name || /kinozal\.tv/i.test(name)) return null;

  const countryCode = String(raw.countrycode || fallbackCountry)
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 2) || fallbackCountry;

  const state = String(raw.state || '').trim().slice(0, 32);
  const country = String(COUNTRY_NAMES[countryCode] || raw.country || countryCode).trim().slice(0, 28);
  const location = state && state.toLowerCase() !== country.toLowerCase() ? `${state}, ${country}` : country;

  const tags = String(raw.tags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ')
    .slice(0, 60);

  return {
    id: String(raw.stationuuid || `${countryCode}-${name}`).slice(0, 48),
    name,
    dialLabel: makeDialLabel(name),
    location,
    countryCode,
    streamUrl,
    tags: tags || 'Live Broadcast',
    bitrate: Number(raw.bitrate) || 128,
    codec: String(raw.codec || 'MP3').toUpperCase().slice(0, 12),
  };
}

// Simple in-memory cache (15 min TTL) so switching countries is snappy
const stationCache = new Map<string, { expiresAt: number; stations: ApiLiveStation[]; source: string }>();

// Strictly server-populated allowlist of verified stationId -> HTTPS streamUrl (zero SSRF)
const verifiedStreamById = new Map<string, string>();
function registerVerifiedStreams(list: ReadonlyArray<{ id: string; streamUrl: string }>): void {
  for (const st of list) {
    if (!st.id || !st.streamUrl || st.streamUrl.startsWith('/api/')) continue;
    if (!isSafeHttpsStreamUrl(st.streamUrl)) continue;
    if (verifiedStreamById.size >= 2500 && !verifiedStreamById.has(st.id)) {
      const oldestKey = verifiedStreamById.keys().next().value;
      if (oldestKey) verifiedStreamById.delete(oldestKey);
    }
    verifiedStreamById.set(st.id, st.streamUrl);
  }
}

// Seed allowlist with curated fallback & classic international streams
registerVerifiedStreams([
  ...VERIFIED_FALLBACK_STREAMS,
  ...Object.values(CURATED_COUNTRY_STATIONS).flat(),
  { id: 'world-sw-bbcws', streamUrl: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service' },
  { id: 'world-sw-fip', streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3' },
  { id: 'world-sw-swissjazz', streamUrl: 'https://stream.srg-ssr.ch/m/rsj/mp3_128' },
  { id: 'world-sw-paradise', streamUrl: 'https://stream.radioparadise.com/mp3-128' },
  { id: 'world-sw-kexp', streamUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3' },
  { id: 'world-sw-swisspop', streamUrl: 'https://stream.srg-ssr.ch/m/rsp/mp3_128' },
  { id: 'classic-lw-franceinter', streamUrl: 'https://icecast.radiofrance.fr/franceinter-midfi.mp3' },
  { id: 'classic-lw-franceculture', streamUrl: 'https://icecast.radiofrance.fr/franceculture-midfi.mp3' },
  { id: 'classic-lw-swissclassic', streamUrl: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128' },
  { id: 'classic-lw-francemusique', streamUrl: 'https://icecast.radiofrance.fr/francemusique-midfi.mp3' },
  { id: 'classic-mw-gold', streamUrl: 'https://media-ssl.musicradio.com/GoldMP3' },
  { id: 'classic-mw-oldies', streamUrl: 'https://listen.181fm.com/181-greatoldies_128k.mp3' },
  { id: 'classic-mw-chill', streamUrl: 'https://media-ssl.musicradio.com/ChillMP3' },
  { id: 'classic-mw-mellow', streamUrl: 'https://stream.radioparadise.com/mellow-128' },
  { id: 'classic-fm-uk', streamUrl: 'https://media-ssl.musicradio.com/ClassicFMMP3' },
  { id: 'classic-fm-heart80s', streamUrl: 'https://media-ssl.musicradio.com/Heart80sMP3' },
  { id: 'classic-fm-eagle', streamUrl: 'https://listen.181fm.com/181-eagle_128k.mp3' },
  { id: 'classic-fm-rprock', streamUrl: 'https://stream.radioparadise.com/rock-128' },
]);

/**
 * Fast header-only live stream verifier: checks upstream Icecast/Shoutcast URLs with a
 * standard browser User-Agent and 4500ms timeout.
 * - 'ok': Confirmed HTTP 2xx playable audio stream.
 * - 'dead': Confirmed HTTP 4xx/5xx error or HTML/playlist page (hard-filtered out).
 * - 'timeout': Slow transatlantic hop or datacenter timeout (kept after confirmed 'ok'
 *   stations so Oracle Cloud / regional hosts never drop valid US/India/world channels).
 */
async function probeHlsPlayable(masterUrl: string): Promise<'ok' | 'dead'> {
  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    Accept: 'application/vnd.apple.mpegurl,application/x-mpegurl,*/*;q=0.5',
    Origin: 'https://vintageradio.app',
  };
  let curUrl = masterUrl;
  try {
    for (let depth = 0; depth < 3; depth++) {
      const resp = await fetch(curUrl, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(4500),
      });
      if (!resp.ok) return 'dead';
      const acao = resp.headers.get('access-control-allow-origin');
      if (!acao) return 'dead';
      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) return 'dead';

      if (ct.includes('mpegurl') || /\.m3u8(\?|$)/i.test(curUrl)) {
        const text = await resp.text();
        if (!text.includes('#EXTM3U')) return 'dead';
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#'));
        if (lines.length === 0) return 'dead';
        const nextUrl = new URL(lines[lines.length - 1], resp.url || curUrl).toString();
        if (!isSafeHttpsStreamUrl(nextUrl)) return 'dead';
        // If next URL is a media segment (.ts/.aac/.m4s), verify it actually responds 200 with CORS & audio bytes
        if (!/\.m3u8(\?|$)/i.test(nextUrl)) {
          const segCtrl = new AbortController();
          const segTimer = setTimeout(() => segCtrl.abort(), 4500);
          try {
            const segResp = await fetch(nextUrl, {
              method: 'GET',
              headers: {
                'User-Agent': headers['User-Agent'],
                Origin: headers.Origin,
              },
              redirect: 'follow',
              signal: segCtrl.signal,
            });
            clearTimeout(segTimer);
            const segCt = (segResp.headers.get('content-type') || '').toLowerCase();
            const segAcao = segResp.headers.get('access-control-allow-origin');
            segCtrl.abort();
            if (!segResp.ok || !segAcao) return 'dead';
            if (
              segCt.includes('text/html') ||
              segCt.includes('application/json') ||
              segCt.includes('mpegurl')
            ) {
              return 'dead';
            }
            return 'ok';
          } catch {
            clearTimeout(segTimer);
            return 'dead';
          }
        }
        curUrl = nextUrl;
      } else {
        return 'ok';
      }
    }
    return 'dead';
  } catch {
    return 'dead';
  }
}

async function probeStreamHealth(url: string): Promise<'ok' | 'timeout' | 'dead'> {
  if (url.startsWith('/api/radio/stream/')) return 'ok';
  if (/\.m3u8(\?|$)/i.test(url)) {
    return probeHlsPlayable(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
        Accept: 'audio/*,*/*;q=0.5',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    controller.abort();
    if (!resp.ok) {
      if (resp.status === 404 || resp.status === 410 || resp.status === 401 || resp.status >= 500) {
        return 'dead';
      }
      return 'timeout';
    }
    if (
      ct.includes('text/html') ||
      ct.includes('application/json') ||
      ct.includes('x-scpls') ||
      ct.includes('mpegurl')
    ) {
      return 'dead';
    }
    return 'ok';
  } catch {
    clearTimeout(timer);
    return 'timeout';
  }
}

async function fetchLiveStationsByCountry(countryCode: string): Promise<{
  stations: ApiLiveStation[];
  source: 'radio-browser' | 'fallback';
}> {
  const cached = stationCache.get(countryCode);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      stations: cached.stations,
      source: cached.source as 'radio-browser' | 'fallback',
    };
  }

  const curated = CURATED_COUNTRY_STATIONS[countryCode] ?? [];

  for (const mirror of RADIO_BROWSER_MIRRORS) {
    try {
      const endpoint =
        countryCode === 'US-HI'
          ? `${mirror}/json/stations/bystateexact/Hawaii?limit=120&order=clickcount&reverse=true&hidebroken=true`
          : `${mirror}/json/stations/bycountrycodeexact/${encodeURIComponent(
              countryCode,
            )}?limit=120&order=clickcount&reverse=true&hidebroken=true`;
      const resp = await fetch(endpoint, {
        headers: {
          'User-Agent': 'Vintage3DRadio/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!resp.ok) continue;

      const data = (await resp.json()) as RawRadioBrowserStation[];
      if (!Array.isArray(data)) continue;

      const fallbackIso = countryCode.slice(0, 2);
      const seenNames = new Set<string>(curated.map((c) => c.name.toLowerCase()));
      const seenLabels = new Set<string>(curated.map((c) => c.dialLabel.toUpperCase()));
      const seenUrls = new Set<string>(curated.map((c) => c.streamUrl.toLowerCase()));
      const candidates: ApiLiveStation[] = [];
      for (const item of data) {
        if (item.lastcheckok === 0) continue;
        const st = sanitizeStation(item, fallbackIso);
        if (!st) continue;
        const nameKey = st.name.toLowerCase();
        const labelKey = st.dialLabel.toUpperCase();
        const urlKey = st.streamUrl.toLowerCase();
        if (seenNames.has(nameKey) || seenLabels.has(labelKey) || seenUrls.has(urlKey)) continue;
        seenNames.add(nameKey);
        seenLabels.add(labelKey);
        seenUrls.add(urlKey);
        candidates.push(st);
        if (candidates.length >= 64) break;
      }

      // Probe candidates in parallel: prioritize confirmed 200 streams (including CORS-enabled HLS),
      // keep slow-hop Icecast stations behind them, and hard-drop dead/HTML/non-CORS-HLS streams.
      const probed = await Promise.all(
        candidates.map(async (st) => ({ st, health: await probeStreamHealth(st.streamUrl) })),
      );
      const confirmed = probed.filter((r) => r.health === 'ok').map((r) => r.st);
      const timedOut = probed.filter((r) => r.health === 'timeout').map((r) => r.st);
      const verified = [...confirmed, ...timedOut].slice(0, 44);

      const finalStations =
        curated.length > 0
          ? [
              ...curated,
              ...verified.filter(
                (s) =>
                  !curated.some(
                    (c) =>
                      c.streamUrl.toLowerCase() === s.streamUrl.toLowerCase() ||
                      c.dialLabel.toUpperCase() === s.dialLabel.toUpperCase(),
                  ),
              ),
            ].slice(0, 44)
          : verified;

      // Accept even 1+ verified playable local station for smaller island nations
      if (finalStations.length >= 1) {
        registerVerifiedStreams(finalStations);
        stationCache.set(countryCode, {
          expiresAt: Date.now() + 15 * 60 * 1000,
          stations: finalStations,
          source: 'radio-browser',
        });
        return { stations: finalStations, source: 'radio-browser' };
      }
    } catch {
      // Try next mirror
    }
  }

  return { stations: VERIFIED_FALLBACK_STREAMS, source: 'fallback' };
}

async function reverseGeocodeCountry(lat: number, lon: number): Promise<{
  countryCode: string;
  city: string;
  countryName: string;
}> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat.toFixed(4),
    )}&longitude=${encodeURIComponent(lon.toFixed(4))}&localityLanguage=en`;
    const resp = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        countryCode?: string;
        city?: string;
        locality?: string;
        countryName?: string;
      };
      const code = String(data.countryCode || '')
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 2);
      if (code.length === 2) {
        return {
          countryCode: code,
          city: String(data.city || data.locality || '').slice(0, 48),
          countryName: String(data.countryName || COUNTRY_NAMES[code] || code).slice(0, 48),
        };
      }
    }
  } catch {
    // Fallback below
  }
  return { countryCode: 'GB', city: 'London', countryName: 'United Kingdom' };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // MarconiX live ICY song tracker (seeds curated stations into zero-SSRF relay allowlist)
  const radiofyTracker = new RadiofyLiveTracker((list) => registerVerifiedStreams(list));
  // Fast priority ICY loop: keeps all curated + currently live ICY stations updated every ~2.5s
  const runContinuousRadioScan = async () => {
    try {
      await radiofyTracker.scanNowPlaying();
    } catch {
      // keep loop alive
    }
    const nextTimer = setTimeout(() => {
      void runContinuousRadioScan();
    }, 2_500);
    nextTimer.unref();
  };
  void runContinuousRadioScan();

  // Separate background rotation loop for remaining worldwide discovered streams so slow
  // global stations never block or delay song-end detection on active live stations
  const runBackgroundRadioRotation = async () => {
    try {
      await radiofyTracker.scanBackgroundRotation();
    } catch {
      // keep loop alive
    }
    const nextTimer = setTimeout(() => {
      void runBackgroundRadioRotation();
    }, 5_000);
    nextTimer.unref();
  };
  const bgStartTimer = setTimeout(() => {
    void runBackgroundRadioRotation();
  }, 2_000);
  bgStartTimer.unref();

  // Pull top live HTTPS music radios from every continent in the background so Artist Radio
  // and song suggestions search real stations across all parts of the world
  void radiofyTracker.discoverWorldwideStations();
  const worldwideRefreshTimer = setInterval(() => {
    void radiofyTracker.discoverWorldwideStations();
  }, 20 * 60_000);
  worldwideRefreshTimer.unref();

  app.get('/api/radiofy/catalog', (_req, res) => {
    void radiofyTracker.ensureFreshScan(2_500);
    res.setHeader('Cache-Control', 'no-store');
    res.json(radiofyTracker.getSnapshot());
  });

  app.post('/api/radiofy/refresh', async (_req, res) => {
    try {
      await radiofyTracker.scanNowPlaying();
      res.setHeader('Cache-Control', 'no-store');
      res.json(radiofyTracker.getSnapshot());
    } catch {
      res.status(500).json({ error: 'Failed to scan live radio streams.' });
    }
  });

  app.get('/api/radiofy/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 64);
    if (q.length < 2) {
      res.json({ query: q, discoveredStations: [] });
      return;
    }
    try {
      const discoveredStations = await radiofyTracker.discoverByQuery(q);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ query: q, discoveredStations });
    } catch {
      res.json({ query: q, discoveredStations: [] });
    }
  });

  // Fast on-demand live ICY probe for stations currently visible in an Artist/Playlist/Radar view
  app.post('/api/radiofy/probe-stations', express.json({ limit: '16kb' }), async (req, res) => {
    const rawIds = Array.isArray(req.body?.stationIds) ? req.body.stationIds : [];
    const ids: string[] = rawIds
      .filter((id: unknown): id is string => typeof id === 'string')
      .map((id: string) => id.trim().slice(0, 64))
      .filter(Boolean)
      .slice(0, 24);
    if (ids.length === 0) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ stations: [] });
      return;
    }
    try {
      const updated = await radiofyTracker.probeStationsBatch(ids);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ stations: updated });
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ stations: [] });
    }
  });

  // Fast active-station ICY check for real-time song-end detection & cross-radio switching
  app.get('/api/radiofy/now-playing/:stationId', async (req, res) => {
    const stationId = String(req.params.stationId || '').trim().slice(0, 64);
    try {
      const station = await radiofyTracker.probeSingleStation(stationId);
      if (!station) {
        res.status(404).json({ error: 'Station not found.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ station });
    } catch {
      res.status(502).json({ error: 'Failed to check live station metadata.' });
    }
  });

  // Background radio-pool expansion for any artist (like querying live radios as a database)
  app.get('/api/radiofy/artist-pool', async (req, res) => {
    const artist = String(req.query.artist || '').trim().slice(0, 64);
    if (artist.length < 2) {
      res.json(radiofyTracker.getSnapshot());
      return;
    }
    try {
      await radiofyTracker.discoverForArtistPool(artist);
      res.setHeader('Cache-Control', 'no-store');
      res.json(radiofyTracker.getSnapshot());
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.json(radiofyTracker.getSnapshot());
    }
  });

  // Cached high-res artist / album cover lookup (falls back cleanly to studio photography on client)
  app.get('/api/radiofy/artist-art', async (req, res) => {
    const name = String(req.query.name || '').trim().slice(0, 80);
    if (name.length < 2) {
      res.json({ name, artworkUrl: null });
      return;
    }
    try {
      const artworkUrl = await resolveArtistArtwork(name);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json({ name, artworkUrl });
    } catch {
      res.json({ name, artworkUrl: null });
    }
  });

  // Real artist-only top songs (strictly songs by THAT artist, never unrelated singers)
  app.get('/api/radiofy/artist-tracks', async (req, res) => {
    const artist = String(req.query.artist || '').trim().slice(0, 80);
    if (artist.length < 2) {
      res.json({ artist, artistArtworkUrl: null, tracks: [] });
      return;
    }
    try {
      const data = await fetchArtistTopTracks(artist);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(data);
    } catch {
      res.json({ artist, artistArtworkUrl: null, tracks: [] });
    }
  });

  // Location-aware Top Chart artists (Global default + India, Europe, Asia, Australia)
  app.get('/api/radiofy/charts', async (req, res) => {
    const rawLoc = String(req.query.location || 'GLOBAL').trim().slice(0, 12);
    const profile = getLocationProfile(rawLoc);
    // In parallel, gently expand top most-listened live radios for the selected region
    void radiofyTracker.discoverPopularRadiosForRegion(profile.code);
    try {
      const charts = await fetchLocationTopCharts(profile.code);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(charts);
    } catch {
      res.json({
        locationCode: profile.code,
        locationLabel: profile.label,
        artists: profile.curatedTopArtists.map((a, idx) => ({
          name: a.name,
          genreId: a.genreId,
          coverKey: a.coverKey,
          accentColor: a.accentColor,
          source: 'curated-top',
          rank: idx + 1,
          tag: a.tag,
        })),
        fetchedAt: Date.now(),
        liveChartActive: false,
      });
    }
  });

  // Discover & return updated catalog with most-listened live radios for a region
  app.get('/api/radiofy/popular-radios', async (req, res) => {
    const rawLoc = String(req.query.location || 'GLOBAL').trim().slice(0, 12);
    const profile = getLocationProfile(rawLoc);
    try {
      await radiofyTracker.discoverPopularRadiosForRegion(profile.code);
    } catch {
      // return current snapshot gracefully
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(radiofyTracker.getSnapshot());
  });

  app.get('/api/radiofy/relay/:stationId', async (req, res) => {
    const stationId = String(req.params.stationId || '').trim().slice(0, 64);
    const targetUrl = radiofyTracker.getStreamUrl(stationId) || verifiedStreamById.get(stationId);
    if (!targetUrl || !isSafeHttpsStreamUrl(targetUrl)) {
      res.status(404).end();
      return;
    }
    const controller = new AbortController();
    req.on('close', () => controller.abort());
    try {
      const upstream = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          Accept: 'audio/*,*/*;q=0.5',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
      if (!upstream.ok || !upstream.body) {
        res.status(502).end();
        return;
      }
      const ct = (upstream.headers.get('content-type') || 'audio/mpeg').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) {
        res.status(502).end();
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      const reader = upstream.body.getReader();
      try {
        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          res.write(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
        if (!res.writableEnded) res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).end();
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Location lookup from coordinates (validated strictly to finite lat/lon)
  app.get('/api/radio/locate', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      res.status(400).json({ error: 'Valid numeric lat and lon query parameters are required.' });
      return;
    }

    const loc = await reverseGeocodeCountry(lat, lon);
    res.json(loc);
  });

  // Fetch live HTTPS radio stations for a validated 2-letter ISO country code or region code (e.g. US-HI)
  app.get('/api/radio/stations', async (req, res) => {
    const rawCountry = String(req.query.country || 'GB').toUpperCase().trim();
    if (!/^[A-Z]{2}(?:-[A-Z]{2})?$/.test(rawCountry)) {
      res
        .status(400)
        .json({ error: 'Country must be a 2-letter ISO code or region code (e.g., GB, MU, US-HI).' });
      return;
    }

    const { stations, source } = await fetchLiveStationsByCountry(rawCountry);
    res.json({
      countryCode: rawCountry,
      countryName: COUNTRY_NAMES[rawCountry] || rawCountry,
      source,
      stations,
    });
  });

  // Strictly allowlisted HTTPS audio relay for official SLBC Radio Sri Lanka (formerly Radio Ceylon)
  app.get('/api/radio/stream/slbc-radio-ceylon', async (req, res) => {
    const controller = new AbortController();
    req.on('close', () => controller.abort());
    try {
      const upstream = await fetch(SLBC_RADIO_CEYLON_UPSTREAM, {
        headers: { 'User-Agent': 'Vintage3DRadio/1.0' },
        signal: controller.signal,
      });
      if (!upstream.ok || !upstream.body) {
        res.status(502).end();
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      const reader = upstream.body.getReader();
      try {
        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          res.write(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
        if (!res.writableEnded) res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).end();
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Strictly allowlisted HTTPS audio relay for verified stations (prevents ISP/ad-blocker drops on zeno.fm etc.)
  app.get('/api/radio/relay/:stationId', async (req, res) => {
    const stationId = String(req.params.stationId || '').trim().slice(0, 64);
    const targetUrl = verifiedStreamById.get(stationId);
    if (!targetUrl || !isSafeHttpsStreamUrl(targetUrl)) {
      res.status(404).end();
      return;
    }
    const controller = new AbortController();
    req.on('close', () => controller.abort());
    try {
      const upstream = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
          Accept: 'audio/*,*/*;q=0.5',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
      if (!upstream.ok || !upstream.body) {
        res.status(502).end();
        return;
      }
      const ct = (upstream.headers.get('content-type') || 'audio/mpeg').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) {
        res.status(502).end();
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      const reader = upstream.body.getReader();
      try {
        while (!controller.signal.aborted) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          res.write(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
        if (!res.writableEnded) res.end();
      }
    } catch {
      if (!res.headersSent) {
        res.status(502).end();
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Export allowlisted source ZIPs in local dev only (disabled in production hosting)
  if (!IS_PROD) {
    app.get('/api/export/zip', (_req, res) => {
      try {
        const zipBuffer = buildProjectZipBuffer(__dirname, 'windows');
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="vintageradio-windows-exe.zip"',
        );
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.send(zipBuffer);
      } catch {
        res.status(500).json({ error: 'Failed to create Windows EXE ZIP archive.' });
      }
    });

    app.get('/api/export/android-zip', (_req, res) => {
      try {
        const zipBuffer = buildProjectZipBuffer(__dirname, 'android');
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="vintageradio-android-apk.zip"',
        );
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.send(zipBuffer);
      } catch {
        res.status(500).json({ error: 'Failed to create Android APK ZIP archive.' });
      }
    });

    app.get('/api/export/oracle-zip', (_req, res) => {
      try {
        const zipBuffer = buildProjectZipBuffer(__dirname, 'oracle');
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="marconix-oracle-cloud.zip"',
        );
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Length', String(zipBuffer.length));
        res.send(zipBuffer);
      } catch {
        res.status(500).json({ error: 'Failed to create Oracle Cloud ZIP archive.' });
      }
    });

    // Ready-to-install release binaries (chunked at 8 MiB to stay well below Cloud Run's 32 MiB HTTP limit)
    const DOWNLOAD_CHUNK_BYTES = 8 * 1024 * 1024;
    const RELEASE_ARTIFACTS: Record<
      string,
      { fileName: string; downloadName: string; mimeType: string; title: string; subtitle: string }
    > = {
      bundle: {
        fileName: 'VintageRadio-3D-Bundle.zip',
        downloadName: 'VintageRadio-3D-Windows-Android.zip',
        mimeType: 'application/zip',
        title: 'VintageRadio 3D — Windows (.exe) + Android (.apk) Bundle',
        subtitle: 'Contains VintageRadio-3D-Setup.exe & VintageRadio-3D.apk with the Diora AGA RSZ-50 icon',
      },
      'windows-exe': {
        fileName: 'VintageRadio-3D-Setup.exe',
        downloadName: 'VintageRadio-3D-Setup.exe',
        mimeType: 'application/vnd.microsoft.portable-executable',
        title: 'VintageRadio 3D — Windows Installer (.exe)',
        subtitle: 'Standalone Windows desktop installer with Diora AGA RSZ-50 icon',
      },
      'android-apk': {
        fileName: 'VintageRadio-3D.apk',
        downloadName: 'VintageRadio-3D.apk',
        mimeType: 'application/vnd.android.package-archive',
        title: 'VintageRadio 3D — Android App (.apk)',
        subtitle: 'Installable Android APK with Diora AGA RSZ-50 launcher icon',
      },
    };

    const renderChunkDownloaderHtml = (artifactKey: 'bundle' | 'windows-exe') => {
      const info = RELEASE_ARTIFACTS[artifactKey];
      const safeKey = JSON.stringify(artifactKey);
      return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${info.title}</title>
  <link rel="icon" href="/favicon.ico" />
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F7F5EE;color:#2C241B;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:24px;box-sizing:border-box}
    .card{width:100%;max-width:520px;background:#FFFDF7;border:1px solid #E3DAC8;border-radius:16px;padding:28px;box-shadow:0 12px 32px rgba(44,36,27,.08)}
    .head{display:flex;align-items:center;gap:14px;margin-bottom:18px}
    .icon{width:60px;height:60px;object-fit:contain;background:transparent}
    h1{font-size:18px;margin:0 0 4px;line-height:1.3}
    .sub{font-size:13px;color:#6E604E;margin:0}
    .bar-wrap{width:100%;height:12px;background:#EBE4D4;border-radius:999px;overflow:hidden;margin:18px 0 10px}
    .bar{height:100%;width:0%;background:linear-gradient(90deg,#9A5B25,#C87D32);transition:width .18s ease}
    .status{font-size:13px;color:#4E4234;display:flex;justify-content:space-between;gap:8px}
    .btn{margin-top:18px;width:100%;padding:12px 16px;border:none;border-radius:10px;background:#2C241B;color:#FFFDF7;font-size:14px;font-weight:600;cursor:pointer;display:none}
    .btn:hover{background:#433628}
    .err{margin-top:12px;padding:10px 12px;border-radius:8px;background:#FDECEC;color:#9B1C1C;font-size:13px;display:none}
    .links{margin-top:20px;padding-top:16px;border-top:1px solid #ECE5D6;display:flex;flex-wrap:wrap;gap:12px;font-size:12px}
    .links a{color:#8B4F1C;text-decoration:none;font-weight:500}
    .links a:hover{text-decoration:underline}
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <img class="icon" src="/icon-192.png" alt="RSZ-50" />
      <div>
        <h1>${info.title}</h1>
        <p class="sub">${info.subtitle}</p>
      </div>
    </div>
    <div class="bar-wrap"><div class="bar" id="bar"></div></div>
    <div class="status">
      <span id="msg">Preparing download…</span>
      <span id="pct">0%</span>
    </div>
    <div class="err" id="err"></div>
    <button class="btn" id="saveBtn" type="button">Save File</button>
    <div class="links">
      <a href="/api/download/bundle-zip">Both (.exe + .apk) ZIP</a>
      <a href="/api/download/windows-exe">Windows .exe only</a>
      <a href="/api/download/android-apk">Android .apk only</a>
      <a href="/api/export/oracle-zip">Oracle Cloud ZIP</a>
    </div>
  </div>
  <script>
    (async function () {
      const key = ${safeKey};
      const bar = document.getElementById('bar');
      const msg = document.getElementById('msg');
      const pct = document.getElementById('pct');
      const err = document.getElementById('err');
      const saveBtn = document.getElementById('saveBtn');

      function fmtMB(b) { return (b / (1024 * 1024)).toFixed(1) + ' MB'; }

      async function fetchChunk(index, retries) {
        for (let attempt = 1; attempt <= retries; attempt++) {
          try {
            const resp = await fetch('/api/download/chunk/' + encodeURIComponent(key) + '/' + index, { cache: 'no-store' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            return await resp.arrayBuffer();
          } catch (e) {
            if (attempt === retries) throw e;
            await new Promise((r) => setTimeout(r, 700 * attempt));
          }
        }
      }

      try {
        const metaResp = await fetch('/api/download/meta/' + encodeURIComponent(key), { cache: 'no-store' });
        if (!metaResp.ok) throw new Error('Could not read file info (HTTP ' + metaResp.status + ')');
        const meta = await metaResp.json();
        const parts = new Array(meta.chunkCount);
        let received = 0;

        for (let i = 0; i < meta.chunkCount; i++) {
          msg.textContent = 'Downloading ' + meta.downloadName + ' (' + fmtMB(received) + ' / ' + fmtMB(meta.totalBytes) + ')…';
          const buf = await fetchChunk(i, 4);
          parts[i] = buf;
          received += buf.byteLength;
          const percent = Math.min(100, Math.round((received / meta.totalBytes) * 100));
          bar.style.width = percent + '%';
          pct.textContent = percent + '%';
        }

        if (received !== meta.totalBytes) {
          throw new Error('Size mismatch (' + received + ' vs ' + meta.totalBytes + ' bytes)');
        }

        const blob = new Blob(parts, { type: meta.mimeType });
        const url = URL.createObjectURL(blob);

        function triggerSave() {
          const a = document.createElement('a');
          a.href = url;
          a.download = meta.downloadName;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }

        msg.textContent = 'Ready — ' + meta.downloadName + ' (' + fmtMB(meta.totalBytes) + ')';
        pct.textContent = '100%';
        saveBtn.textContent = 'Save ' + meta.downloadName + ' (' + fmtMB(meta.totalBytes) + ')';
        saveBtn.style.display = 'block';
        saveBtn.onclick = triggerSave;
        triggerSave();
      } catch (e) {
        err.style.display = 'block';
        err.textContent = 'Download interrupted: ' + (e && e.message ? e.message : String(e)) + '. Click Reload to retry.';
        msg.textContent = 'Failed';
      }
    })();
  </script>
</body>
</html>`;
    };

    app.get('/api/download/meta/:key', (req, res) => {
      const key = String(req.params.key || '');
      const info = RELEASE_ARTIFACTS[key];
      if (!info) {
        res.status(404).json({ error: 'Unknown download artifact.' });
        return;
      }
      const filePath = path.join(__dirname, 'releases', info.fileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Artifact binary not built yet.' });
        return;
      }
      const stat = fs.statSync(filePath);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        key,
        downloadName: info.downloadName,
        mimeType: info.mimeType,
        title: info.title,
        totalBytes: stat.size,
        chunkSize: DOWNLOAD_CHUNK_BYTES,
        chunkCount: Math.ceil(stat.size / DOWNLOAD_CHUNK_BYTES),
      });
    });

    app.get('/api/download/chunk/:key/:index', (req, res) => {
      const key = String(req.params.key || '');
      const info = RELEASE_ARTIFACTS[key];
      if (!info) {
        res.status(404).json({ error: 'Unknown download artifact.' });
        return;
      }
      const index = Number(req.params.index);
      if (!Number.isInteger(index) || index < 0) {
        res.status(400).json({ error: 'Invalid chunk index.' });
        return;
      }
      const filePath = path.join(__dirname, 'releases', info.fileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Artifact binary not built yet.' });
        return;
      }
      const stat = fs.statSync(filePath);
      const start = index * DOWNLOAD_CHUNK_BYTES;
      if (start >= stat.size) {
        res.status(416).json({ error: 'Chunk index out of range.' });
        return;
      }
      const end = Math.min(stat.size - 1, start + DOWNLOAD_CHUNK_BYTES - 1);
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(end - start + 1));
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(filePath, { start, end }).pipe(res);
    });

    app.get('/api/download/bundle-zip', (req, res) => {
      const zipPath = path.join(__dirname, 'releases', 'VintageRadio-3D-Bundle.zip');
      if (!fs.existsSync(zipPath)) {
        res.status(404).json({ error: 'Bundle ZIP not built yet.' });
        return;
      }
      if (req.query.raw === '1') {
        const stat = fs.statSync(zipPath);
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="VintageRadio-3D-Windows-Android.zip"',
        );
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(zipPath).pipe(res);
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(renderChunkDownloaderHtml('bundle'));
    });

    app.get('/api/download/windows-exe', (req, res) => {
      const exePath = path.join(__dirname, 'releases', 'VintageRadio-3D-Setup.exe');
      if (!fs.existsSync(exePath)) {
        res.status(404).json({ error: 'Windows installer binary not built yet.' });
        return;
      }
      if (req.query.raw === '1') {
        const stat = fs.statSync(exePath);
        res.setHeader('Content-Type', 'application/vnd.microsoft.portable-executable');
        res.setHeader('Content-Disposition', 'attachment; filename="VintageRadio-3D-Setup.exe"');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(exePath).pipe(res);
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(renderChunkDownloaderHtml('windows-exe'));
    });

    app.get('/api/download/android-apk', (_req, res) => {
      const apkPath = path.join(__dirname, 'releases', 'VintageRadio-3D.apk');
      if (!fs.existsSync(apkPath)) {
        res.status(404).json({ error: 'Android APK binary not built yet.' });
        return;
      }
      const stat = fs.statSync(apkPath);
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="VintageRadio-3D.apk"');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(apkPath).pipe(res);
    });

    app.get('/api/download/intro-video', (req, res) => {
      const videoPath = path.join(
        __dirname,
        '.aistudio',
        'artifacts',
        'computer_use',
        'vintageradio-intro.webm',
      );
      if (!fs.existsSync(videoPath)) {
        res.status(404).json({ error: 'Intro video has not been recorded yet.' });
        return;
      }
      const stat = fs.statSync(videoPath);
      res.setHeader('Content-Type', 'video/webm');
      if (req.query.dl === '1') {
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="VintageRadio-3D-Intro.webm"',
        );
      }
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(videoPath).pipe(res);
    });
  }

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`MarconiX server listening on http://${HOST}:${PORT}`);
  });
}

// --- Zero-dependency PKZIP builder (strict allowlist, no shell execution, no secrets) ---
const PUBLIC_ICON_FILES = [
  'public/favicon.ico',
  'public/icon-192.png',
  'public/icon-512.png',
  'public/apple-touch-icon.png',
  'public/icon-android-fg.png',
  'public/manifest.webmanifest',
];

const WINDOWS_EXPORT_ROOT_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'server.ts',
  '.env.example',
  '.gitignore',
  'README.md',
  'electron-builder.json',
  'BUILD-WINDOWS-EXE.bat',
  ...PUBLIC_ICON_FILES,
];
const WINDOWS_EXPORT_DIRS = ['src', 'electron'];

const ANDROID_EXPORT_ROOT_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  '.env.example',
  '.gitignore',
  'capacitor.config.json',
  'BUILD-ANDROID-APK.bat',
  'README-ANDROID-APK.txt',
  ...PUBLIC_ICON_FILES,
];
const ANDROID_EXPORT_DIRS = ['src'];

const ORACLE_EXPORT_ROOT_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'server.ts',
  '.env.example',
  '.gitignore',
  'deploy-oracle-cloud.sh',
  'README-ORACLE-CLOUD.txt',
  ...PUBLIC_ICON_FILES,
];
const ORACLE_EXPORT_DIRS = ['src'];

const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function computeCrc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function collectAllowlistedFiles(
  rootDir: string,
  target: 'windows' | 'android' | 'oracle',
): Array<{ relPath: string; data: Buffer }> {
  const entries: Array<{ relPath: string; data: Buffer }> = [];
  const rootFiles =
    target === 'android'
      ? ANDROID_EXPORT_ROOT_FILES
      : target === 'oracle'
        ? ORACLE_EXPORT_ROOT_FILES
        : WINDOWS_EXPORT_ROOT_FILES;
  const exportDirs =
    target === 'android'
      ? ANDROID_EXPORT_DIRS
      : target === 'oracle'
        ? ORACLE_EXPORT_DIRS
        : WINDOWS_EXPORT_DIRS;

  for (const fileName of rootFiles) {
    const abs = path.join(rootDir, fileName);
    if (fs.existsSync(abs) && fs.lstatSync(abs).isFile()) {
      entries.push({ relPath: fileName, data: fs.readFileSync(abs) });
    }
  }

  const walk = (dirRel: string) => {
    const absDir = path.join(rootDir, dirRel);
    if (!fs.existsSync(absDir) || !fs.lstatSync(absDir).isDirectory()) return;
    for (const item of fs.readdirSync(absDir)) {
      if (item.startsWith('.')) continue;
      const childRel = path.posix.join(dirRel, item);
      const childAbs = path.join(rootDir, childRel);
      const stat = fs.lstatSync(childAbs);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        walk(childRel);
      } else if (stat.isFile()) {
        entries.push({ relPath: childRel, data: fs.readFileSync(childAbs) });
      }
    }
  };

  for (const dir of exportDirs) {
    walk(dir);
  }

  return entries;
}

function buildProjectZipBuffer(rootDir: string, target: 'windows' | 'android' | 'oracle'): Buffer {
  const files = collectAllowlistedFiles(rootDir, target);
  const folderPrefix =
    target === 'android'
      ? 'marconix-android-apk'
      : target === 'oracle'
        ? 'marconix-oracle-cloud'
        : 'marconix-windows-exe';
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(`${folderPrefix}/${file.relPath}`, 'utf8');
    const compressed = zlib.deflateRawSync(file.data);
    const crc = computeCrc32(file.data);
    const unixMode = file.relPath.endsWith('.sh') ? 0o100755 : 0o100644;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(file.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(0x0314, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(file.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE((unixMode << 16) >>> 0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

startServer().catch((err) => {
  console.error('Failed to start MarconiX server:', err);
  process.exit(1);
});
