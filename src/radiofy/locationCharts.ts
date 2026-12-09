import { CoverKey, RadiofyArtist, RadiofyGenreId } from './types';

export interface LocationProfile {
  code: string;
  label: string;
  shortLabel: string;
  chartStoreCode: string; // Apple Music storefront code
  radioCountryCode?: string; // Primary ISO-2 for Radio Browser local station boost
  regionCountryCodes: string[]; // All ISO-2 codes belonging to this region (empty = all global)
  discoveryCountryCodes: string[]; // ISO-2 codes to fetch top most-listened radios for this region
  defaultGenreId: RadiofyGenreId;
  coverKey: CoverKey;
  accentColor: string;
  curatedTopArtists: Array<{
    name: string;
    genreId: RadiofyGenreId;
    coverKey: CoverKey;
    accentColor: string;
    tag: string;
  }>;
}

export interface LocationChartArtist {
  name: string;
  topSong?: string;
  artworkUrl?: string;
  genreId: RadiofyGenreId;
  coverKey: CoverKey;
  accentColor: string;
  source: 'live-chart' | 'curated-top';
  rank: number;
  tag: string;
}

export interface LocationChartsResponse {
  locationCode: string;
  locationLabel: string;
  artists: LocationChartArtist[];
  fetchedAt: number;
  liveChartActive: boolean;
}

