export type WavebandId = 'GRAM' | 'LONG' | 'MED' | 'SW' | 'VHF';

export type StationProgramStyle =
  | 'jazz_ballad'
  | 'dance_band'
  | 'chamber_classical'
  | 'home_service'
  | 'skiffle_pop'
  | 'continental_waltz'
  | 'chanson_paris'
  | 'nordic_maritime';

export interface RadioStation {
  id: string;
  band: WavebandId;
  name: string;
  dialLabel: string;
  location: string;
  /** Frequency in MC/S for VHF, or wavelength in MTRS for MED/LONG, or 78 for GRAM */
  frequency: number;
  /** Normalized horizontal position along the glass tuning scale (0.04 to 0.96) */
  dialPosition: number;
  /** Bandwidth in normalized dial units for station lock width */
  bandwidth: number;
  programTitle: string;
  programStyle: StationProgramStyle;
  /** Real live HTTPS audio stream URL when populated from location directory */
  streamUrl?: string;
  /** Original directory/curated station ID used for allowlisted stream relay fallback */
  sourceId?: string;
  bitrate?: number;
  codec?: string;
}

export interface LiveApiStationInput {
  id: string;
  name: string;
  dialLabel: string;
  location: string;
  countryCode: string;
  streamUrl: string;
  tags: string;
  bitrate?: number;
  codec?: string;
}

export interface WavebandSpec {
  id: WavebandId;
  label: string;
  shortLabel: string;
  unit: string;
  minFreq: number;
  maxFreq: number;
  /** Angle in radians for the right inner waveband pointer knob */
  knobAngle: number;
  description: string;
}

export interface TuningReception {
  band: WavebandId;
  dialPosition: number;
  frequency: number;
  formattedFrequency: string;
  lockedStation: RadioStation | null;
  /** 0 = pure inter-station static, 1 = dead-center locked reception */
  signalStrength: number;
  /** -1..+1 relative detune from locked station center; drives AM heterodyne whistle */
  detuneRatio: number;
  /** Heterodyne whistle frequency in Hz (0 when on VHF/GRAM or dead-center) */
  heterodyneHz: number;
  /** True when reception is strong enough to clearly hear station */
  isLocked: boolean;
}

export interface CountryRegionOption {
  code: string;
  label: string;
}

export const SUPPORTED_COUNTRIES: CountryRegionOption[] = [
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'US-HI', label: 'Hawaii (USA)' },
  { code: 'CA', label: 'Canada' },
  { code: 'IN', label: 'India' },
  { code: 'PK', label: 'Pakistan' },
  { code: 'BD', label: 'Bangladesh' },
  { code: 'LK', label: 'Sri Lanka' },
  { code: 'MV', label: 'Maldives' },
  { code: 'AE', label: 'Dubai (UAE)' },
  { code: 'SA', label: 'Saudi Arabia' },
  { code: 'TR', label: 'Turkey' },
  { code: 'MU', label: 'Mauritius' },
  { code: 'FJ', label: 'Fiji' },
  { code: 'SR', label: 'Suriname' },
  { code: 'AU', label: 'Australia' },
  { code: 'NZ', label: 'New Zealand' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'South Korea' },
  { code: 'CN', label: 'China' },
  { code: 'SG', label: 'Singapore' },
  { code: 'MY', label: 'Malaysia' },
  { code: 'ID', label: 'Indonesia' },
  { code: 'PH', label: 'Philippines' },
  { code: 'TH', label: 'Thailand' },
  { code: 'VN', label: 'Vietnam' },
  { code: 'FR', label: 'France' },
  { code: 'DE', label: 'Germany' },
  { code: 'IT', label: 'Italy' },
  { code: 'ES', label: 'Spain' },
  { code: 'PT', label: 'Portugal' },
  { code: 'NL', label: 'Netherlands' },
  { code: 'CH', label: 'Switzerland' },
  { code: 'AT', label: 'Austria' },
  { code: 'BE', label: 'Belgium' },
  { code: 'IE', label: 'Ireland' },
  { code: 'PL', label: 'Poland' },
  { code: 'GR', label: 'Greece' },
  { code: 'SE', label: 'Sweden' },
  { code: 'NO', label: 'Norway' },
  { code: 'IS', label: 'Iceland' },
  { code: 'RU', label: 'Russia' },
  { code: 'MX', label: 'Mexico' },
  { code: 'BR', label: 'Brazil' },
  { code: 'AR', label: 'Argentina' },
  { code: 'CO', label: 'Colombia' },
  { code: 'CU', label: 'Cuba' },
  { code: 'JM', label: 'Jamaica' },
  { code: 'ZA', label: 'South Africa' },
  { code: 'EG', label: 'Egypt' },
  { code: 'MA', label: 'Morocco' },
  { code: 'NG', label: 'Nigeria' },
  { code: 'KE', label: 'Kenya' },
];

