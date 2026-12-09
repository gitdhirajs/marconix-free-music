export type RadiofyGenreId =
  | 'bollywood-retro'
  | 'hindi-hits'
  | 'punjabi-sufi'
  | 'pop-hits'
  | 'hiphop-rnb'
  | 'classic-rock'
  | 'pop-80s'
  | 'latin-reggaeton'
  | 'kpop-jpop'
  | 'afrobeats-world'
  | 'electronic-dance'
  | 'jazz-lounge'
  | 'classical'
  | 'indie-alt'
  | 'lofi-chill';

export type CoverKey =
  | 'kishore-retro'
  | 'bollywood-hits'
  | 'punjabi-sufi'
  | 'pop-hits'
  | 'hiphop-rnb'
  | 'classic-rock'
  | 'pop-80s'
  | 'latin-reggaeton'
  | 'kpop-jpop'
  | 'afrobeats-world'
  | 'electronic-dance'
  | 'midnight-jazz'
  | 'classical-symphony'
  | 'indie-alt'
  | 'lofi-chill'
  | 'liked'
  | 'world-live'
  | 'custom';

export interface NowPlayingTrack {
  title: string;
  artist: string;
  rawStreamTitle?: string;
  artworkUrl?: string;
  source: 'icy-live' | 'directory-live' | 'station-program';
  updatedAt: number;
}

export interface RecentTrackEntry {
  title: string;
  artist: string;
  heardAt: number;
}

export interface RadiofyStation {
  id: string;
  name: string;
  streamUrl: string;
  country: string;
  countryCode: string;
  city: string;
  genreId: RadiofyGenreId;
  tags: string[];
  featuredArtists: string[];
  bitrate: number;
  codec: string;
  listenersScore: number;
  clickCount?: number;
  isDedicatedArtist?: boolean;
  accentColor: string;
  coverKey: CoverKey;
  nowPlaying: NowPlayingTrack;
  recentTracks: RecentTrackEntry[];
  isDiscovered?: boolean;
}

export interface RadiofyGenreMeta {
  id: RadiofyGenreId;
  label: string;
  shortLabel: string;
  description: string;
  cardColor: string;
  gradientFrom: string;
  coverKey: CoverKey;
}

export interface RadiofyArtist {
  id: string;
  name: string;
  genreId: RadiofyGenreId;
  accentColor: string;
  coverKey: CoverKey;
  subtitle: string;
  liveStationCount: number;
  liveIcyMatchCount: number;
  stationIds: string[];
  currentSongs: Array<{
    stationId: string;
    stationName: string;
    title: string;
    isLiveIcy: boolean;
  }>;
}

export interface RadiofyPlaylist {
  id: string;
  kind: 'artist-radio' | 'editorial' | 'genre' | 'custom' | 'liked';
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  coverKey: CoverKey;
  artistName?: string;
  genreId?: RadiofyGenreId;
  stationIds: string[];
  scheduledStationIds?: string[];
  createdAt?: number;
}

export interface CustomPlaylist {
  id: string;
  title: string;
  description: string;
  stationIds: string[];
  createdAt: number;
}

export interface LikedTrackItem {
  id: string;
  stationId: string;
  songTitle: string;
  artist: string;
  stationName: string;
  genreId: RadiofyGenreId;
  coverKey: CoverKey;
  likedAt: number;
}

export interface CatalogApiResponse {
  stations: RadiofyStation[];
  lastScannedAt: number;
  icyLiveCount: number;
  totalStations: number;
}

export interface SearchApiResponse {
  query: string;
  discoveredStations: RadiofyStation[];
}

export interface ArtistSongTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  artworkUrl: string;
  previewUrl: string;
}

export interface ArtistTracksApiResponse {
  artist: string;
  artistArtworkUrl: string | null;
  tracks: ArtistSongTrack[];
}

export interface SongEndedNotice {
  artistName: string;
  endedSongTitle: string;
  endedStationId: string | null;
  endedStationName: string;
  timestamp: number;
}