export const SUPPORTED_LOCATIONS: LocationProfile[] = [
  {
    code: 'GLOBAL',
    label: 'Global',
    shortLabel: 'Global',
    chartStoreCode: 'us',
    regionCountryCodes: [],
    discoveryCountryCodes: ['US', 'GB', 'IN'],
    defaultGenreId: 'pop-hits',
    coverKey: 'pop-hits',
    accentColor: '#E11D48',
    curatedTopArtists: [
      { name: 'The Weeknd', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#E11D48', tag: 'Global Pop · R&B' },
      { name: 'Taylor Swift', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#BE123C', tag: 'Global Pop' },
      { name: 'Drake', genreId: 'hiphop-rnb', coverKey: 'hiphop-rnb', accentColor: '#D97706', tag: 'Hip-Hop · R&B' },
      { name: 'Billie Eilish', genreId: 'pop-hits', coverKey: 'indie-alt', accentColor: '#0F766E', tag: 'Alt Pop' },
      { name: 'Bruno Mars', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#B45309', tag: 'Pop · Funk' },
      { name: 'SZA', genreId: 'hiphop-rnb', coverKey: 'hiphop-rnb', accentColor: '#9A3412', tag: 'R&B · Soul' },
      { name: 'Ed Sheeran', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#0284C7', tag: 'Pop · Acoustic' },
      { name: 'Dua Lipa', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#7E22CE', tag: 'Dance Pop' },
      { name: 'Bad Bunny', genreId: 'latin-reggaeton', coverKey: 'latin-reggaeton', accentColor: '#EA580C', tag: 'Latin · Reggaeton' },
      { name: 'BTS', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#DB2777', tag: 'K-Pop Global' },
      { name: 'Coldplay', genreId: 'indie-alt', coverKey: 'indie-alt', accentColor: '#0369A1', tag: 'Alt Rock' },
      { name: 'Kendrick Lamar', genreId: 'hiphop-rnb', coverKey: 'hiphop-rnb', accentColor: '#92400E', tag: 'Hip-Hop' },
    ],
  },
  {
    code: 'INDIA',
    label: 'India',
    shortLabel: 'India',
    chartStoreCode: 'in',
    radioCountryCode: 'IN',
    regionCountryCodes: ['IN'],
    discoveryCountryCodes: ['IN'],
    defaultGenreId: 'hindi-hits',
    coverKey: 'bollywood-hits',
    accentColor: '#9D174D',
    curatedTopArtists: [
      { name: 'Arijit Singh', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#9D174D', tag: 'Bollywood Top Chart' },
      { name: 'Kishore Kumar', genreId: 'bollywood-retro', coverKey: 'kishore-retro', accentColor: '#B4321E', tag: 'Retro Legend' },
      { name: 'Mohammed Rafi', genreId: 'bollywood-retro', coverKey: 'kishore-retro', accentColor: '#9A2B1D', tag: 'Evergreen Classic' },
      { name: 'Diljit Dosanjh', genreId: 'punjabi-sufi', coverKey: 'punjabi-sufi', accentColor: '#C2410C', tag: 'Punjabi Pop' },
      { name: 'Karan Aujla', genreId: 'punjabi-sufi', coverKey: 'punjabi-sufi', accentColor: '#B45309', tag: 'India Chart Hit' },
      { name: 'Shreya Ghoshal', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#8D1E63', tag: 'Bollywood Melody' },
      { name: 'Lata Mangeshkar', genreId: 'bollywood-retro', coverKey: 'kishore-retro', accentColor: '#7F1D1D', tag: 'Golden Era' },
      { name: 'A.R. Rahman', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#6D28D9', tag: 'Indian Maestro' },
      { name: 'Sonu Nigam', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#BE185D', tag: 'Bollywood Hits' },
      { name: 'Udit Narayan', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#A16207', tag: '90s Bollywood' },
      { name: 'Alka Yagnik', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#9D174D', tag: '90s Romance' },
      { name: 'Kumar Sanu', genreId: 'hindi-hits', coverKey: 'bollywood-hits', accentColor: '#B91C1C', tag: '90s Classics' },
    ],
  },
  {
    code: 'EUROPE',
    label: 'Europe',
    shortLabel: 'Europe',
    chartStoreCode: 'gb',
    radioCountryCode: 'GB',
    regionCountryCodes: [
      'GB',
      'FR',
      'DE',
      'CH',
      'NL',
      'AT',
      'IT',
      'ES',
      'IE',
      'SE',
      'NO',
      'BE',
      'PL',
      'PT',
      'DK',
      'FI',
      'GR',
      'CZ',
      'RO',
      'HU',
      'UA',
    ],
    discoveryCountryCodes: ['GB', 'FR', 'DE'],
    defaultGenreId: 'pop-hits',
    coverKey: 'electronic-dance',
    accentColor: '#1E40AF',
    curatedTopArtists: [
      { name: 'Dua Lipa', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#7E22CE', tag: 'European Dance Pop' },
      { name: 'Ed Sheeran', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#0284C7', tag: 'UK & Europe Pop' },
      { name: 'Coldplay', genreId: 'indie-alt', coverKey: 'indie-alt', accentColor: '#0369A1', tag: 'British Rock' },
      { name: 'Adele', genreId: 'pop-hits', coverKey: 'midnight-jazz', accentColor: '#1D4E89', tag: 'Soul · Pop' },
      { name: 'Daft Punk', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#4338CA', tag: 'French Touch' },
      { name: 'David Guetta', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#1D4ED8', tag: 'European EDM' },
      { name: 'Stromae', genreId: 'electronic-dance', coverKey: 'pop-hits', accentColor: '#0284C7', tag: 'Francophone Pop' },
      { name: 'Queen', genreId: 'classic-rock', coverKey: 'classic-rock', accentColor: '#B45309', tag: 'Classic Rock' },
      { name: 'Arctic Monkeys', genreId: 'indie-alt', coverKey: 'indie-alt', accentColor: '#0F766E', tag: 'UK Indie Rock' },
      { name: 'Calvin Harris', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#4338CA', tag: 'Dance · House' },
      { name: 'RAYE', genreId: 'hiphop-rnb', coverKey: 'pop-hits', accentColor: '#BE123C', tag: 'Europe Top Chart' },
      { name: 'Robin Schulz', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#0284C7', tag: 'German Dance' },
    ],
  },
  {
    code: 'ASIA',
    label: 'Asia',
    shortLabel: 'Asia',
    chartStoreCode: 'id',
    radioCountryCode: 'JP',
    regionCountryCodes: [
      'JP',
      'KR',
      'ID',
      'SG',
      'MY',
      'PH',
      'TH',
      'VN',
      'PK',
      'AE',
      'LK',
      'BD',
      'TW',
      'HK',
      'CN',
      'IN',
    ],
    discoveryCountryCodes: ['JP', 'KR', 'ID', 'SG'],
    defaultGenreId: 'kpop-jpop',
    coverKey: 'kpop-jpop',
    accentColor: '#DB2777',
    curatedTopArtists: [
      { name: 'BTS', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#7E22CE', tag: 'K-Pop Global' },
      { name: 'BLACKPINK', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#DB2777', tag: 'K-Pop Icon' },
      { name: 'YOASOBI', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#E11D48', tag: 'J-Pop #1' },
      { name: 'Tulus', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#0F766E', tag: 'Southeast Asia Pop' },
      { name: 'NewJeans', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#0284C7', tag: 'K-Pop · R&B' },
      { name: 'Mrs. GREEN APPLE', genreId: 'kpop-jpop', coverKey: 'indie-alt', accentColor: '#15803D', tag: 'Japan Top Chart' },
      { name: 'Mahalini', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#BE185D', tag: 'Indo Pop Ballad' },
      { name: 'IU', genreId: 'kpop-jpop', coverKey: 'pop-hits', accentColor: '#BE185D', tag: 'K-Ballad · Pop' },
      { name: 'Atif Aslam', genreId: 'hindi-hits', coverKey: 'punjabi-sufi', accentColor: '#15803D', tag: 'South Asia Icon' },
      { name: 'Vaundy', genreId: 'kpop-jpop', coverKey: 'indie-alt', accentColor: '#D97706', tag: 'J-Pop · Rock' },
      { name: 'aespa', genreId: 'kpop-jpop', coverKey: 'kpop-jpop', accentColor: '#4338CA', tag: 'Korea Top Chart' },
      { name: 'BINI', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#DB2777', tag: 'P-Pop Hit' },
    ],
  },
  {
    code: 'AUSTRALIA',
    label: 'Australia',
    shortLabel: 'Australia',
    chartStoreCode: 'au',
    radioCountryCode: 'AU',
    regionCountryCodes: ['AU', 'NZ'],
    discoveryCountryCodes: ['AU', 'NZ'],
    defaultGenreId: 'indie-alt',
    coverKey: 'indie-alt',
    accentColor: '#0F766E',
    curatedTopArtists: [
      { name: 'Tame Impala', genreId: 'indie-alt', coverKey: 'indie-alt', accentColor: '#0F766E', tag: 'Aussie Psych Rock' },
      { name: 'Kylie Minogue', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#DB2777', tag: 'Australian Pop Icon' },
      { name: 'Sia', genreId: 'pop-hits', coverKey: 'pop-hits', accentColor: '#E11D48', tag: 'Aussie Pop' },
      { name: 'The Kid LAROI', genreId: 'hiphop-rnb', coverKey: 'hiphop-rnb', accentColor: '#D97706', tag: 'Australia Top Chart' },
      { name: 'Troye Sivan', genreId: 'pop-hits', coverKey: 'electronic-dance', accentColor: '#7E22CE', tag: 'Electro Pop' },
      { name: 'AC/DC', genreId: 'classic-rock', coverKey: 'classic-rock', accentColor: '#B45309', tag: 'Aussie Rock Legend' },
      { name: 'RÜFÜS DU SOL', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#0284C7', tag: 'Aussie Electronic' },
      { name: 'Flume', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#4338CA', tag: 'Sydney Electronic' },
      { name: 'Vance Joy', genreId: 'indie-alt', coverKey: 'indie-alt', accentColor: '#047857', tag: 'Indie Folk' },
      { name: 'Dom Dolla', genreId: 'electronic-dance', coverKey: 'electronic-dance', accentColor: '#1D4ED8', tag: 'Melbourne House' },
      { name: '5 Seconds of Summer', genreId: 'pop-hits', coverKey: 'classic-rock', accentColor: '#BE123C', tag: 'Pop Rock' },
      { name: 'Keith Urban', genreId: 'classic-rock', coverKey: 'classic-rock', accentColor: '#92400E', tag: 'Country Rock' },
    ],
  },
];

export const LOCATION_MAP: Record<string, LocationProfile> = Object.fromEntries(
  SUPPORTED_LOCATIONS.map((loc) => [loc.code, loc]),
);

const LEGACY_LOCATION_ALIAS: Record<string, string> = {
  GLOBAL: 'GLOBAL',
  US: 'GLOBAL',
  BR: 'GLOBAL',
  MX: 'GLOBAL',
  NG: 'GLOBAL',
  IN: 'INDIA',
  INDIA: 'INDIA',
  GB: 'EUROPE',
  UK: 'EUROPE',
  FR: 'EUROPE',
  DE: 'EUROPE',
  EU: 'EUROPE',
  EUROPE: 'EUROPE',
  ID: 'ASIA',
  KR: 'ASIA',
  JP: 'ASIA',
  PH: 'ASIA',
  PK: 'ASIA',
  ASIA: 'ASIA',
  AU: 'AUSTRALIA',
  AUSTRALIA: 'AUSTRALIA',
};

export function getLocationProfile(code: string | null | undefined): LocationProfile {
  const upper = String(code || 'GLOBAL').trim().toUpperCase();
  const mapped = LEGACY_LOCATION_ALIAS[upper] ?? upper;
  return LOCATION_MAP[mapped] ?? SUPPORTED_LOCATIONS[0];
}

/**
 * Returns true if a radio station belongs to the selected region (Global matches all stations).
 */
export function stationMatchesRegion(
  station: { countryCode?: string; country?: string },
  locationCode: string,
): boolean {
  const profile = getLocationProfile(locationCode);
  if (profile.regionCountryCodes.length === 0) return true;
  const cc = String(station.countryCode || '').trim().toUpperCase().slice(0, 2);
  if (cc && profile.regionCountryCodes.includes(cc)) {
    return true;
  }
  const countryLower = String(station.country || '').trim().toLowerCase();
  if (profile.code === 'INDIA' && countryLower.includes('india')) return true;
  if (profile.code === 'AUSTRALIA' && (countryLower.includes('australia') || countryLower.includes('new zealand'))) {
    return true;
  }
  return false;
}

export function getAllCuratedRegionArtists(): Array<{
  name: string;
  genreId: RadiofyGenreId;
  coverKey: CoverKey;
  accentColor: string;
  tag: string;
}> {
  const seen = new Set<string>();
  const out: Array<{
    name: string;
    genreId: RadiofyGenreId;
    coverKey: CoverKey;
    accentColor: string;
    tag: string;
  }> = [];
  for (const loc of SUPPORTED_LOCATIONS) {
    for (const a of loc.curatedTopArtists) {
      const k = a.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(a);
    }
  }
  return out;
}

/**
 * Curated musical-kinship clusters so every Artist Radio suggests authentic same-genre
 * & same-era artists ("Fans Also Like"), enriched with catalog & regional chart artists.
 */
const SIMILAR_ARTIST_CLUSTERS: Array<{
  genreId: RadiofyGenreId;
  coverKey: CoverKey;
  accentColor: string;
  artists: string[];
}> = [
  {
    genreId: 'bollywood-retro',
    coverKey: 'kishore-retro',
    accentColor: '#B4321E',
    artists: [
      'Kishore Kumar',
      'Mohammed Rafi',
      'Lata Mangeshkar',
      'Asha Bhosle',
      'Mukesh',
      'Hemlata',
      'Manna Dey',
      'R.D. Burman',
      'Talat Mahmood',
      'Mahendra Kapoor',
    ],
  },
  {
    genreId: 'hindi-hits',
    coverKey: 'bollywood-hits',
    accentColor: '#9D174D',
    artists: [
      'Arijit Singh',
      'Shreya Ghoshal',
      'Sonu Nigam',
      'Udit Narayan',
      'Alka Yagnik',
      'Kumar Sanu',
      'A.R. Rahman',
      'Atif Aslam',
      'Pritam',
      'Jubin Nautiyal',
      'KK',
      'Mohit Chauhan',
    ],
  },
  {
    genreId: 'punjabi-sufi',
    coverKey: 'punjabi-sufi',
    accentColor: '#C2410C',
    artists: [
      'Diljit Dosanjh',
      'Karan Aujla',
      'AP Dhillon',
      'Sidhu Moose Wala',
      'Rahat Fateh Ali Khan',
      'Nusrat Fateh Ali Khan',
      'Jagjit Singh',
      'B Praak',
      'Atif Aslam',
      'Kaifi Khalil',
    ],
  },
  {
    genreId: 'pop-hits',
    coverKey: 'pop-hits',
    accentColor: '#E11D48',
    artists: [
      'The Weeknd',
      'Taylor Swift',
      'Billie Eilish',
      'Bruno Mars',
      'Ed Sheeran',
      'Dua Lipa',
      'Sabrina Carpenter',
      'Adele',
      'Harry Styles',
      'Post Malone',
      'Olivia Rodrigo',
    ],
  },
  {
    genreId: 'pop-hits',
    coverKey: 'pop-hits',
    accentColor: '#DC2626',
    artists: [
      'Tulus',
      'Mahalini',
      'Bernadya',
      'Juicy Luicy',
      'Kahitna',
      'Tiara Andini',
      'Raisa',
      'Sheila On 7',
      'Dewa 19',
      'Denny Caknan',
      'Hindia',
      'Nadin Amizah',
    ],
  },
  {
    genreId: 'hiphop-rnb',
    coverKey: 'hiphop-rnb',
    accentColor: '#D97706',
    artists: [
      'Drake',
      'Kendrick Lamar',
      'SZA',
      'The Weeknd',
      'Beyoncé',
      'Travis Scott',
      'Frank Ocean',
      'J. Cole',
      'Post Malone',
      'Central Cee',
    ],
  },
  {
    genreId: 'kpop-jpop',
    coverKey: 'kpop-jpop',
    accentColor: '#DB2777',
    artists: [
      'BTS',
      'BLACKPINK',
      'aespa',
      'NewJeans',
      'IU',
      'SEVENTEEN',
      'ILLIT',
      'Jung Kook',
      'Stray Kids',
      'TWICE',
    ],
  },
  {
    genreId: 'kpop-jpop',
    coverKey: 'kpop-jpop',
    accentColor: '#BE123C',
    artists: [
      'YOASOBI',
      'Mrs. GREEN APPLE',
      'Vaundy',
      'Kenshi Yonezu',
      'Ado',
      'Fujii Kaze',
      'back number',
      'Official HIGE DANdism',
      'Hikaru Utada',
    ],
  },
  {
    genreId: 'latin-reggaeton',
    coverKey: 'latin-reggaeton',
    accentColor: '#EA580C',
    artists: [
      'Bad Bunny',
      'KAROL G',
      'Peso Pluma',
      'Shakira',
      'Feid',
      'Anitta',
      'Marc Anthony',
      'Luis Miguel',
      'Seu Jorge',
    ],
  },
  {
    genreId: 'afrobeats-world',
    coverKey: 'afrobeats-world',
    accentColor: '#15803D',
    artists: [
      'Burna Boy',
      'Wizkid',
      'Davido',
      'Rema',
      'Tems',
      'Asake',
      'Ayra Starr',
      'Bob Marley',
    ],
  },
  {
    genreId: 'classic-rock',
    coverKey: 'classic-rock',
    accentColor: '#B45309',
    artists: [
      'Queen',
      'Pink Floyd',
      'Led Zeppelin',
      'Fleetwood Mac',
      'The Beatles',
      'Bruce Springsteen',
      'Foo Fighters',
      'Scorpions',
      'Coldplay',
    ],
  },
  {
    genreId: 'electronic-dance',
    coverKey: 'electronic-dance',
    accentColor: '#0284C7',
    artists: [
      'Daft Punk',
      'Calvin Harris',
      'David Guetta',
      'Justice',
      'Robin Schulz',
      'Alok',
      'Dua Lipa',
      'Paul Kalkbrenner',
    ],
  },
  {
    genreId: 'jazz-lounge',
    coverKey: 'midnight-jazz',
    accentColor: '#1D4E89',
    artists: [
      'Miles Davis',
      'John Coltrane',
      'Ella Fitzgerald',
      'Nina Simone',
      'Chet Baker',
      'Stevie Wonder',
      'Antônio Carlos Jobim',
      'Frank Sinatra',
    ],
  },
  {
    genreId: 'indie-alt',
    coverKey: 'indie-alt',
    accentColor: '#0F766E',
    artists: [
      'Tame Impala',
      'Arctic Monkeys',
      'Coldplay',
      'Radiohead',
      'Vance Joy',
      'Lana Del Rey',
      'Phoebe Bridgers',
      'Billie Eilish',
      'RÜFÜS DU SOL',
      'Flume',
      'Troye Sivan',
      'Kylie Minogue',
      'Sia',
      'The Kid LAROI',
      'Dom Dolla',
      '5 Seconds of Summer',
    ],
  },
  {
    genreId: 'classical',
    coverKey: 'classical-symphony',
    accentColor: '#5B3E96',
    artists: [
      'Wolfgang Amadeus Mozart',
      'Ludwig van Beethoven',
      'Johann Sebastian Bach',
      'Frédéric Chopin',
      'Pandit Ravi Shankar',
      'Ustad Zakir Hussain',
    ],
  },
];

/**
 * Returns the known musical genre for a curated regional/global chart or cluster artist
 * so Artist Radio never falls back to an unrelated genre (e.g. Bollywood Retro for Pop stars).
 */
export function getArtistGenreHint(artistName: string): RadiofyGenreId | null {
  const norm = String(artistName || '').trim().toLowerCase();
  if (!norm) return null;
  for (const loc of SUPPORTED_LOCATIONS) {
    const hit = loc.curatedTopArtists.find((a) => a.name.toLowerCase() === norm);
    if (hit) return hit.genreId;
  }
  for (const cluster of SIMILAR_ARTIST_CLUSTERS) {
    if (cluster.artists.some((a) => a.toLowerCase() === norm)) {
      return cluster.genreId;
    }
  }
  return null;
}

export interface SimilarArtistSuggestion {
  name: string;
  genreId: RadiofyGenreId;
  coverKey: CoverKey;
  accentColor: string;
  reason: string;
  artworkUrl?: string;
}

export function getSimilarArtistsForArtist(params: {
  artistName: string;
  genreId?: RadiofyGenreId;
  catalogArtists: RadiofyArtist[];
  locationArtists?: LocationChartArtist[];
  limit?: number;
}): SimilarArtistSuggestion[] {
  const { artistName, genreId, catalogArtists, locationArtists = [], limit = 8 } = params;
  const selfNorm = artistName.trim().toLowerCase();
  const seen = new Set<string>([selfNorm]);
  const out: SimilarArtistSuggestion[] = [];

  const pushUnique = (item: SimilarArtistSuggestion) => {
    const key = item.name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };

  // 1. Direct musical-kinship cluster matches
  for (const cluster of SIMILAR_ARTIST_CLUSTERS) {
    const hit = cluster.artists.some((a) => a.toLowerCase() === selfNorm);
    if (!hit) continue;
    for (const candidate of cluster.artists) {
      pushUnique({
        name: candidate,
        genreId: cluster.genreId,
        coverKey: cluster.coverKey,
        accentColor: cluster.accentColor,
        reason: `Similar to ${artistName}`,
      });
    }
  }

  // 2. Same-genre live catalog artists
  if (genreId) {
    for (const cat of catalogArtists) {
      if (cat.genreId !== genreId) continue;
      pushUnique({
        name: cat.name,
        genreId: cat.genreId,
        coverKey: cat.coverKey,
        accentColor: cat.accentColor,
        reason:
          cat.liveStationCount > 0
            ? `${cat.liveStationCount} live ${cat.liveStationCount === 1 ? 'radio' : 'radios'}`
            : 'Similar artist',
      });
    }
  }

  // 3. Same-genre / same-location chart artists
  for (const loc of locationArtists) {
    if (genreId && loc.genreId !== genreId && out.length >= limit) continue;
    pushUnique({
      name: loc.name,
      genreId: loc.genreId,
      coverKey: loc.coverKey,
      accentColor: loc.accentColor,
      artworkUrl: loc.artworkUrl,
      reason: loc.tag || 'Trending in your region',
    });
  }

  // 4. Fallback to matching genre cluster if artist wasn't in a named cluster
  if (out.length < limit && genreId) {
    for (const cluster of SIMILAR_ARTIST_CLUSTERS) {
      if (cluster.genreId !== genreId) continue;
      for (const candidate of cluster.artists) {
        pushUnique({
          name: candidate,
          genreId: cluster.genreId,
          coverKey: cluster.coverKey,
          accentColor: cluster.accentColor,
          reason: `Similar genre`,
        });
      }
    }
  }

  return out.slice(0, limit);
}