export const WAVEBAND_ORDER: WavebandId[] = ['GRAM', 'LONG', 'MED', 'SW', 'VHF'];

export const WAVEBANDS: Record<WavebandId, WavebandSpec> = {
  GRAM: {
    id: 'GRAM',
    label: 'Gramophone',
    shortLabel: 'GRAM',
    unit: '78 RPM',
    minFreq: 0,
    maxFreq: 0,
    knobAngle: -0.68,
    description: 'Auxiliary Phono Input',
  },
  LONG: {
    id: 'LONG',
    label: 'Long Wave',
    shortLabel: 'LONG',
    unit: 'MTRS',
    minFreq: 1150,
    maxFreq: 2050,
    knobAngle: -0.28,
    description: '1150 – 2050 Metres',
  },
  MED: {
    id: 'MED',
    label: 'Medium Wave',
    shortLabel: 'MED',
    unit: 'MTRS',
    minFreq: 185,
    maxFreq: 575,
    knobAngle: 0.08,
    description: '185 – 575 Metres',
  },
  SW: {
    id: 'SW',
    label: 'Short Wave',
    shortLabel: 'SW',
    unit: 'MHz',
    minFreq: 3.2,
    maxFreq: 21.8,
    knobAngle: 0.42,
    description: '3.2 – 21.8 MHz (World Shortwave)',
  },
  VHF: {
    id: 'VHF',
    label: 'VHF / FM',
    shortLabel: 'VHF',
    unit: 'MC/S',
    minFreq: 86.0,
    maxFreq: 100.5,
    knobAngle: 0.72,
    description: '86 – 100.5 MC/S',
  },
};

export const GRAMOPHONE_STATION: RadioStation = {
  id: 'gram-lp',
  band: 'GRAM',
  name: 'Gramophone Phono',
  dialLabel: 'GRAM',
  location: 'Turntable Input',
  frequency: 78,
  dialPosition: 0.5,
  bandwidth: 1.0,
  programTitle: 'Midnight Velvet — 1957 Lounge Quartet',
  programStyle: 'jazz_ballad',
};

