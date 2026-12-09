import { GENRE_MAP, RADIOFY_GENRES } from './catalogSeed';
import {
  CountryInfo,
  resolveCountryQuery,
  stationMatchesCountry,
} from './countries';
import {
  getAllCuratedRegionArtists,
  getArtistGenreHint,
  LocationChartArtist,
  stationMatchesRegion,
} from './locationCharts';
import {
  CustomPlaylist,
  LikedTrackItem,
  RadiofyArtist,
  RadiofyGenreId,
  RadiofyGenreMeta,
  RadiofyPlaylist,
  RadiofyStation,
} from './types';

export interface ParsedIcyTitle {
  artist: string;
  title: string;
  rawStreamTitle: string;
}

const JINGLE_PATTERNS = [
  /^commercial$/i,
  /^advertisement$/i,
  /^ad\s*break$/i,
  /^station\s*id$/i,
  /^live\s*stream$/i,
  /^unknown(\s*-\s*unknown)?$/i,
  /^stream$/i,
  /^https?:\/\//i,
  /^www\./i,
  /\bthis\s+station\b/i,
  /\b181\.fm\b/i,
  /\btunein\b/i,
  /\blisten\s+live\b/i,
  /\bspot\s+break\b/i,
  /\bpromo\b/i,
  /^\d+(?:\s*[-–—|]\s*\d+)?$/,
  /\bnrjaudio_\d+\b/i,
  /^(?:news|weather|traffic|sports|jingle|break|test|live|sukhmani\s*sahib|gurbani|kirtan|ardas|katha|rehras\s*sahib)$/i,
  /\bepisode\s+\d+\b/i,
  /\b\d{2}-\d{2}-\d{4}\b/,
  /\b(?:yt1s|y2mate|mp3juice|savefrom|snapinsta|ssyoutube)\.[a-z]{2,4}\b/i,
];

const KNOWN_ARTIST_HINT_RX =
  /\b(amaal\s+mall?ik|armaan\s+malik|b\s*praak|sunanda\s+sharma|jaani|pritam|arijit\s+singh|shreya\s+ghoshal|sonu\s+nigam|udit\s+narayan|alka\s+yagnik|kumar\s+sanu|kishore\s+kumar|mohammed\s+rafi|mohd\.?\s+rafi|lata\s+mangeshkar|asha\s+bhosle|mukesh|hemlata|atif\s+aslam|rahat\s+fateh\s+ali\s+khan|nusrat\s+fateh\s+ali\s+khan|jagjit\s+singh|diljit\s+dosanjh|karan\s+aujla|ap\s+dhillon|sidhu\s+moose\s+wala|jubin\s+nautiyal|neha\s+kakkar|vishal\s+mishra|vishal\s+dadlani|sukhwinder\s+singh|badshah|guru\s+randhawa|darshan\s+raval|mohit\s+chauhan|a\.?\s*r\.?\s*rahman|anirudh|sunidhi\s+chauhan|shaan|abhijeet|kavita\s+krishnamurthy|manna\s+dey|sachet\s+tandon|parampara|honey\s+singh|mika\s+singh|the\s+weeknd|taylor\s+swift|drake|billie\s+eilish|bruno\s+mars|dua\s+lipa|ed\s+sheeran|coldplay|bad\s+bunny|bts|blackpink|tame\s+impala|kylie\s+minogue)\b/i;

function toReadableCase(text: string): string {
  // Convert pure ALL-CAPS Bollywood film/song titles like "AAKE SIDHI LAGI" to clean Title Case
  const letters = text.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 6 && letters === letters.toUpperCase()) {
    return text
      .toLowerCase()
      .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase());
  }
  return text;
}