/** Default classic stations before location live directory loads */
export const DEFAULT_STATIONS: RadioStation[] = [
  GRAMOPHONE_STATION,
  {
    id: 'lw-kalundborg',
    band: 'LONG',
    name: 'Kalundborg',
    dialLabel: 'KALUNDBORG',
    location: 'Denmark',
    frequency: 1224,
    dialPosition: (1224 - 1150) / 900,
    bandwidth: 0.055,
    programTitle: 'Nordic Shipping & Evening Harmonies',
    programStyle: 'nordic_maritime',
  },
  {
    id: 'lw-oslo',
    band: 'LONG',
    name: 'Oslo',
    dialLabel: 'OSLO',
    location: 'Norway',
    frequency: 1376,
    dialPosition: (1376 - 1150) / 900,
    bandwidth: 0.055,
    programTitle: 'Fjord Nocturne — Studio Ensemble',
    programStyle: 'nordic_maritime',
  },
  {
    id: 'lw-light',
    band: 'LONG',
    name: 'BBC Light Programme',
    dialLabel: 'LIGHT',
    location: 'Droitwich, UK',
    frequency: 1500,
    dialPosition: (1500 - 1150) / 900,
    bandwidth: 0.06,
    programTitle: 'Dance Band Parade — Live from Maida Vale',
    programStyle: 'dance_band',
  },
  {
    id: 'lw-allouis',
    band: 'LONG',
    name: 'Allouis',
    dialLabel: 'ALLOUIS',
    location: 'Paris, France',
    frequency: 1829,
    dialPosition: (1829 - 1150) / 900,
    bandwidth: 0.06,
    programTitle: 'Soirée Parisienne — Chanson & Accordion',
    programStyle: 'chanson_paris',
  },
  {
    id: 'mw-luxemburg',
    band: 'MED',
    name: 'Radio Luxemburg',
    dialLabel: 'LUXEMBURG',
    location: 'Luxembourg',
    frequency: 208,
    dialPosition: (208 - 185) / 390,
    bandwidth: 0.045,
    programTitle: '208 Top Twenty Skiffle & Swing',
    programStyle: 'skiffle_pop',
  },
  {
    id: 'mw-light',
    band: 'MED',
    name: 'BBC Light (MW)',
    dialLabel: 'LIGHT',
    location: 'Brookmans Park, UK',
    frequency: 247,
    dialPosition: (247 - 185) / 390,
    bandwidth: 0.045,
    programTitle: 'Tea Dance Ballroom Broadcast',
    programStyle: 'dance_band',
  },
  {
    id: 'mw-hilversum2',
    band: 'MED',
    name: 'Hilversum 2',
    dialLabel: 'HILVERSUM 2',
    location: 'Netherlands',
    frequency: 298,
    dialPosition: (298 - 185) / 390,
    bandwidth: 0.045,
    programTitle: 'Continental Café Waltz Hour',
    programStyle: 'continental_waltz',
  },
  {
    id: 'mw-home',
    band: 'MED',
    name: 'BBC Home Service',
    dialLabel: 'HOME',
    location: 'London, UK',
    frequency: 330,
    dialPosition: (330 - 185) / 390,
    bandwidth: 0.048,
    programTitle: 'Greenwich Pips & Evening Concert',
    programStyle: 'home_service',
  },
  {
    id: 'mw-scottish',
    band: 'MED',
    name: 'BBC Scottish',
    dialLabel: 'SCOTTISH',
    location: 'Westerglen, UK',
    frequency: 371,
    dialPosition: (371 - 185) / 390,
    bandwidth: 0.045,
    programTitle: 'Highland Strings & Broadcast Recital',
    programStyle: 'chamber_classical',
  },
  {
    id: 'mw-hilversum1',
    band: 'MED',
    name: 'Hilversum 1',
    dialLabel: 'HILVERSUM 1',
    location: 'Netherlands',
    frequency: 402,
    dialPosition: (402 - 185) / 390,
    bandwidth: 0.045,
    programTitle: 'Amsterdam Promenade Orchestra',
    programStyle: 'continental_waltz',
  },
  {
    id: 'mw-third',
    band: 'MED',
    name: 'BBC Third (MW)',
    dialLabel: 'THIRD',
    location: 'Daventry, UK',
    frequency: 464,
    dialPosition: (464 - 185) / 390,
    bandwidth: 0.048,
    programTitle: 'Chamber Music in G Minor',
    programStyle: 'chamber_classical',
  },
  {
    id: 'mw-brussels',
    band: 'MED',
    name: 'Brussels',
    dialLabel: 'BRUSSELS',
    location: 'Belgium',
    frequency: 515,
    dialPosition: (515 - 185) / 390,
    bandwidth: 0.048,
    programTitle: 'Chanson & Salon Nocturne',
    programStyle: 'chanson_paris',
  },
  {
    id: 'sw-dw',
    band: 'SW',
    name: 'Deutsche Welle SW',
    dialLabel: 'DEUTSCHE W',
    location: 'Cologne, Germany',
    frequency: 6.08,
    dialPosition: (6.08 - 3.2) / 18.6,
    bandwidth: 0.048,
    programTitle: 'European Shortwave Relay — 49m Band',
    programStyle: 'continental_waltz',
  },
  {
    id: 'sw-bbcws',
    band: 'SW',
    name: 'BBC World Service',
    dialLabel: 'BBC WORLD',
    location: 'London, UK',
    frequency: 9.41,
    dialPosition: (9.41 - 3.2) / 18.6,
    bandwidth: 0.052,
    programTitle: 'World News & Greenwich Time Signal — 31m Band',
    programStyle: 'home_service',
  },
  {
    id: 'sw-nhk',
    band: 'SW',
    name: 'Radio Japan NHK',
    dialLabel: 'TOKYO NHK',
    location: 'Tokyo, Japan',
    frequency: 11.82,
    dialPosition: (11.82 - 3.2) / 18.6,
    bandwidth: 0.048,
    programTitle: 'Pacific Shortwave Evening Concert — 25m Band',
    programStyle: 'chamber_classical',
  },
  {
    id: 'sw-voa',
    band: 'SW',
    name: 'Voice of America SW',
    dialLabel: 'VOA WORLD',
    location: 'Washington, US',
    frequency: 15.21,
    dialPosition: (15.21 - 3.2) / 18.6,
    bandwidth: 0.05,
    programTitle: 'Jazz Hour International — 19m Band',
    programStyle: 'jazz_ballad',
  },
  {
    id: 'sw-rfi',
    band: 'SW',
    name: 'Radio France Int.',
    dialLabel: 'RFI PARIS',
    location: 'Paris, France',
    frequency: 17.62,
    dialPosition: (17.62 - 3.2) / 18.6,
    bandwidth: 0.05,
    programTitle: 'Paris Monde Shortwave — 16m Band',
    programStyle: 'chanson_paris',
  },
  {
    id: 'vhf-light',
    band: 'VHF',
    name: 'BBC Light Programme',
    dialLabel: 'LIGHT',
    location: 'Wrotham VHF',
    frequency: 89.1,
    dialPosition: (89.1 - 86.0) / 14.5,
    bandwidth: 0.055,
    programTitle: 'Saturday Swing & Big Band Classics',
    programStyle: 'dance_band',
  },
  {
    id: 'vhf-third',
    band: 'VHF',
    name: 'BBC Third Programme',
    dialLabel: 'THIRD',
    location: 'Wrotham VHF',
    frequency: 91.3,
    dialPosition: (91.3 - 86.0) / 14.5,
    bandwidth: 0.055,
    programTitle: 'Late Evening Chamber & Harp Recital',
    programStyle: 'chamber_classical',
  },
  {
    id: 'vhf-home',
    band: 'VHF',
    name: 'BBC Home Service',
    dialLabel: 'HOME',
    location: 'Wrotham VHF',
    frequency: 93.5,
    dialPosition: (93.5 - 86.0) / 14.5,
    bandwidth: 0.058,
    programTitle: 'Big Ben Chimes & Symphony Broadcast',
    programStyle: 'home_service',
  },
  {
    id: 'vhf-jazz',
    band: 'VHF',
    name: 'Continental FM Relay',
    dialLabel: 'RELAY',
    location: 'Cross-Channel VHF',
    frequency: 97.4,
    dialPosition: (97.4 - 86.0) / 14.5,
    bandwidth: 0.055,
    programTitle: 'After-Hours Jazz Quartet',
    programStyle: 'jazz_ballad',
  },
];

// Keep backward-compatible export alias
export const STATIONS = DEFAULT_STATIONS;

const FALLBACK_STYLES: StationProgramStyle[] = [
  'dance_band',
  'jazz_ballad',
  'chamber_classical',
  'home_service',
  'skiffle_pop',
  'continental_waltz',
  'chanson_paris',
  'nordic_maritime',
];

/**
 * Verified HTTP 200 audio/* international & heritage broadcast streams used to ensure
 * Shortwave (SW), Long Wave (LW), and smaller-country Medium Wave (MW) bands always carry
 * authentic, playable, band-appropriate broadcasts without ever duplicating local FM channels.
 */
const VERIFIED_SW_WORLD_STREAMS: LiveApiStationInput[] = [
  {
    id: 'world-sw-bbcws',
    name: 'BBC World Service',
    dialLabel: 'BBC WORLD',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service',
    tags: 'Shortwave · World News',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'world-sw-fip',
    name: 'FIP Radio France',
    dialLabel: 'FIP PARIS',
    location: 'Paris, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    tags: 'Shortwave · Jazz · World',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'world-sw-swissjazz',
    name: 'Radio Swiss Jazz',
    dialLabel: 'SWISS JAZZ',
    location: 'Bern, Switzerland',
    countryCode: 'CH',
    streamUrl: 'https://stream.srg-ssr.ch/m/rsj/mp3_128',
    tags: 'Shortwave · Jazz · Swing',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'world-sw-paradise',
    name: 'Radio Paradise World',
    dialLabel: 'PARADISE',
    location: 'California, US',
    countryCode: 'US',
    streamUrl: 'https://stream.radioparadise.com/mp3-128',
    tags: 'Shortwave · Eclectic World',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'world-sw-kexp',
    name: 'KEXP Seattle Int.',
    dialLabel: 'KEXP INT',
    location: 'Seattle, US',
    countryCode: 'US',
    streamUrl: 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3',
    tags: 'Shortwave · Indie · World',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'world-sw-swisspop',
    name: 'Radio Swiss Pop',
    dialLabel: 'SWISS POP',
    location: 'Bern, Switzerland',
    countryCode: 'CH',
    streamUrl: 'https://stream.srg-ssr.ch/m/rsp/mp3_128',
    tags: 'Shortwave · Pop · Europe',
    bitrate: 128,
    codec: 'MP3',
  },
];