function cleanMetadataPiece(value: string): string {
  const cleaned = value
    .replace(/`/g, "'")
    .replace(/\s*\|\s*FM4\b.*$/i, '')
    .replace(/\s*\.\.\.+\s*[^(\n]{2,40}\((?:tribute|cover|sung\s+by)[^)]*\)/gi, '')
    .replace(/\s*\(\s*(?:tribute\s+to|cover\s+by)[^)]*\)\s*/gi, ' ')
    .replace(/\s*\[(?:clean|explicit|full\s*song|hd|hq|official[^\]]*|\d+\s*kbps)\]\s*/gi, ' ')
    .replace(
      /\s*\((?:official\s*(?:video|audio)|hd|hq|remastered\s*\d*|raag\.fm|full\s*song|full\s*video|full\s*audio|eng(?:lish)?\s*sub(?:titles?)?|audio|video|with\s*lyrics?|(?:clean\s*)?radio\s*edit|clean|explicit|soundtrack\s*version|original\s+motion\s+picture\s+soundtrack|[^()]{2,55}\s*\/\s*soundtrack\s*version)\)\s*/gi,
      ' ',
    )
    .replace(/\s+(?:with\s+lyrics?|lyric\s+video|full\s+song|official\s+video|official\s+audio)\b.*$/gi, '')
    .replace(/_[A-Za-z0-9_-]{8,14}$/g, '')
    .replace(/\s*-\d{10,}$/g, '')
    .replace(/\s*;\s*/g, ', ')
    .replace(/,(\S)/g, ', $1')
    .replace(/\s+(?:f\/|ftg\.?)\s*/gi, ' feat. ')
    .replace(/^["']+|\s*["']+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return toReadableCase(cleaned);
}

/**
 * Parses an Icecast/Shoutcast `StreamTitle` string (e.g. "Kishore Kumar - Mere Sapnon Ki Rani")
 * into structured `{ artist, title }`. Returns `null` for empty strings, ads, or pure station promos.
 */
export function parseIcyStreamTitle(
  rawStreamTitle: string,
  stationName?: string,
  featuredArtists: string[] = [],
): ParsedIcyTitle | null {
  const normalized = String(rawStreamTitle || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized || normalized.length < 3) return null;

  for (const rx of JINGLE_PATTERNS) {
    if (rx.test(normalized)) return null;
  }

  if (stationName && normalized.toLowerCase() === stationName.trim().toLowerCase()) {
    return null;
  }

  // Strip trailing FM show pipes like "Artist - Song | FM4 Sunny Side Up" before dash splitting
  const withoutShowSuffix = normalized.replace(/\s+\|\s+(?:FM4|BBC|AIR|Radio|Show)\b.*$/i, '').trim();

  // Standard "Artist - Song Title" or "Artist – Song Title" or "Artist | Song Title"
  const dashSplit = withoutShowSuffix.split(/\s+[-–—|]\s+/);
  if (dashSplit.length >= 2) {
    const leftRaw = dashSplit[0];
    const rightRaw = dashSplit.slice(1).join(' - ');
    const left = cleanMetadataPiece(leftRaw);
    const right = cleanMetadataPiece(rightRaw);

    if (left.length >= 2 && right.length >= 2) {
      // Reject duplicate left === right junk like "5639 - 5639", "nrjaudio_573035 - nrjaudio_573035", "Kranti Part 1 - Kranti Part 1"
      if (left.toLowerCase() === right.toLowerCase()) {
        if (/^\d+$|\bpart\s*\d+\b|\bnrjaudio/i.test(left)) {
          return null;
        }
        return { artist: '', title: left, rawStreamTitle: normalized };
      }

      if (stationName && left.toLowerCase() === stationName.trim().toLowerCase()) {
        return { artist: '', title: right, rawStreamTitle: normalized };
      }

      const leftLower = left.toLowerCase();
      const rightLower = right.toLowerCase();
      const matchedLeftArtist = featuredArtists.find((fa) =>
        leftLower.includes(fa.toLowerCase()),
      );
      const matchedRightArtist = featuredArtists.find((fa) =>
        rightLower.includes(fa.toLowerCase()),
      );

      // Dedicated single-artist station (e.g. "Mohammed Rafi Radio", "Kishore Kumar Hits Radio")
      const isDedicatedSingleArtistStation = Boolean(
        stationName &&
          featuredArtists.length > 0 &&
          stationName.toLowerCase().includes(featuredArtists[0].toLowerCase()),
      );

      if (isDedicatedSingleArtistStation && !matchedLeftArtist) {
        const dedicated = canonicalizeArtistName(featuredArtists[0]);
        // Case 1: "MOVIE NAME - SONG NAME" in ALL CAPS (e.g. "MAN PASAND - MAN MANI SE HARGIZ")
        if (leftRaw === leftRaw.toUpperCase() && /[A-Z]{3,}/.test(leftRaw)) {
          return {
            artist: dedicated,
            title: `${right} (${left})`,
            rawStreamTitle: normalized,
          };
        }
        // Case 2: "Song Title (Eng Sub) [Full Song] - MovieName_ytid" (e.g. "Chahoonga Main Tujhe Saanj Savere - Dosti")
        const rightFirstSegment = cleanMetadataPiece(dashSplit[1]);
        const leftLooksLikeSong = left.split(/\s+/).length >= 3 || /\[full\s*song\]|\(eng\s*sub\)|with\s+lyrics/i.test(leftRaw);
        const rightLooksLikeMovie = rightFirstSegment.split(/\s+/).length <= 3 && !KNOWN_ARTIST_HINT_RX.test(rightFirstSegment);
        if (leftLooksLikeSong && rightLooksLikeMovie) {
          return {
            artist: dedicated,
            title: `${left} (${rightFirstSegment})`,
            rawStreamTitle: normalized,
          };
        }
      }

      // Handle reversed "Song Title - Artist Name" (e.g. "Hua Hai Aaj Pehli Var - Amaal Malik" or
      // "Baarish Ki Jaaye - B Praak Ft Nawazuddin Siddiqui - Jaani - Arvindr Khaira - DM")
      const rightFirstCredit = cleanMetadataPiece(dashSplit[1]);
      const rightHasKnownArtist =
        Boolean(matchedRightArtist) || KNOWN_ARTIST_HINT_RX.test(rightFirstCredit);
      const leftHasKnownArtist =
        Boolean(matchedLeftArtist) || KNOWN_ARTIST_HINT_RX.test(left);

      if (rightHasKnownArtist && !leftHasKnownArtist) {
        // Drop video credits/actors after the singer name on reversed "Song - Singer, Actor" tags
        let cleanRightArtist = rightFirstCredit;
        const knownMatch = rightFirstCredit.match(KNOWN_ARTIST_HINT_RX);
        if (matchedRightArtist) {
          cleanRightArtist = canonicalizeArtistName(matchedRightArtist);
        } else if (dashSplit.length >= 3 && knownMatch) {
          cleanRightArtist = canonicalizeArtistName(knownMatch[0]);
        } else {
          cleanRightArtist = canonicalizeArtistName(rightFirstCredit);
        }
        return { artist: cleanRightArtist, title: left, rawStreamTitle: normalized };
      }

      return { artist: canonicalizeArtistName(left), title: right, rawStreamTitle: normalized };
    }
  }

  // Handle "Song Title by Artist"
  const byMatch = withoutShowSuffix.match(/^(.{2,80})\s+by\s+(.{2,60})$/i);
  if (byMatch) {
    const title = cleanMetadataPiece(byMatch[1]);
    const artist = canonicalizeArtistName(cleanMetadataPiece(byMatch[2]));
    if (artist.length >= 2 && title.length >= 2) {
      return { artist, title, rawStreamTitle: normalized };
    }
  }

  // Fallback: single song title without explicit artist delimiter
  const cleaned = cleanMetadataPiece(withoutShowSuffix);
  if (cleaned.length < 3) return null;
  for (const rx of JINGLE_PATTERNS) {
    if (rx.test(cleaned)) return null;
  }
  return {
    artist: '',
    title: cleaned,
    rawStreamTitle: normalized,
  };
}

export function normalizeTextKey(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes common Indian & international artist spelling variants returned by ICY tags
 * or music metadata lookups (e.g. "Mohd. Rafi" -> "Mohammed Rafi", "지코 (ZICO)" -> "ZICO").
 */
export function canonicalizeArtistName(rawArtist: string): string {
  let trimmed = String(rawArtist || '')
    .replace(/`/g, "'")
    .replace(/\s*;\s*/g, ', ')
    .replace(/,(\S)/g, ', $1')
    .replace(/\s+(?:f\/|ftg\.?)\s*/gi, ' feat. ')
    .replace(/^[.,;:/\-\s]+/, '')
    .trim();
  if (!trimmed) return '';

  // Convert "아이유 (IU)" or "지코 (ZICO)" (non-Latin script followed by parenthesized Latin alias) -> "IU" / "ZICO"
  const nonLatinWithAlias = trimmed.match(/^[^\u0000-\u007F]+\s*\(([A-Za-z0-9][A-Za-z0-9 .&'-]{1,30})\)$/);
  if (nonLatinWithAlias) {
    trimmed = nonLatinWithAlias[1].trim();
  }

  return trimmed
    .replace(/\b(?:mohd\.?|mohammad|md\.?)\s+rafi\b/gi, 'Mohammed Rafi')
    .replace(/\b(?:a\.?\s*r\.?)\s+rahman\b/gi, 'A.R. Rahman')
    .replace(/\b(?:r\.?\s*d\.?)\s+burman\b/gi, 'R.D. Burman')
    .replace(/\b(?:s\.?\s*d\.?)\s+burman\b/gi, 'S.D. Burman')
    .replace(/\b(?:o\.?\s*p\.?)\s+nayyar\b/gi, 'O.P. Nayyar')
    .replace(/\bamaal\s+malik\b/gi, 'Amaal Mallik')
    .replace(/\bthe\s+weekend\b/gi, 'The Weeknd')
    .replace(/\s+/g, ' ')
    .trim();
}

export function artistSlug(artistName: string): string {
  return (
    'artist-' +
    normalizeTextKey(artistName)
      .replace(/\s+/g, '-')
      .slice(0, 48)
  );
}

const DEDICATED_RADIO_STOPWORDS = new Set([
  'exclusively',
  'exclusive',
  'radio',
  'fm',
  'am',
  'hits',
  'hit',
  'songs',
  'song',
  'music',
  'only',
  'pure',
  'classic',
  'classics',
  'best',
  'of',
  'channel',
  'stream',
  'station',
  'live',
  'nonstop',
  'non',
  'stop',
  '24',
  '7',
  '247',
  'fan',
  'club',
  'mix',
  'tribute',
  'golden',
  'evergreen',
  'hd',
  'online',
  'by',
  'all',
  'just',
  'simply',
  'the',
  'my',
  'mega',
  'super',
  'top',
  'official',
  'ultimate',
  'essential',
  'essentials',
  'greatest',
  'superhits',
  'special',
  'world',
  'india',
  'hindi',
  'bollywood',
  'retro',
  'melodies',
  'love',
  'romantic',
  'collection',
  'archives',
  'jukebox',
  '100',
]);

/**
 * Returns true ONLY if `stationName` is explicitly a dedicated single-artist radio station
 * (e.g. "Exclusively Drake", "Kishore Kumar Hits Radio", "Arijit Singh Radio").
 * Rejects unrelated stations that merely share a first/last name or venue (e.g. "Drake Hall Memphis").
 */
export function isDedicatedArtistStationName(
  stationName: string,
  artistName: string,
): boolean {
  const nameKey = normalizeTextKey(stationName);
  const artistKey = normalizeTextKey(artistName);
  if (!nameKey || !artistKey || artistKey.length < 3) return false;

  const paddedName = ` ${nameKey} `;
  const paddedArtist = ` ${artistKey} `;
  if (!paddedName.includes(paddedArtist)) return false;

  const remainder = paddedName
    .replace(paddedArtist, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  // Must have at least one radio/music word OR equal the artist name exactly,
  // and every remaining word must be a legitimate radio/music descriptor.
  return remainder.every((word) => DEDICATED_RADIO_STOPWORDS.has(word));
}

/**
 * Checks whether a station is actively playing or dedicated to a target artist right now.
 * Returns a relevance tier score:
 * - 100: Live ICY track currently playing this artist right now
 * - 75: Dedicated single-artist station (when ICY hasn't reported a different artist)
 * - 0: Not currently playing this artist
 */
export function scoreStationForArtist(station: RadiofyStation, artistQuery: string): number {
  const target = normalizeTextKey(artistQuery);
  if (!target || target.length < 2) return 0;

  const npArtist = normalizeTextKey(station.nowPlaying.artist);
  const npTitle = normalizeTextKey(station.nowPlaying.title);

  const artistHit = (haystack: string): boolean => {
    if (!haystack) return false;
    const paddedHaystack = ` ${haystack} `;
    const paddedTarget = ` ${target} `;
    if (
      paddedHaystack.includes(paddedTarget) ||
      (target.length >= 5 &&
        haystack.length >= 5 &&
        ` ${target} `.includes(` ${haystack} `))
    ) {
      return true;
    }
    // Multi-word partial match (e.g. "kishore kumar" matches "kishore")
    const targetTokens = target.split(' ').filter((w) => w.length >= 4);
    if (targetTokens.length >= 2) {
      return targetTokens.every((tok) => paddedHaystack.includes(` ${tok} `));
    }
    return false;
  };

  if (station.nowPlaying.source === 'icy-live') {
    if (artistHit(npArtist) || (!npArtist && artistHit(npTitle))) {
      return 100;
    }
    // If ICY clearly reports a DIFFERENT live artist right now (e.g. the Drake song ended
    // and the station moved on to SZA), drop it from Live On Air immediately!
    if (npArtist) {
      return 0;
    }
  }

  if (isDedicatedArtistStationName(station.name, artistQuery)) {
    return 75;
  }

  return 0;
}

const GENERIC_PROGRAM_ARTIST_RX =
  /^(live broadcast|various artists|unknown|retro bollywood|bollywood classics|bollywood hits|bollywood dil se|vividh bharati live|air fm gold live|air fm rainbow live|punjabi broadcast|news|sukhmanisahib|bbc radio \d+|bbc radio 6 music|deutschlandfunk|npr|rnz national)$|\.(?:fm|com|net|org|radio|in|uk)\b|\b(?:listen\.fm|181\.fm|zeno\.fm|shoutcast|icecast|streamguys|nrjaudio_\d+|part\s*\d+|episode\s*\d+|full\s*song|eng\s*sub)\b/i;

export function isValidArtistName(name: string): boolean {
  const s = name.trim();
  if (s.length < 2 || s.length > 38) return false;
  if (/^\d+$/.test(s)) return false;
  if (/[_[\]{}|]/.test(s)) return false;
  if (s.split(/\s+/).length > 5) return false;
  if (GENERIC_PROGRAM_ARTIST_RX.test(s)) return false;
  return true;
}

/**
 * Checks whether a station is scheduled/known to rotate a target artist in the future
 * (based on featuredArtists, tags, recentTracks, or station name), regardless of who
 * is singing at this exact second. Used to populate the "Up Next · Watching & Scheduled"
 * background radio pool.
 */
export function scoreStationRotationForArtist(
  station: RadiofyStation,
  artistQuery: string,
): number {
  const target = normalizeTextKey(artistQuery);
  if (!target || target.length < 2) return 0;

  const hit = (haystack: string): boolean => {
    if (!haystack) return false;
    if (
      haystack.includes(target) ||
      (target.length >= 5 && target.includes(haystack) && haystack.length >= 5)
    ) {
      return true;
    }
    const targetTokens = target.split(' ').filter((w) => w.length >= 4);
    if (targetTokens.length >= 2) {
      return targetTokens.every((tok) => haystack.includes(tok));
    }
    return false;
  };

  if (
    station.recentTracks.some(
      (t) => hit(normalizeTextKey(t.artist)) || hit(normalizeTextKey(t.title)),
    )
  ) {
    return 80;
  }
  if (hit(normalizeTextKey(station.name))) {
    return 70;
  }
  if (station.featuredArtists.some((a) => hit(normalizeTextKey(a)))) {
    return 55;
  }
  if (station.tags.some((t) => hit(normalizeTextKey(t)))) {
    return 35;
  }
  return 0;
}

/**
 * Splits collaborative credit strings like "Kishore Kumar & Lata Mangeshkar",
 * "Alka Yagnik; Abhijeet", or "Silk City ftg. Dua Lipa" into clean individual artist names.
 */
export function splitArtistNames(rawArtist: string): string[] {
  const cleaned = canonicalizeArtistName(rawArtist);
  if (!cleaned) return [];
  if (GENERIC_PROGRAM_ARTIST_RX.test(cleaned)) return [];
  return cleaned
    .split(/\s*(?:&|,|;|\b(?:featuring|feat|ftg|ft)\.(?=\s|$)|\b(?:featuring|feat|ftg|ft)\b|\bf\/|\bx\b|\band\b|\+)\s*/i)
    .map((s) => canonicalizeArtistName(s))
    .filter((s) => isValidArtistName(s));
}

const PRESERVED_GROUP_ARTISTS = new Set([
  'simon and garfunkel',
  'simon garfunkel',
  'hall oates',
  'daryl hall john oates',
  'earth wind fire',
  'florence the machine',
  'florence and the machine',
  'mumford sons',
  'above beyond',
  'kool the gang',
  'kc and the sunshine band',
  'belle and sebastian',
  'chase status',
  'vishal shekhar',
]);

/**
 * Extracts the primary/lead artist from a possibly collaborative credit string
 * (e.g. "The Weeknd, JENNIE and Lily Rose Depp" -> "The Weeknd") while keeping
 * well-known single-entity bands/duos intact.
 */
export function extractPrimaryArtistName(rawArtist: string): string {
  const cleaned = canonicalizeArtistName(rawArtist);
  if (!cleaned) return '';
  if (PRESERVED_GROUP_ARTISTS.has(normalizeTextKey(cleaned))) {
    return cleaned;
  }
  const names = splitArtistNames(cleaned);
  if (names.length > 0) return names[0];
  return cleaned;
}

export function deduplicateLiveArtistStations(stations: RadiofyStation[]): RadiofyStation[] {
  const seenLiveTitles = new Set<string>();
  const unique: RadiofyStation[] = [];
  for (const st of stations) {
    if (st.nowPlaying.source === 'icy-live') {
      const titleKey = normalizeTextKey(st.nowPlaying.title);
      if (titleKey.length >= 4) {
        if (seenLiveTitles.has(titleKey)) continue;
        seenLiveTitles.add(titleKey);
      }
    }
    unique.push(st);
  }
  return unique;
}

/**
 * Dynamically extracts all tracked artists across the radio catalog, ranked by
 * active live-ICY matches and exact live radio count (matching Artist Radio playlists 1:1).
 */
export function extractArtistsFromCatalog(stations: RadiofyStation[]): RadiofyArtist[] {
  const map = new Map<
    string,
    {
      name: string;
      genreId: RadiofyGenreId;
      accentColor: string;
      coverKey: RadiofyStation['coverKey'];
      trackedStationIds: Set<string>;
      liveStationList: Array<{ st: RadiofyStation; score: number }>;
      liveStationIdSet: Set<string>;
      liveIcyCount: number;
      currentSongs: Array<{
        stationId: string;
        stationName: string;
        title: string;
        isLiveIcy: boolean;
      }>;
    }
  >();

  const upsert = (
    artistName: string,
    station: RadiofyStation,
    isLiveIcy: boolean,
    isCurrent: boolean,
  ) => {
    const canonical = canonicalizeArtistName(artistName);
    const key = normalizeTextKey(canonical);
    if (!key || !isValidArtistName(canonical)) return;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        name: canonical,
        genreId: station.genreId,
        accentColor: station.accentColor,
        coverKey: station.coverKey,
        trackedStationIds: new Set<string>(),
        liveStationList: [],
        liveStationIdSet: new Set<string>(),
        liveIcyCount: 0,
        currentSongs: [],
      };
      map.set(key, entry);
    }
    entry.trackedStationIds.add(station.id);

    const directScore = scoreStationForArtist(station, canonical);
    if (directScore >= 75 && !entry.liveStationIdSet.has(station.id)) {
      entry.liveStationIdSet.add(station.id);
      entry.liveStationList.push({ st: station, score: directScore });
    }
    if (isLiveIcy && directScore >= 100) {
      entry.liveIcyCount += 1;
    }
    if (isCurrent && !entry.currentSongs.some((s) => s.stationId === station.id)) {
      entry.currentSongs.push({
        stationId: station.id,
        stationName: station.name,
        title: station.nowPlaying.title,
        isLiveIcy,
      });
    }
  };

  for (const st of stations) {
    const npNames = splitArtistNames(st.nowPlaying.artist);
    for (const name of npNames) {
      upsert(name, st, st.nowPlaying.source === 'icy-live', true);
    }
    for (const feat of st.featuredArtists) {
      upsert(feat, st, false, false);
    }
    for (const recent of st.recentTracks) {
      for (const name of splitArtistNames(recent.artist)) {
        upsert(name, st, false, false);
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => {
      const genre = GENRE_MAP[entry.genreId];
      // Use the exact same ordering & live-title deduplication as buildArtistRadioPlaylist
      const sortedLive = entry.liveStationList
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return b.st.listenersScore - a.st.listenersScore;
        })
        .map((x) => x.st);
      const dedupedLive = deduplicateLiveArtistStations(sortedLive).slice(0, 14);
      const liveStationCount = dedupedLive.length;
      const liveIcyMatchCount = dedupedLive.filter(
        (s) => s.nowPlaying.source === 'icy-live',
      ).length;
      const subtitle =
        liveStationCount > 0
          ? `${liveStationCount} live ${liveStationCount === 1 ? 'radio' : 'radios'} on air`
          : genre?.shortLabel
            ? `Artist · ${genre.shortLabel}`
            : 'Artist';
      return {
        id: artistSlug(entry.name),
        name: entry.name,
        genreId: entry.genreId,
        accentColor: entry.accentColor,
        coverKey: entry.coverKey,
        subtitle,
        liveStationCount,
        liveIcyMatchCount,
        stationIds:
          dedupedLive.length > 0
            ? dedupedLive.map((s) => s.id)
            : Array.from(entry.trackedStationIds),
        currentSongs: entry.currentSongs,
        _trackedCount: entry.trackedStationIds.size,
      };
    })
    .sort((a, b) => {
      if (b.liveIcyMatchCount !== a.liveIcyMatchCount) {
        return b.liveIcyMatchCount - a.liveIcyMatchCount;
      }
      if (b.liveStationCount !== a.liveStationCount) {
        return b.liveStationCount - a.liveStationCount;
      }
      if (b._trackedCount !== a._trackedCount) {
        return b._trackedCount - a._trackedCount;
      }
      return a.name.localeCompare(b.name);
    })
    .map(({ _trackedCount: _ignored, ...artist }) => artist);
}

/**
 * Core MarconiX Engine: Given any artist name (e.g. "Mohammed Rafi" or "Rahat Fateh Ali Khan"),
 * queries the live radio pool like a real-time database to build:
 * - `stationIds`: STRICTLY radios confirmed playing this artist right now or dedicated to them.
 * - `scheduledStationIds`: Other live radios that rotate this artist or match their genre so
 *   MarconiX never misleads the user by claiming an unrelated station is playing the artist.
 */
export function buildArtistRadioPlaylist(
  artistName: string,
  stations: RadiofyStation[],
): RadiofyPlaylist {
  const cleanName = canonicalizeArtistName(artistName) || 'MarconiX Mix';
  const scoredLive = stations
    .map((st) => ({ st, score: scoreStationForArtist(st, cleanName) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aCurated = a.st.isDiscovered ? 0 : 1;
      const bCurated = b.st.isDiscovered ? 0 : 1;
      if (bCurated !== aCurated) return bCurated - aCurated;
      return b.st.listenersScore - a.st.listenersScore;
    });

  // Strictly keep ONLY stations actively playing this artist right now (100) or dedicated 24/7 artist radios (75),
  // deduplicating mirror broadcasts currently playing the exact same live song title.
  const directStations = deduplicateLiveArtistStations(
    scoredLive.filter((item) => item.score >= 75).map((item) => item.st),
  );
  const directIdSet = new Set(directStations.map((s) => s.id));

  // Find all other radios in the catalog that regularly schedule/rotate this artist
  const scheduledStations = stations
    .filter((st) => !directIdSet.has(st.id))
    .map((st) => ({ st, rotScore: scoreStationRotationForArtist(st, cleanName) }))
    .filter((item) => item.rotScore > 0)
    .sort((a, b) => {
      if (b.rotScore !== a.rotScore) return b.rotScore - a.rotScore;
      const aIcy = a.st.nowPlaying.source === 'icy-live' ? 1 : 0;
      const bIcy = b.st.nowPlaying.source === 'icy-live' ? 1 : 0;
      if (bIcy !== aIcy) return bIcy - aIcy;
      return b.st.listenersScore - a.st.listenersScore;
    })
    .map((item) => item.st);

  const hintedGenre = getArtistGenreHint(cleanName);
  const primaryGenre: RadiofyGenreId =
    directStations[0]?.genreId ??
    scheduledStations[0]?.genreId ??
    hintedGenre ??
    'pop-hits';
  const coverKey =
    directStations[0]?.coverKey ??
    scheduledStations[0]?.coverKey ??
    GENRE_MAP[primaryGenre].coverKey;
  const accentColor =
    directStations[0]?.accentColor ??
    scheduledStations[0]?.accentColor ??
    GENRE_MAP[primaryGenre].gradientFrom;

  // Supplement watched stations with matching-genre live radios so every artist always has playable airwaves
  const scheduledIdSet = new Set(scheduledStations.map((s) => s.id));
  const sameGenreRadios = stations
    .filter(
      (s) =>
        !directIdSet.has(s.id) &&
        !scheduledIdSet.has(s.id) &&
        s.genreId === primaryGenre,
    )
    .sort((a, b) => b.listenersScore - a.listenersScore)
    .slice(0, 6);

  const watchedPool = [...scheduledStations, ...sameGenreRadios].slice(0, 10);
  const directCount = directStations.length;
  const watchedCount = watchedPool.length;
  const genreLabel = GENRE_MAP[primaryGenre]?.label ?? 'Live Radio';

  let description: string;
  if (directCount > 0 && watchedCount > 0) {
    description = `${directCount} live radio${directCount > 1 ? 's' : ''} playing ${cleanName} now · ${watchedCount} more station${watchedCount > 1 ? 's' : ''} watched in background for upcoming ${cleanName} songs.`;
  } else if (directCount > 0) {
    description = `${directCount} live radio station${directCount > 1 ? 's' : ''} currently spinning or dedicated to ${cleanName}.`;
  } else if (watchedCount > 0) {
    description = `No station is spinning ${cleanName} at this exact second. Watching ${watchedCount} ${genreLabel} radio${watchedCount > 1 ? 's' : ''} every 2s for upcoming ${cleanName} songs.`;
  } else {
    description = `Scanning worldwide radios for ${cleanName} in real time.`;
  }

  return {
    id: `radio-${artistSlug(cleanName)}`,
    kind: 'artist-radio',
    title: `${cleanName} Radio`,
    subtitle: 'Auto-Generated Artist Radio',
    description,
    accentColor,
    coverKey,
    artistName: cleanName,
    genreId: primaryGenre,
    stationIds: directStations.slice(0, 14).map((s) => s.id),
    scheduledStationIds: watchedPool.map((s) => s.id),
  };
}

/**
 * Produces a canonical track fingerprint for live ICY song-end detection.
 * Returns null if the station does not currently report live ICY track metadata.
 */
export function getLiveTrackKey(station: RadiofyStation | null | undefined): string | null {
  if (!station || station.nowPlaying.source !== 'icy-live') return null;
  const titleKey = normalizeTextKey(station.nowPlaying.title);
  if (!titleKey) return null;
  const artistKey = normalizeTextKey(station.nowPlaying.artist);
  return `${titleKey}::${artistKey}`;
}

/**
 * Detects whether the currently playing live ICY song has finished and changed to a new song.
 */
export function hasLiveSongChanged(
  prevTrackKey: string | null,
  station: RadiofyStation | null | undefined,
): { changed: boolean; nextKey: string | null } {
  const nextKey = getLiveTrackKey(station);
  if (!nextKey) return { changed: false, nextKey: prevTrackKey };
  if (!prevTrackKey) return { changed: false, nextKey };
  return { changed: prevTrackKey !== nextKey, nextKey };
}

/**
 * Finds all OTHER live stations currently playing `artistName` right now (excluding `excludeStationId`).
 * Sorted with confirmed Live ICY matches first, then dedicated 24/7 artist stations.
 */
export function getOtherLiveArtistStations(
  artistName: string,
  stations: RadiofyStation[],
  excludeStationId?: string | null,
): RadiofyStation[] {
  const cleanArtist = canonicalizeArtistName(artistName);
  if (!cleanArtist || cleanArtist.length < 2) return [];
  return stations
    .filter((s) => s.id !== excludeStationId)
    .map((st) => ({ st, score: scoreStationForArtist(st, cleanArtist) }))
    .filter((x) => x.score >= 75)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.st.listenersScore - a.st.listenersScore;
    })
    .map((x) => x.st);
}

export interface EvaluateArtistSongEndParams {
  prevTrackKey: string | null;
  activeStation: RadiofyStation;
  artistName: string;
  stations: RadiofyStation[];
  autoSwitch: boolean;
  queueIds?: string[];
  playedStationIds?: ReadonlyArray<string>;
  playedTrackKeys?: ReadonlyArray<string>;
}

export type ArtistSongEndDecision =
  | { action: 'none'; nextKey: string | null }
  | {
      action: 'stop';
      nextKey: string | null;
      otherLiveStations: RadiofyStation[];
      sameStationStillArtist: boolean;
      allPlayed?: boolean;
    }
  | {
      action: 'switch';
      nextKey: string | null;
      targetStation: RadiofyStation;
      reason: string;
      otherLiveStations: RadiofyStation[];
      sameStationStillArtist: boolean;
    };

/**
 * Pure decision engine when a live song finishes during Artist Radio playback:
 * - When `autoSwitch` is ON:
 *   1. Moves to the next NEW / unplayed live station after the current position (including
 *      newly appeared live radios for this artist).
 *   2. If at the end of the list with no new station below, moves to any UNPLAYED station
 *      earlier in the list (top-to-bottom).
 *   3. If all stations in the list were played, checks if any other station is spinning a
 *      brand-new song not yet heard this session.
 *   4. If no new song and no unplayed station exist, STOPS playback instead of repeating.
 * - When `autoSwitch` is OFF: always stops playback and surfaces other live stations.
 */
export function evaluateArtistSongEnd({
  prevTrackKey,
  activeStation,
  artistName,
  stations,
  autoSwitch,
  queueIds = [],
  playedStationIds = [],
  playedTrackKeys = [],
}: EvaluateArtistSongEndParams): ArtistSongEndDecision {
  const { changed, nextKey } = hasLiveSongChanged(prevTrackKey, activeStation);
  if (!changed) {
    return { action: 'none', nextKey };
  }

  const otherLiveStations = getOtherLiveArtistStations(artistName, stations, activeStation.id);
  const sameStationStillArtist = scoreStationForArtist(activeStation, artistName) >= 100;

  if (autoSwitch) {
    const nextPick = pickNextCrossRadioStation({
      currentStationId: activeStation.id,
      artistName,
      queueIds,
      stations,
      playedStationIds: Array.from(new Set([...playedStationIds, activeStation.id])),
      playedTrackKeys: prevTrackKey
        ? Array.from(new Set([...playedTrackKeys, prevTrackKey]))
        : playedTrackKeys,
    });
    if (nextPick) {
      return {
        action: 'switch',
        nextKey,
        targetStation: nextPick.station,
        reason: nextPick.reason,
        otherLiveStations,
        sameStationStillArtist,
      };
    }
    return {
      action: 'stop',
      nextKey,
      otherLiveStations,
      sameStationStillArtist,
      allPlayed: true,
    };
  }

  return {
    action: 'stop',
    nextKey,
    otherLiveStations,
    sameStationStillArtist,
    allPlayed: false,
  };
}

/**
 * Decides whether a detected live song transition in Artist Radio should act immediately:
 * - If the station switched AWAY to a DIFFERENT artist (`!sameStationStillArtist`), act
 *   IMMEDIATELY even at `elapsedSeconds === 0` (catches stale-at-click tracks right away!).
 * - If the station is still playing the SAME artist (e.g. a dedicated station rolled from
 *   song A to song B right as the user clicked), allow a 3-second grace window so playback
 *   doesn't abruptly jump during initial tuning.
 */
export function shouldActOnArtistSongTransition(
  decision: ArtistSongEndDecision,
  elapsedSeconds: number,
): boolean {
  if (decision.action === 'none') return false;
  if (!decision.sameStationStillArtist) return true;
  return elapsedSeconds >= 3;
}

export interface PickNextCrossRadioParams {
  currentStationId: string;
  artistName: string | null;
  queueIds: string[];
  stations: RadiofyStation[];
  recentlyPlayedStationIds?: string[];
  playedStationIds?: ReadonlyArray<string>;
  playedTrackKeys?: ReadonlyArray<string>;
  shuffle?: boolean;
}

/**
 * Cross-Radio Spotify Playlist Engine (Next-New -> Unplayed-Before -> Stop):
 * - When `playedStationIds` is supplied (session-aware mode):
 *   1. Looks AFTER the current station in the list (plus any newly appeared live stations)
 *      for the next unplayed station with an unheard song.
 *   2. If none after current (e.g. listening at the last row), moves to the first UNPLAYED
 *      station earlier in the list.
 *   3. If all stations in the list have been visited, checks for a brand-new live song
 *      (`trackKey` not in `playedTrackKeys`) on another station.
 *   4. If no new song and no unplayed station exist -> returns `null` so playback STOPS!
 */
export function pickNextCrossRadioStation({
  currentStationId,
  artistName,
  queueIds,
  stations,
  recentlyPlayedStationIds = [],
  playedStationIds,
  playedTrackKeys = [],
  shuffle = false,
}: PickNextCrossRadioParams): { station: RadiofyStation; reason: string } | null {
  const stationById = new Map(stations.map((s) => [s.id, s]));
  const sessionStrict = Array.isArray(playedStationIds);
  const playedSet = new Set<string>([
    currentStationId,
    ...(playedStationIds ?? recentlyPlayedStationIds),
  ]);
  const playedTrackSet = new Set<string>(playedTrackKeys.filter(Boolean));
  const currentStation = stationById.get(currentStationId);
  const currentTrackKey = getLiveTrackKey(currentStation);
  if (currentTrackKey) {
    playedTrackSet.add(currentTrackKey);
  }

  const hasHeardSong = (st: RadiofyStation): boolean => {
    const key = getLiveTrackKey(st);
    return Boolean(key && playedTrackSet.has(key));
  };

  const hasBrandNewSong = (st: RadiofyStation): boolean => {
    const key = getLiveTrackKey(st);
    return Boolean(key && !playedTrackSet.has(key));
  };

  // Build ordered candidate list matching the visible list order top-to-bottom
  let orderedCandidates: RadiofyStation[] = [];
  if (artistName && artistName.trim().length >= 2) {
    const cleanArtist = canonicalizeArtistName(artistName);
    const liveMatching = deduplicateLiveArtistStations(
      stations
        .map((st) => ({ st, score: scoreStationForArtist(st, cleanArtist) }))
        .filter((x) => x.score >= 75)
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return b.st.listenersScore - a.st.listenersScore;
        })
        .map((x) => x.st),
    );
    const liveMatchingMap = new Map(liveMatching.map((s) => [s.id, s]));

    // Keep existing visible queue order first, then append any newly appeared live stations
    const seen = new Set<string>();
    for (const qid of queueIds) {
      const st = liveMatchingMap.get(qid);
      if (st && !seen.has(st.id)) {
        seen.add(st.id);
        orderedCandidates.push(st);
      }
    }
    for (const st of liveMatching) {
      if (!seen.has(st.id)) {
        seen.add(st.id);
        orderedCandidates.push(st);
      }
    }
  } else {
    const seen = new Set<string>();
    for (const qid of queueIds) {
      const st = stationById.get(qid);
      if (st && !seen.has(st.id)) {
        seen.add(st.id);
        orderedCandidates.push(st);
      }
    }
  }

  const others = orderedCandidates.filter((s) => s.id !== currentStationId);
  if (others.length === 0) return null;

  // Locate current station index in the ordered list
  const curIdx = orderedCandidates.findIndex((s) => s.id === currentStationId);
  const afterCurrent = curIdx >= 0 ? orderedCandidates.slice(curIdx + 1) : others;
  const beforeCurrent = curIdx > 0 ? orderedCandidates.slice(0, curIdx) : [];

  if (shuffle && !sessionStrict) {
    const fresh = others.filter((s) => !playedSet.has(s.id));
    const pool = fresh.length > 0 ? fresh : others;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return { station: pick, reason: 'Shuffled to next radio' };
  }

  // Priority 1: Next NEW / unplayed station AFTER current position (including newly appeared live radios)
  const nextUnplayedAfter = afterCurrent.filter(
    (s) => s.id !== currentStationId && !playedSet.has(s.id) && !hasHeardSong(s),
  );
  if (nextUnplayedAfter.length > 0) {
    const pick = shuffle
      ? nextUnplayedAfter[Math.floor(Math.random() * nextUnplayedAfter.length)]
      : nextUnplayedAfter[0];
    return {
      station: pick,
      reason: artistName ? `Next live ${canonicalizeArtistName(artistName)} radio` : 'Next unplayed radio',
    };
  }

  // Priority 2: If at the end (or nothing new below), move to any UNPLAYED station earlier in the list
  const unplayedBefore = beforeCurrent.filter(
    (s) => s.id !== currentStationId && !playedSet.has(s.id) && !hasHeardSong(s),
  );
  if (unplayedBefore.length > 0) {
    const pick = shuffle
      ? unplayedBefore[Math.floor(Math.random() * unplayedBefore.length)]
      : unplayedBefore[0];
    return {
      station: pick,
      reason: 'Unplayed radio earlier in list',
    };
  }

  // Priority 3: Any other station (even previously visited) now spinning a BRAND-NEW song not heard yet
  const newSongStations = [...afterCurrent, ...beforeCurrent].filter(
    (s) => s.id !== currentStationId && hasBrandNewSong(s),
  );
  if (newSongStations.length > 0) {
    const pick = newSongStations[0];
    return {
      station: pick,
      reason: `New song live on ${pick.name}`,
    };
  }

  // Priority 4: Strict session mode -> NO new song & NO unplayed radio left -> return null to STOP!
  if (sessionStrict) {
    return null;
  }

  // Legacy non-strict fallback (for callers not passing session playedStationIds)
  const fallbackPool = [...afterCurrent, ...beforeCurrent].filter((s) => s.id !== currentStationId);
  if (fallbackPool.length === 0) return null;
  return {
    station: fallbackPool[0],
    reason: artistName
      ? `Next ${canonicalizeArtistName(artistName)} radio`
      : 'Next radio in playlist',
  };
}