const VERIFIED_LW_CLASSIC_STREAMS: LiveApiStationInput[] = [
  {
    id: 'classic-lw-franceinter',
    name: 'France Inter (Allouis LW)',
    dialLabel: 'FRANCE INTER',
    location: 'Allouis, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/franceinter-midfi.mp3',
    tags: 'Long Wave · National',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-lw-franceculture',
    name: 'France Culture LW',
    dialLabel: 'FR CULTURE',
    location: 'Paris, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/franceculture-midfi.mp3',
    tags: 'Long Wave · Culture · Talk',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-lw-swissclassic',
    name: 'Radio Swiss Classic',
    dialLabel: 'SWISS CLASSIC',
    location: 'Basel, Switzerland',
    countryCode: 'CH',
    streamUrl: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128',
    tags: 'Long Wave · Classical',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-lw-francemusique',
    name: 'France Musique',
    dialLabel: 'FR MUSIQUE',
    location: 'Paris, France',
    countryCode: 'FR',
    streamUrl: 'https://icecast.radiofrance.fr/francemusique-midfi.mp3',
    tags: 'Long Wave · Symphony',
    bitrate: 128,
    codec: 'MP3',
  },
];

const VERIFIED_MW_CLASSIC_STREAMS: LiveApiStationInput[] = [
  {
    id: 'classic-mw-gold',
    name: 'Gold Classic AM',
    dialLabel: 'GOLD AM',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/GoldMP3',
    tags: 'Medium Wave · Classic Hits',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-mw-oldies',
    name: '181.FM Good Time Oldies',
    dialLabel: 'GOOD OLDIES',
    location: 'Virginia, US',
    countryCode: 'US',
    streamUrl: 'https://listen.181fm.com/181-greatoldies_128k.mp3',
    tags: 'Medium Wave · Vintage Oldies',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-mw-chill',
    name: 'Smooth Chill AM',
    dialLabel: 'SMOOTH CHILL',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/ChillMP3',
    tags: 'Medium Wave · Easy Listening',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-mw-mellow',
    name: 'Radio Paradise Mellow',
    dialLabel: 'MELLOW MIX',
    location: 'California, US',
    countryCode: 'US',
    streamUrl: 'https://stream.radioparadise.com/mellow-128',
    tags: 'Medium Wave · Acoustic',
    bitrate: 128,
    codec: 'AAC',
  },
];

const VERIFIED_FM_CLASSIC_STREAMS: LiveApiStationInput[] = [
  {
    id: 'classic-fm-uk',
    name: 'Classic FM UK',
    dialLabel: 'CLASSIC FM',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/ClassicFMMP3',
    tags: 'FM · Classical · Symphony',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-fm-heart80s',
    name: 'Heart 80s FM',
    dialLabel: 'HEART 80S',
    location: 'London, UK',
    countryCode: 'GB',
    streamUrl: 'https://media-ssl.musicradio.com/Heart80sMP3',
    tags: 'FM · 80s Hits · Pop',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-fm-eagle',
    name: '181.FM The Eagle Rock',
    dialLabel: 'THE EAGLE',
    location: 'Virginia, US',
    countryCode: 'US',
    streamUrl: 'https://listen.181fm.com/181-eagle_128k.mp3',
    tags: 'FM · Classic Rock',
    bitrate: 128,
    codec: 'MP3',
  },
  {
    id: 'classic-fm-rprock',
    name: 'Radio Paradise Rock',
    dialLabel: 'RP ROCK',
    location: 'California, US',
    countryCode: 'US',
    streamUrl: 'https://stream.radioparadise.com/rock-128',
    tags: 'FM · Rock · Eclectic',
    bitrate: 128,
    codec: 'AAC',
  },
];

function classifyStationBand(item: LiveApiStationInput): Exclude<WavebandId, 'GRAM'> {
  const text = `${item.name} ${item.tags}`.toLowerCase();
  if (
    /\bshortwave\b|\bsw\b|world\s*service|world\s*radio|international|overseas|radio\s*ceylon|\bslbc\b|\brfi\b|\bvoa\b/.test(
      text,
    )
  ) {
    return 'SW';
  }
  const hasExplicitFm = /\bfm\b|\bvhf\b|\b\d{2,3}\.\d\b/.test(text);
  if (hasExplicitFm) {
    return 'VHF';
  }
  if (/\blw\b|long\s*wave|\bclassical\b|symphony|opera|culture|public\s*radio/.test(text)) {
    return 'LONG';
  }
  if (
    /\bam\b|\bm[wv]\b|\bkhz\b|news|talk|sport|oldies|gold|retro|60s|70s|80s|classic|heritage|purane|evergreen|kishore|rafi|lata|mukesh|devotional|bhakti|quran|islamic/.test(
      text,
    )
  ) {
    return 'MED';
  }
  if (
    /bollywood|hindi|tamil|telugu|punjabi|filmy|mirchi|hungama|gaana|pop|rock|hits|dance|hip.?hop|rap|indie|chill|lounge|jazz|k-?pop|top\s*40|electronic|rnb|latin|reggae|music/.test(
      text,
    )
  ) {
    return 'VHF';
  }
  return 'MED';
}

/**
 * Pure mapper: classifies live location-fetched stations onto authentic VHF/FM, MW, LW, and SW
 * wavebands with strict zero-duplication across bands. For smaller nations with only a few local
 * stations (e.g. Maldives, Fiji), FM/MW keep genuine local broadcasters while topping up sparse
 * bands with verified distinct international & classic streams instead of mirroring local FM.
 */