/**
 * Finds other live radio stations currently playing or scheduled to play the same artist,
 * excluding the currently playing station.
 */
export function findOtherRadiosForArtist(
  artistName: string,
  excludeStationId: string,
  stations: RadiofyStation[],
  limit = 6,
): Array<{ station: RadiofyStation; matchReason: string; score: number; isScheduled?: boolean }> {
  const cleanName = canonicalizeArtistName(artistName);
  if (!cleanName) return [];

  const directMatches = stations
    .filter((s) => s.id !== excludeStationId)
    .map((s) => {
      const score = scoreStationForArtist(s, cleanName);
      let matchReason = '';
      if (score >= 100) matchReason = `Playing ${cleanName} live now`;
      else if (score >= 75) matchReason = `On air with ${cleanName}`;
      else if (score >= 60) matchReason = `Recently played ${cleanName}`;
      else if (score >= 35) matchReason = `Dedicated ${cleanName} station`;
      else if (score >= 20) matchReason = `Features ${cleanName}`;
      return { station: s, score, matchReason, isScheduled: false };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.station.listenersScore - a.station.listenersScore;
    });

  const directIds = new Set(directMatches.map((m) => m.station.id));

  // Add scheduled/rotating radios watching for this artist next
  const scheduledMatches = stations
    .filter((s) => s.id !== excludeStationId && !directIds.has(s.id))
    .map((s) => ({
      station: s,
      score: scoreStationRotationForArtist(s, cleanName),
      matchReason: `Watching for ${cleanName} next`,
      isScheduled: true,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.station.listenersScore - a.station.listenersScore);

  const combined = [...directMatches, ...scheduledMatches];
  if (combined.length >= 2) {
    return combined.slice(0, limit);
  }

  const currentStation = stations.find((s) => s.id === excludeStationId);
  if (!currentStation) return combined.slice(0, limit);

  const usedIds = new Set(combined.map((m) => m.station.id));
  const sameGenreFallback = stations
    .filter(
      (s) =>
        s.id !== excludeStationId &&
        !usedIds.has(s.id) &&
        s.genreId === currentStation.genreId,
    )
    .sort((a, b) => b.listenersScore - a.listenersScore)
    .map((s) => ({
      station: s,
      score: 0,
      matchReason: `More ${GENRE_MAP[s.genreId]?.shortLabel || 'live'} radio`,
      isScheduled: true,
    }));

  return [...combined, ...sameGenreFallback].slice(0, limit);
}

/**
 * Builds MarconiX's curated Spotify-style worldwide editorial & artist radio playlists.
 */
export function buildEditorialPlaylists(stations: RadiofyStation[]): RadiofyPlaylist[] {
  const kishoreRadio = buildArtistRadioPlaylist('Kishore Kumar', stations);
  const rafiRadio = buildArtistRadioPlaylist('Mohammed Rafi', stations);

  const byGenre = (genreId: RadiofyGenreId) =>
    stations
      .filter((s) => s.genreId === genreId)
      .sort((a, b) => b.listenersScore - a.listenersScore)
      .map((s) => s.id);

  const uniqueIds = (...groups: string[][]) => Array.from(new Set(groups.flat()));

  const editorial: RadiofyPlaylist[] = [
    kishoreRadio,
    rafiRadio,
    {
      id: 'pl-daily-mix-1',
      kind: 'editorial',
      title: 'Daily Mix 1',
      subtitle: 'Made For You',
      description: 'Kishore Kumar, Arijit Singh, Lata Mangeshkar and more Bollywood & retro live radios.',
      accentColor: '#1DB954',
      coverKey: 'bollywood-hits',
      genreId: 'hindi-hits',
      stationIds: uniqueIds(
        byGenre('bollywood-retro').slice(0, 4),
        byGenre('hindi-hits').slice(0, 5),
        byGenre('punjabi-sufi').slice(0, 2),
      ),
    },
    {
      id: 'pl-daily-mix-2',
      kind: 'editorial',
      title: 'Daily Mix 2',
      subtitle: 'Made For You',
      description: 'The Weeknd, Taylor Swift, Dua Lipa, Daft Punk and global Top 40 & dance live radios.',
      accentColor: '#DC148C',
      coverKey: 'pop-hits',
      genreId: 'pop-hits',
      stationIds: uniqueIds(
        byGenre('pop-hits').slice(0, 6),
        byGenre('electronic-dance').slice(0, 3),
        byGenre('kpop-jpop').slice(0, 2),
      ),
    },
    {
      id: 'pl-daily-mix-3',
      kind: 'editorial',
      title: 'Daily Mix 3',
      subtitle: 'Made For You',
      description: 'Drake, SZA, Kendrick Lamar, Queen and nonstop Hip-Hop, Rock & Chill airwaves.',
      accentColor: '#006450',
      coverKey: 'hiphop-rnb',
      genreId: 'hiphop-rnb',
      stationIds: uniqueIds(
        byGenre('hiphop-rnb').slice(0, 5),
        byGenre('classic-rock').slice(0, 3),
        byGenre('lofi-chill').slice(0, 3),
      ),
    },
    {
      id: 'pl-daily-mix-4',
      kind: 'editorial',
      title: 'Daily Mix 4',
      subtitle: 'Made For You',
      description: 'Bad Bunny, Burna Boy, Radio Swiss Jazz and late-night world & jazz live broadcasts.',
      accentColor: '#0D73EC',
      coverKey: 'midnight-jazz',
      genreId: 'jazz-lounge',
      stationIds: uniqueIds(
        byGenre('jazz-lounge').slice(0, 4),
        byGenre('latin-reggaeton').slice(0, 3),
        byGenre('afrobeats-world').slice(0, 3),
      ),
    },
    {
      id: 'pl-bollywood-hits',
      kind: 'editorial',
      title: 'Bollywood Butter & 90s FM',
      subtitle: 'Public Playlist',
      description: 'Nonstop Hindi romantic hits, Arijit Singh, Kumar Sanu & A.R. Rahman across live stations.',
      accentColor: '#8400E7',
      coverKey: 'bollywood-hits',
      genreId: 'hindi-hits',
      stationIds: uniqueIds(byGenre('hindi-hits'), byGenre('bollywood-retro').slice(0, 2)),
    },
    {
      id: 'pl-global-pop',
      kind: 'editorial',
      title: "Today's Top Hits Radio",
      subtitle: 'Public Playlist',
      description: 'Taylor Swift, The Weeknd, Dua Lipa & Ed Sheeran live from London, Paris & New York.',
      accentColor: '#DC148C',
      coverKey: 'pop-hits',
      genreId: 'pop-hits',
      stationIds: byGenre('pop-hits'),
    },
    {
      id: 'pl-hiphop-rnb',
      kind: 'editorial',
      title: 'RapCaviar & Hip-Hop Live',
      subtitle: 'Public Playlist',
      description: 'Drake, Kendrick Lamar, SZA, Eminem & classic 90s hip-hop beats around the clock.',
      accentColor: '#006450',
      coverKey: 'hiphop-rnb',
      genreId: 'hiphop-rnb',
      stationIds: byGenre('hiphop-rnb'),
    },
    {
      id: 'pl-kpop-jpop',
      kind: 'editorial',
      title: 'K-Pop ON! & J-Pop Live',
      subtitle: 'Public Playlist',
      description: 'BTS, BLACKPINK, NewJeans & Yoasobi broadcasting live from Seoul, Tokyo & Sydney.',
      accentColor: '#E8115B',
      coverKey: 'kpop-jpop',
      genreId: 'kpop-jpop',
      stationIds: byGenre('kpop-jpop'),
    },
    {
      id: 'pl-classic-rock',
      kind: 'editorial',
      title: 'Rock Classics Airwaves',
      subtitle: 'Public Playlist',
      description: 'Queen, Pink Floyd, Led Zeppelin, Oasis & timeless stadium guitar radio streams.',
      accentColor: '#E91429',
      coverKey: 'classic-rock',
      genreId: 'classic-rock',
      stationIds: uniqueIds(byGenre('classic-rock'), byGenre('indie-alt').slice(0, 2)),
    },
    {
      id: 'pl-punjabi-sufi',
      kind: 'editorial',
      title: 'Punjabi 101, Ghazal & Sufi',
      subtitle: 'Public Playlist',
      description: 'Diljit Dosanjh, Jagjit Singh, Nusrat Fateh Ali Khan & soulful late-night sessions.',
      accentColor: '#BC5900',
      coverKey: 'punjabi-sufi',
      genreId: 'punjabi-sufi',
      stationIds: byGenre('punjabi-sufi'),
    },
    {
      id: 'pl-afrobeats-world',
      kind: 'editorial',
      title: 'African Heat & World Groove',
      subtitle: 'Public Playlist',
      description: 'Burna Boy, Bob Marley, Wizkid & global grooves from Jamaica, Lagos & Paris.',
      accentColor: '#148A08',
      coverKey: 'afrobeats-world',
      genreId: 'afrobeats-world',
      stationIds: byGenre('afrobeats-world'),
    },
    {
      id: 'pl-latin-bossa',
      kind: 'editorial',
      title: 'Viva Latino, Salsa & Bossa',
      subtitle: 'Public Playlist',
      description: 'Marc Anthony, Bad Bunny, Rio bossa nova & nonstop tropical rhythms live on air.',
      accentColor: '#D84000',
      coverKey: 'latin-reggaeton',
      genreId: 'latin-reggaeton',
      stationIds: byGenre('latin-reggaeton'),
    },
    {
      id: 'pl-electronic-dance',
      kind: 'editorial',
      title: 'mint · Dance & Electronic',
      subtitle: 'Public Playlist',
      description: 'Daft Punk, Calvin Harris, Avicii & high-energy sets from Amsterdam & Paris.',
      accentColor: '#0D73EC',
      coverKey: 'electronic-dance',
      genreId: 'electronic-dance',
      stationIds: byGenre('electronic-dance'),
    },
    {
      id: 'pl-midnight-jazz',
      kind: 'editorial',
      title: 'Jazz Vibes & Midnight Club',
      subtitle: 'Public Playlist',
      description: 'Radio Swiss Jazz, FIP Paris & late-night smoky saxophone sessions live on air.',
      accentColor: '#1E3264',
      coverKey: 'midnight-jazz',
      genreId: 'jazz-lounge',
      stationIds: uniqueIds(byGenre('jazz-lounge'), byGenre('lofi-chill').slice(0, 2)),
    },
    {
      id: 'pl-classical-raga',
      kind: 'editorial',
      title: 'Classical Essentials & Raga',
      subtitle: 'Public Playlist',
      description: 'Classic FM London, Radio Swiss Classic & Akashvani AIR Raagam 24/7.',
      accentColor: '#7D4B32',
      coverKey: 'classical-symphony',
      genreId: 'classical',
      stationIds: byGenre('classical'),
    },
    {
      id: 'pl-lofi-chill',
      kind: 'editorial',
      title: 'lofi beats · Focus & Chill',
      subtitle: 'Public Playlist',
      description: 'Smooth Chill, Radio Paradise Mellow & downtempo beats for deep focus.',
      accentColor: '#477D95',
      coverKey: 'lofi-chill',
      genreId: 'lofi-chill',
      stationIds: uniqueIds(byGenre('lofi-chill'), byGenre('jazz-lounge').slice(0, 2)),
    },
    {
      id: 'pl-indie-radar',
      kind: 'editorial',
      title: 'Indie & Alternative Radar',
      subtitle: 'Public Playlist',
      description: 'KEXP Seattle, Triple J & curator-picked independent sessions spinning live.',
      accentColor: '#608108',
      coverKey: 'indie-alt',
      genreId: 'indie-alt',
      stationIds: uniqueIds(byGenre('indie-alt'), byGenre('classic-rock').slice(0, 2)),
    },
    {
      id: 'pl-80s-gold',
      kind: 'editorial',
      title: 'All Out 80s & Golden Oldies',
      subtitle: 'Public Playlist',
      description: 'Heart 80s UK, Gold AM & 181.FM Oldies nonstop golden classics.',
      accentColor: '#B02897',
      coverKey: 'pop-80s',
      genreId: 'pop-80s',
      stationIds: byGenre('pop-80s'),
    },
  ];

  return editorial.filter((pl) => pl.stationIds.length > 0);
}

export function buildGenrePlaylist(
  genreId: RadiofyGenreId,
  stations: RadiofyStation[],
): RadiofyPlaylist {
  const meta = GENRE_MAP[genreId] ?? RADIOFY_GENRES[0];
  const genreStations = stations
    .filter((s) => s.genreId === meta.id)
    .sort((a, b) => b.listenersScore - a.listenersScore);

  return {
    id: `genre-${meta.id}`,
    kind: 'genre',
    title: meta.label,
    subtitle: 'Live Genre Radio',
    description: meta.description,
    accentColor: meta.gradientFrom,
    coverKey: meta.coverKey,
    genreId: meta.id,
    stationIds: genreStations.map((s) => s.id),
  };
}

function isDedicatedArtistChannel(st: RadiofyStation): boolean {
  if (st.isDedicatedArtist) return true;
  if (/^exclusively\s+/i.test(st.name)) return true;
  if (st.featuredArtists.length === 1 && isDedicatedArtistStationName(st.name, st.featuredArtists[0])) {
    return true;
  }
  return false;
}

/**
 * Computes a popularity score for ranking "Most Listened Popular Radios" in a region.
 * Prioritizes real flagship multi-song broadcasters and high Radio Browser clickcounts
 * while keeping dedicated single-artist streams balanced so users discover actual radios.
 */
export function computeRadioPopularityScore(
  st: RadiofyStation,
  options?: { penalizeDedicated?: boolean },
): number {
  const penalizeDedicated = options?.penalizeDedicated ?? true;
  const clickBoost =
    st.clickCount && st.clickCount > 0
      ? Math.min(22, Math.log10(st.clickCount + 1) * 4.4)
      : !st.isDiscovered
        ? st.listenersScore >= 94
          ? 14
          : st.listenersScore >= 90
            ? 5
            : 2
        : 0;
  const liveBoost = st.nowPlaying.source === 'icy-live' ? 3 : 0;
  const dedicatedPenalty = penalizeDedicated && isDedicatedArtistChannel(st) ? -14 : 0;
  return st.listenersScore + clickBoost + liveBoost + dedicatedPenalty;
}

/**
 * Returns ALL live radio stations belonging to a specific country, ranked strictly by popularity
 * (most-listened clickCount & flagship popularity first).
 */
export function getPopularRadiosForCountry(
  stations: RadiofyStation[],
  country: CountryInfo,
  limit = 100,
): RadiofyStation[] {
  const matches = stations.filter((s) => stationMatchesCountry(s, country));
  return [...matches]
    .sort((a, b) => {
      const scoreDiff =
        computeRadioPopularityScore(b, { penalizeDedicated: false }) -
        computeRadioPopularityScore(a, { penalizeDedicated: false });
      if (Math.abs(scoreDiff) > 0.01) return scoreDiff;
      if ((b.clickCount ?? 0) !== (a.clickCount ?? 0)) {
        return (b.clickCount ?? 0) - (a.clickCount ?? 0);
      }
      if (b.listenersScore !== a.listenersScore) {
        return b.listenersScore - a.listenersScore;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

/**
 * Returns the most-listened popular radio stations for the chosen region
 * (`GLOBAL`, `INDIA`, `EUROPE`, `ASIA`, `AUSTRALIA`).
 */
export function getPopularRadiosForRegion(
  stations: RadiofyStation[],
  locationCode: string,
  limit = 12,
): RadiofyStation[] {
  const regional = stations.filter((s) => stationMatchesRegion(s, locationCode));
  const pool = regional.length > 0 ? regional : stations;

  const sorted = [...pool].sort((a, b) => {
    const scoreDiff = computeRadioPopularityScore(b) - computeRadioPopularityScore(a);
    if (Math.abs(scoreDiff) > 0.01) return scoreDiff;
    if ((b.clickCount ?? 0) !== (a.clickCount ?? 0)) {
      return (b.clickCount ?? 0) - (a.clickCount ?? 0);
    }
    if (b.listenersScore !== a.listenersScore) {
      return b.listenersScore - a.listenersScore;
    }
    return a.name.localeCompare(b.name);
  });

  // Cap dedicated single-artist clones in top popular list so users see real popular broadcast radios first
  const out: RadiofyStation[] = [];
  let dedicatedCount = 0;
  const maxDedicated = Math.max(2, Math.floor(limit / 4));
  const overflowDedicated: RadiofyStation[] = [];

  for (const st of sorted) {
    if (out.length >= limit) break;
    if (isDedicatedArtistChannel(st)) {
      if (dedicatedCount < maxDedicated) {
        dedicatedCount += 1;
        out.push(st);
      } else {
        overflowDedicated.push(st);
      }
    } else {
      out.push(st);
    }
  }

  for (const st of overflowDedicated) {
    if (out.length >= limit) break;
    out.push(st);
  }

  return out;
}

/**
 * Finds similar popular radio stations for a Station Detail page (same genre or same country).
 */
export function getSimilarRadiosForStation(
  station: RadiofyStation,
  allStations: RadiofyStation[],
  limit = 8,
): RadiofyStation[] {
  return allStations
    .filter((s) => s.id !== station.id)
    .map((s) => {
      let affinity = computeRadioPopularityScore(s) * 0.2;
      if (s.genreId === station.genreId) affinity += 60;
      if (s.countryCode && s.countryCode === station.countryCode) affinity += 24;
      const sharedTags = s.tags.filter((t) =>
        station.tags.some((st) => normalizeTextKey(st) === normalizeTextKey(t)),
      ).length;
      affinity += sharedTags * 10;
      return { s, affinity };
    })
    .sort((a, b) => b.affinity - a.affinity)
    .slice(0, limit)
    .map((x) => x.s);
}

/**
 * Fast bounded Levenshtein check (returns true if edit distance <= 1 for typo tolerance on 5+ char words).
 */
function isWithinEditDistanceOne(a: string, b: string): boolean {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;
  if (a === b) return true;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < lenA && j < lenB) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (lenA > lenB) i += 1;
      else if (lenB > lenA) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < lenA || j < lenB) edits += 1;
  return edits <= 1;
}

function tokenMatchesField(token: string, fieldNorm: string, fieldWords: string[]): boolean {
  if (!token || !fieldNorm) return false;
  if (fieldNorm.includes(token)) return true;
  if (token.length >= 5) {
    for (const word of fieldWords) {
      if (word.length >= 4 && isWithinEditDistanceOne(token, word)) {
        return true;
      }
    }
  }
  return false;
}

const RADIO_QUERY_HINT_RX =
  /\b(radio|fm|am|bbc|air|akashvani|vividh|181|fip|kexp|nrj|sbs|rnz|npr|dlf|mirchi|station|broadcast|live|channel|stream|chill|jazz|rock|classic|gold|hits|world|capital|heart|smooth|paradise|udaan|hum|oye|irie|nova)\b/i;

export interface RadiofySearchResults {
  stations: RadiofyStation[];
  liveSongStations: RadiofyStation[];
  artists: RadiofyArtist[];
  playlists: RadiofyPlaylist[];
  genres: RadiofyGenreMeta[];
  matchedCountry: CountryInfo | null;
  topResultKind: 'station' | 'artist';
  topStationResult: RadiofyStation | null;
  topArtistSuggestion: string | null;
}

export function searchRadiofyCatalog(
  rawQuery: string,
  stations: RadiofyStation[],
  artists: RadiofyArtist[],
  playlists: RadiofyPlaylist[],
  extraChartArtists: LocationChartArtist[] = [],
): RadiofySearchResults {
  const trimmedRaw = rawQuery.trim();
  const canonicalRaw = canonicalizeArtistName(trimmedRaw) || trimmedRaw;
  const q = normalizeTextKey(canonicalRaw);
  const qRaw = normalizeTextKey(trimmedRaw);
  if (!q) {
    return {
      stations: [],
      liveSongStations: [],
      artists: [],
      playlists: [],
      genres: RADIOFY_GENRES,
      matchedCountry: null,
      topResultKind: 'artist',
      topStationResult: null,
      topArtistSuggestion: null,
    };
  }

  // Detect country queries (e.g. "India", "Brazil", "UK", "USA", "Germany", "radios in Japan")
  // Also dynamically detects any smaller country already present in the live station catalog!
  let matchedCountry: CountryInfo | null = resolveCountryQuery(trimmedRaw);
  if (!matchedCountry && qRaw.length >= 3) {
    const exactCountryStation = stations.find(
      (st) => normalizeTextKey(st.country || '') === qRaw,
    );
    if (exactCountryStation) {
      matchedCountry = {
        code: (exactCountryStation.countryCode || 'INT').toUpperCase(),
        name: exactCountryStation.country,
        aliases: [qRaw],
      };
    }
  }

  const qCompact = q.replace(/\s+/g, '');
  const qRawCompact = qRaw.replace(/\s+/g, '');
  const tokens = q.split(' ').filter((t) => t.length >= 2);
  const queryTerms = Array.from(new Set([q, qRaw].filter(Boolean)));

  // Fast, dedicated Country Search path: returns ALL radios from that country ranked by popularity
  if (matchedCountry) {
    const countryStations = getPopularRadiosForCountry(stations, matchedCountry, 120);
    const countryLiveSongs = countryStations.filter((s) => s.nowPlaying.source === 'icy-live');
    const countryPlaylists = playlists.filter((p) => {
      const pNorm = normalizeTextKey(`${p.title} ${p.description}`);
      return (
        pNorm.includes(normalizeTextKey(matchedCountry!.name)) ||
        (matchedCountry!.code === 'IN' && /bollywood|hindi|punjabi|raga/.test(pNorm)) ||
        (matchedCountry!.code === 'KR' && /k pop|kpop/.test(pNorm)) ||
        (matchedCountry!.code === 'JP' && /j pop|jpop/.test(pNorm))
      );
    });
    const countryArtists = artists.filter((a) =>
      a.stationIds.some((id) => countryStations.some((cs) => cs.id === id)),
    );
    return {
      stations: countryStations,
      liveSongStations: countryLiveSongs,
      artists: countryArtists.slice(0, 12),
      playlists: countryPlaylists,
      genres: [],
      matchedCountry,
      topResultKind: 'station',
      topStationResult: countryStations[0] ?? null,
      topArtistSuggestion: null,
    };
  }

  // Build unified searchable artist pool (live catalog artists + regional top chart artists)
  const mergedArtistsMap = new Map<string, RadiofyArtist>();
  for (const a of artists) {
    mergedArtistsMap.set(normalizeTextKey(a.name), a);
  }
  const addChartArtist = (item: {
    name: string;
    genreId: RadiofyGenreId;
    coverKey: RadiofyStation['coverKey'];
    accentColor: string;
    tag?: string;
  }) => {
    const key = normalizeTextKey(item.name);
    if (!key || mergedArtistsMap.has(key)) return;
    mergedArtistsMap.set(key, {
      id: artistSlug(item.name),
      name: item.name,
      genreId: item.genreId,
      accentColor: item.accentColor,
      coverKey: item.coverKey,
      subtitle: item.tag || `${GENRE_MAP[item.genreId]?.shortLabel || 'Global'} Artist Radio`,
      liveStationCount: 0,
      liveIcyMatchCount: 0,
      stationIds: [],
      currentSongs: [],
    });
  };
  for (const ca of extraChartArtists) addChartArtist(ca);
  for (const ca of getAllCuratedRegionArtists()) addChartArtist(ca);

  // Score stations across name, live song, artist, city, country, tags, and genre
  const scoredStations = stations
    .map((st) => {
      const nameNorm = normalizeTextKey(st.name);
      const nameCompact = nameNorm.replace(/\s+/g, '');
      const titleNorm = normalizeTextKey(st.nowPlaying.title);
      const artistNorm = normalizeTextKey(st.nowPlaying.artist);
      const cityNorm = normalizeTextKey(st.city);
      const countryNorm = normalizeTextKey(st.country);
      const genreNorm = normalizeTextKey(GENRE_MAP[st.genreId]?.label || '');
      const tagsNorm = normalizeTextKey(st.tags.join(' '));
      const combinedNorm = `${nameNorm} ${titleNorm} ${artistNorm} ${cityNorm} ${countryNorm} ${genreNorm} ${tagsNorm}`;
      const combinedWords = combinedNorm.split(' ').filter(Boolean);
      const nameWords = nameNorm.split(' ').filter(Boolean);

      let stationNameScore = 0;
      if (nameNorm === q || nameNorm === qRaw || (qCompact.length >= 3 && nameCompact === qCompact)) {
        stationNameScore = 135;
      } else if (nameNorm.startsWith(q) || nameNorm.startsWith(qRaw)) {
        stationNameScore = 122;
      } else if (
        queryTerms.some((term) => nameNorm.includes(term)) ||
        (qCompact.length >= 4 && (nameCompact.includes(qCompact) || nameCompact.includes(qRawCompact)))
      ) {
        stationNameScore = 108;
      } else if (
        tokens.length >= 2 &&
        tokens.every((tok) => tokenMatchesField(tok, nameNorm, nameWords))
      ) {
        stationNameScore = 102;
      } else if (tokens.length === 1 && tokenMatchesField(tokens[0], nameNorm, nameWords)) {
        stationNameScore = 92;
      }

      const artistScore = Math.max(
        scoreStationForArtist(st, q),
        qRaw !== q ? scoreStationForArtist(st, qRaw) : 0,
      );
      const rotationScore = Math.max(
        scoreStationRotationForArtist(st, q),
        qRaw !== q ? scoreStationRotationForArtist(st, qRaw) : 0,
      );

      let songScore = 0;
      if (titleNorm && queryTerms.some((term) => titleNorm.includes(term))) {
        songScore = st.nowPlaying.source === 'icy-live' ? 105 : 78;
      } else if (
        titleNorm &&
        tokens.length >= 2 &&
        tokens.every((tok) => tokenMatchesField(tok, titleNorm, titleNorm.split(' ')))
      ) {
        songScore = st.nowPlaying.source === 'icy-live' ? 92 : 68;
      }

      let locationOrTagScore = 0;
      if (cityNorm.includes(q) || countryNorm.includes(q)) {
        locationOrTagScore = 76;
      } else if (tagsNorm.includes(q) || genreNorm.includes(q)) {
        locationOrTagScore = 72;
      }

      // Multi-word cross-field match (e.g. "radio london", "india bollywood", "tokyo pop", "australia radio")
      let multiFieldScore = 0;
      if (
        tokens.length >= 2 &&
        tokens.every((tok) => tokenMatchesField(tok, combinedNorm, combinedWords))
      ) {
        const nameTokenHits = tokens.filter((tok) =>
          tokenMatchesField(tok, nameNorm, nameWords),
        ).length;
        multiFieldScore = 84 + nameTokenHits * 6;
      }

      const totalScore = Math.max(
        stationNameScore,
        artistScore,
        rotationScore,
        songScore,
        locationOrTagScore,
        multiFieldScore,
      );

      return {
        st,
        totalScore,
        stationNameScore,
        songScore,
        artistScore,
      };
    })
    .filter((x) => x.totalScore > 0)
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return computeRadioPopularityScore(b.st) - computeRadioPopularityScore(a.st);
    });

  // Score artists with exact, prefix, substring, compact, multi-token, and typo-tolerant matching
  const scoredArtists = Array.from(mergedArtistsMap.values())
    .map((a) => {
      const aNorm = normalizeTextKey(a.name);
      const aCompact = aNorm.replace(/\s+/g, '');
      const aWords = aNorm.split(' ').filter(Boolean);
      let score = 0;

      if (aNorm === q || aNorm === qRaw || (qCompact.length >= 3 && aCompact === qCompact)) {
        score = 140;
      } else if (aNorm.startsWith(q) || aNorm.startsWith(qRaw)) {
        score = 120;
      } else if (
        queryTerms.some((term) => aNorm.includes(term)) ||
        (qCompact.length >= 4 && (aCompact.includes(qCompact) || aCompact.includes(qRawCompact)))
      ) {
        score = 104;
      } else if (
        tokens.length >= 1 &&
        tokens.every((tok) => tokenMatchesField(tok, aNorm, aWords))
      ) {
        score = 90;
      }

      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.a.liveIcyMatchCount !== a.a.liveIcyMatchCount) {
        return b.a.liveIcyMatchCount - a.a.liveIcyMatchCount;
      }
      if (b.a.liveStationCount !== a.a.liveStationCount) {
        return b.a.liveStationCount - a.a.liveStationCount;
      }
      return a.a.name.localeCompare(b.a.name);
    });

  const matchedStations = scoredStations.map((x) => x.st);
  const liveSongStations = scoredStations
    .filter((x) => x.songScore > 0 || x.artistScore >= 100)
    .map((x) => x.st);
  const matchedArtists = scoredArtists.map((x) => x.a);

  const matchedPlaylists = playlists.filter((p) => {
    const pNorm = normalizeTextKey(`${p.title} ${p.description}`);
    if (queryTerms.some((term) => pNorm.includes(term))) return true;
    return tokens.length >= 2 && tokens.every((tok) => pNorm.includes(tok));
  });

  const matchedGenres = RADIOFY_GENRES.filter((g) => {
    const gNorm = normalizeTextKey(`${g.label} ${g.shortLabel} ${g.description}`);
    if (queryTerms.some((term) => gNorm.includes(term))) return true;
    return tokens.length >= 2 && tokens.every((tok) => gNorm.includes(tok));
  });

  // Decide intelligently whether Top Result is a Radio Station or an Artist!
  const bestStationEntry = scoredStations[0] ?? null;
  const bestArtistEntry = scoredArtists[0] ?? null;

  const isDedicatedMatchForTopArtist = Boolean(
    bestStationEntry &&
      bestArtistEntry &&
      isDedicatedArtistStationName(bestStationEntry.st.name, bestArtistEntry.a.name),
  );
  const queryLooksLikeRadio = RADIO_QUERY_HINT_RX.test(trimmedRaw);

  let topResultKind: 'station' | 'artist' = 'artist';
  if (bestStationEntry) {
    if (!bestArtistEntry) {
      if (
        bestStationEntry.stationNameScore >= 85 ||
        queryLooksLikeRadio ||
        bestStationEntry.totalScore >= 80
      ) {
        topResultKind = 'station';
      }
    } else if (!isDedicatedMatchForTopArtist) {
      if (
        bestStationEntry.stationNameScore >= bestArtistEntry.score ||
        (queryLooksLikeRadio && bestStationEntry.stationNameScore >= 85 && bestArtistEntry.score < 135)
      ) {
        topResultKind = 'station';
      }
    }
  }

  const topArtistSuggestion =
    matchedArtists[0]?.name ||
    (matchedStations[0]?.nowPlaying.artist &&
    normalizeTextKey(matchedStations[0].nowPlaying.artist).includes(q)
      ? matchedStations[0].nowPlaying.artist
      : canonicalRaw);

  return {
    stations: matchedStations,
    liveSongStations,
    artists: matchedArtists,
    playlists: matchedPlaylists,
    genres: matchedGenres,
    matchedCountry: null,
    topResultKind,
    topStationResult: bestStationEntry?.st ?? null,
    topArtistSuggestion,
  };
}

// --- Pure Library & Playlist State Updaters ---

export function toggleLikedStationTrack(
  liked: LikedTrackItem[],
  station: RadiofyStation,
  now = Date.now(),
): { next: LikedTrackItem[]; added: boolean } {
  const existingIdx = liked.findIndex(
    (item) =>
      item.stationId === station.id &&
      normalizeTextKey(item.songTitle) === normalizeTextKey(station.nowPlaying.title),
  );
  if (existingIdx !== -1) {
    return {
      next: [...liked.slice(0, existingIdx), ...liked.slice(existingIdx + 1)],
      added: false,
    };
  }
  const entry: LikedTrackItem = {
    id: `like-${station.id}-${now}`,
    stationId: station.id,
    songTitle: station.nowPlaying.title,
    artist: station.nowPlaying.artist || station.name,
    stationName: station.name,
    genreId: station.genreId,
    coverKey: station.coverKey,
    likedAt: now,
  };
  return {
    next: [entry, ...liked],
    added: true,
  };
}

export function createUserPlaylist(
  playlists: CustomPlaylist[],
  title: string,
  description = '',
  initialStationIds: string[] = [],
  now = Date.now(),
): { next: CustomPlaylist[]; created: CustomPlaylist } {
  const cleanTitle = title.trim() || `My MarconiX Playlist #${playlists.length + 1}`;
  const dedupIds = Array.from(new Set(initialStationIds));
  const created: CustomPlaylist = {
    id: `custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    description:
      description.trim() || 'Custom live radio playlist curated on MarconiX.',
    stationIds: dedupIds,
    createdAt: now,
  };
  return {
    next: [created, ...playlists],
    created,
  };
}

export function addStationToUserPlaylist(
  playlists: CustomPlaylist[],
  playlistId: string,
  stationId: string,
): CustomPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (pl.stationIds.includes(stationId)) return pl;
    return { ...pl, stationIds: [...pl.stationIds, stationId] };
  });
}

export function removeStationFromUserPlaylist(
  playlists: CustomPlaylist[],
  playlistId: string,
  stationId: string,
): CustomPlaylist[] {
  return playlists.map((pl) => {
    if (pl.id !== playlistId) return pl;
    return { ...pl, stationIds: pl.stationIds.filter((id) => id !== stationId) };
  });
}

export function deleteUserPlaylist(
  playlists: CustomPlaylist[],
  playlistId: string,
): CustomPlaylist[] {
  return playlists.filter((pl) => pl.id !== playlistId);
}

export function formatElapsedTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