export function buildLiveStationCatalog(liveStations: LiveApiStationInput[]): RadioStation[] {
  if (!liveStations || liveStations.length === 0) {
    return DEFAULT_STATIONS;
  }

  const result: RadioStation[] = [GRAMOPHONE_STATION];
  const usedUrls = new Set<string>();
  const usedLabels = new Set<string>();

  const claim = (item: LiveApiStationInput): boolean => {
    const urlKey = item.streamUrl.trim().toLowerCase();
    const labelKey = item.dialLabel.trim().toUpperCase();
    if (!urlKey || usedUrls.has(urlKey) || usedLabels.has(labelKey)) return false;
    usedUrls.add(urlKey);
    usedLabels.add(labelKey);
    return true;
  };

  const buckets: Record<Exclude<WavebandId, 'GRAM'>, LiveApiStationInput[]> = {
    VHF: [],
    MED: [],
    LONG: [],
    SW: [],
  };

  const bandCap: Record<Exclude<WavebandId, 'GRAM'>, number> = {
    VHF: 14,
    MED: 14,
    SW: 10,
    LONG: 8,
  };

  const overflow: LiveApiStationInput[] = [];

  // Pass 1: Place each station onto its most authentic broadcast band
  for (const item of liveStations) {
    const target = classifyStationBand(item);
    if (buckets[target].length < bandCap[target] && claim(item)) {
      buckets[target].push(item);
    } else {
      overflow.push(item);
    }
  }

  // Pass 2: Distribute remaining unique local stations (fill FM & MW evenly; never put explicit FM on SW/LW)
  for (const item of overflow) {
    const isExplicitFm = /\bfm\b|\bvhf\b/i.test(`${item.name} ${item.tags}`);
    const order: Array<Exclude<WavebandId, 'GRAM'>> = isExplicitFm
      ? ['VHF', 'MED']
      : buckets.VHF.length < buckets.MED.length
        ? ['VHF', 'MED', 'LONG', 'SW']
        : ['MED', 'VHF', 'LONG', 'SW'];
    for (const band of order) {
      if (buckets[band].length < bandCap[band] && claim(item)) {
        buckets[band].push(item);
        break;
      }
    }
  }

  // Pass 3: Ensure every waveband has at least 4-5 distinct, authentic, verified playable stations
  const topUp = (
    band: Exclude<WavebandId, 'GRAM'>,
    pool: LiveApiStationInput[],
    targetMin: number,
  ) => {
    for (const candidate of pool) {
      if (buckets[band].length >= targetMin) break;
      if (claim(candidate)) {
        buckets[band].push(candidate);
      }
    }
  };

  // Shortwave is inherently an international world band: fill up to 5 with global SW broadcasters
  topUp('SW', VERIFIED_SW_WORLD_STREAMS, 5);
  // Long Wave receives regional/European LW public & classical channels
  topUp('LONG', VERIFIED_LW_CLASSIC_STREAMS, 4);
  // Medium Wave tops up to 4 if local MW stations are scarce
  topUp('MED', VERIFIED_MW_CLASSIC_STREAMS, 4);
  // VHF/FM tops up to 4 if a small country has fewer than 4 local FM stations
  topUp('VHF', VERIFIED_FM_CLASSIC_STREAMS, 4);

  const placeOnBand = (
    items: LiveApiStationInput[],
    band: Exclude<WavebandId, 'GRAM'>,
    baseBandwidth: number,
  ) => {
    const count = items.length;
    if (count === 0) return;
    // Scale lock bandwidth smoothly when a band carries many popular stations so neighbors never collide
    const spacing = count > 1 ? 0.84 / (count - 1) : 1;
    const effectiveBandwidth = Math.max(0.022, Math.min(baseBandwidth, spacing * 0.72));
    items.forEach((item, idx) => {
      // Spread cleanly between 0.08 and 0.92 across the printed glass dial
      const dialPos = count === 1 ? 0.5 : 0.08 + (idx / (count - 1)) * 0.84;
      const freq = dialPositionToFrequency(band, dialPos);
      const exactPos = frequencyToDialPosition(band, freq);
      result.push({
        id: `${band.toLowerCase()}-${item.id}-${idx}`,
        sourceId: item.id,
        band,
        name: item.name,
        dialLabel: item.dialLabel,
        location: item.location,
        frequency: freq,
        dialPosition: exactPos,
        bandwidth: effectiveBandwidth,
        programTitle: item.tags || `Live ${band} Broadcast`,
        programStyle: FALLBACK_STYLES[idx % FALLBACK_STYLES.length],
        streamUrl: item.streamUrl,
        bitrate: item.bitrate,
        codec: item.codec,
      });
    });
  };

  placeOnBand(buckets.VHF, 'VHF', 0.056);
  placeOnBand(buckets.MED, 'MED', 0.052);
  placeOnBand(buckets.LONG, 'LONG', 0.06);
  placeOnBand(buckets.SW, 'SW', 0.048);

  return result;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function getStationsForBand(
  band: WavebandId,
  catalog: RadioStation[] = DEFAULT_STATIONS,
): RadioStation[] {
  return catalog.filter((s) => s.band === band);
}

/**
 * Converts a normalized dial needle position (0..1) into the printed scale reading
 * for the selected waveband.
 */
export function dialPositionToFrequency(band: WavebandId, dialPosition: number): number {
  const pos = clamp01(dialPosition);
  const spec = WAVEBANDS[band];
  if (band === 'GRAM') return 78;
  const raw = spec.minFreq + pos * (spec.maxFreq - spec.minFreq);
  if (band === 'VHF') {
    return Math.round(raw * 10) / 10;
  }
  if (band === 'SW') {
    return Math.round(raw * 100) / 100;
  }
  return Math.round(raw);
}

export function frequencyToDialPosition(band: WavebandId, frequency: number): number {
  const spec = WAVEBANDS[band];
  if (band === 'GRAM' || spec.maxFreq === spec.minFreq) return 0.5;
  return clamp01((frequency - spec.minFreq) / (spec.maxFreq - spec.minFreq));
}

export function formatFrequencyReading(band: WavebandId, frequency: number): string {
  if (band === 'GRAM') return 'PHONO · 78 RPM';
  if (band === 'VHF') return `${frequency.toFixed(1)} MC/S`;
  if (band === 'SW') return `${frequency.toFixed(2)} MHz`;
  return `${Math.round(frequency)} MTRS`;
}

/**
 * Computes exact reception physics for a given band, dial needle position, and station catalog.
 */
export function evaluateReception(
  band: WavebandId,
  dialPosition: number,
  catalog: RadioStation[] = DEFAULT_STATIONS,
): TuningReception {
  const pos = clamp01(dialPosition);
  const frequency = dialPositionToFrequency(band, pos);
  const formattedFrequency = formatFrequencyReading(band, frequency);

  if (band === 'GRAM') {
    const gramStation = catalog.find((s) => s.band === 'GRAM') ?? GRAMOPHONE_STATION;
    return {
      band,
      dialPosition: pos,
      frequency: 78,
      formattedFrequency,
      lockedStation: gramStation,
      signalStrength: 1,
      detuneRatio: 0,
      heterodyneHz: 0,
      isLocked: true,
    };
  }

  const bandStations = getStationsForBand(band, catalog);
  let bestStation: RadioStation | null = null;
  let bestStrength = 0;
  let bestDelta = 0;

  for (const station of bandStations) {
    const delta = pos - station.dialPosition;
    const sigma = station.bandwidth * 0.48;
    const strength = Math.exp(-0.5 * (delta / sigma) * (delta / sigma));
    if (strength > bestStrength) {
      bestStrength = strength;
      bestStation = station;
      bestDelta = delta;
    }
  }

  const signalStrength = bestStrength < 0.03 ? 0 : Math.min(1, bestStrength);
  const isLocked = signalStrength >= 0.42 && bestStation !== null;

  let detuneRatio = 0;
  let heterodyneHz = 0;
  if (bestStation && signalStrength > 0.04) {
    detuneRatio = Math.max(-1, Math.min(1, bestDelta / bestStation.bandwidth));
    // Authentic AM/LW/SW carrier heterodyne whistle as pointer approaches zero-beat
    if (band === 'MED' || band === 'LONG' || band === 'SW') {
      const absDetune = Math.abs(detuneRatio);
      if (absDetune > 0.07 && absDetune < 0.95) {
        heterodyneHz = Math.round((band === 'SW' ? 240 : 180) + absDetune * (band === 'SW' ? 2900 : 2400));
      }
    }
  }

  return {
    band,
    dialPosition: pos,
    frequency,
    formattedFrequency,
    lockedStation: signalStrength >= 0.2 ? bestStation : null,
    signalStrength,
    detuneRatio,
    heterodyneHz,
    isLocked,
  };
}

/**
 * Cycles the waveband selector forward or backward with clamping (like a physical rotary switch).
 */
export function stepWaveband(
  current: WavebandId,
  delta: 1 | -1,
  allowedBands: WavebandId[] = WAVEBAND_ORDER,
): WavebandId {
  const list = allowedBands.length > 0 ? allowedBands : WAVEBAND_ORDER;
  const idx = list.indexOf(current);
  if (idx === -1) return list[0];
  const next = Math.max(0, Math.min(list.length - 1, idx + delta));
  return list[next];
}
