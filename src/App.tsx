import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Library, Radio, Search } from 'lucide-react';
import { CreatePlaylistModal } from './components/radiofy/CreatePlaylistModal';
import { HomeView } from './components/radiofy/HomeView';
import { LiveRadarView } from './components/radiofy/LiveRadarView';
import { NowPlayingPanel } from './components/radiofy/NowPlayingPanel';
import { PlayerBar } from './components/radiofy/PlayerBar';
import { PlaylistDetailView } from './components/radiofy/PlaylistDetailView';
import { SearchView } from './components/radiofy/SearchView';
import { Sidebar } from './components/radiofy/Sidebar';
import { StationDetailView } from './components/radiofy/StationDetailView';
import { TopBar } from './components/radiofy/TopBar';
import { PlayerConnectionStatus, RadiofyAudioPlayer } from './radiofy/audioPlayer';
import { seedArtistArtwork } from './radiofy/artistArtCache';
import { createInitialSeedStations } from './radiofy/catalogSeed';
import { getLocationProfile, LocationChartsResponse } from './radiofy/locationCharts';
import {
  addStationToUserPlaylist,
  buildArtistRadioPlaylist,
  buildEditorialPlaylists,
  buildGenrePlaylist,
  canonicalizeArtistName,
  createUserPlaylist,
  deleteUserPlaylist,
  evaluateArtistSongEnd,
  extractArtistsFromCatalog,
  getLiveTrackKey,
  hasLiveSongChanged,
  pickNextCrossRadioStation,
  removeStationFromUserPlaylist,
  shouldActOnArtistSongTransition,
  toggleLikedStationTrack,
} from './radiofy/radiofyLogic';
import {
  ArtistSongTrack,
  ArtistTracksApiResponse,
  CatalogApiResponse,
  CustomPlaylist,
  LikedTrackItem,
  RadiofyGenreId,
  RadiofyPlaylist,
  RadiofyStation,
  SearchApiResponse,
  SongEndedNotice,
} from './radiofy/types';

type RouteView =
  | { type: 'home' }
  | { type: 'search' }
  | { type: 'radar' }
  | { type: 'liked' }
  | { type: 'playlist'; playlistId: string }
  | { type: 'artist'; artistName: string }
  | { type: 'station'; stationId: string }
  | { type: 'genre'; genreId: RadiofyGenreId }
  | { type: 'custom'; customId: string };

const STORAGE_LIKED_KEY = 'radiofy_liked_v1';
const STORAGE_CUSTOM_PL_KEY = 'radiofy_custom_playlists_v1';
const STORAGE_FOLLOWED_ARTISTS_KEY = 'akashvanix_followed_artists_v1';
const STORAGE_VOLUME_KEY = 'radiofy_volume_v1';
const STORAGE_LOCATION_KEY = 'akashvanix_location_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [stations, setStations] = useState<RadiofyStation[]>(() =>
    createInitialSeedStations(Date.now()),
  );
  const [lastScannedAt, setLastScannedAt] = useState<number>(() => Date.now());
  const [isScanning, setIsScanning] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(false);

  // Navigation history stack (Spotify desktop Back / Forward)
  const [navState, setNavState] = useState<{ stack: RouteView[]; index: number }>({
    stack: [{ type: 'home' }],
    index: 0,
  });
  const currentView = navState.stack[navState.index] ?? { type: 'home' };

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [isExpandingArtist, setIsExpandingArtist] = useState(false);
  const [locationCode, setLocationCode] = useState<string>(
    () => getLocationProfile(readStoredJson<string>(STORAGE_LOCATION_KEY, 'GLOBAL')).code,
  );
  const [locationCharts, setLocationCharts] = useState<LocationChartsResponse | null>(null);

  // Persistent user library
  const [likedItems, setLikedItems] = useState<LikedTrackItem[]>(() =>
    readStoredJson<LikedTrackItem[]>(STORAGE_LIKED_KEY, []),
  );
  const [customPlaylists, setCustomPlaylists] = useState<CustomPlaylist[]>(() =>
    readStoredJson<CustomPlaylist[]>(STORAGE_CUSTOM_PL_KEY, []),
  );
  const [followedArtists, setFollowedArtists] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_FOLLOWED_ARTISTS_KEY, []),
  );

  // Playback & Cross-Radio Spotify Playlist state
  const [activeStationId, setActiveStationId] = useState<string | null>('rf-kishore-classics');
  const [activeArtistTrack, setActiveArtistTrack] = useState<ArtistSongTrack | null>(null);
  const [artistTracksQueue, setArtistTracksQueue] = useState<ArtistSongTrack[]>([]);
  const [viewedArtistTracks, setViewedArtistTracks] = useState<ArtistTracksApiResponse | null>(null);
  const [isLoadingArtistTracks, setIsLoadingArtistTracks] = useState(false);
  const [activePlaylistArtist, setActivePlaylistArtist] = useState<string | null>('Kishore Kumar');
  const [queueIds, setQueueIds] = useState<string[]>(() => [
    'rf-kishore-classics',
    'rf-bolly-retro-gold',
    'rf-gaane-purane',
    'rf-vividh-bharati',
    'rf-air-fm-gold',
    'rf-rafi-evergreen',
    'rf-lata-melodies',
  ]);
  const [playerStatus, setPlayerStatus] = useState<PlayerConnectionStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string | undefined>(undefined);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [volume, setVolume] = useState<number>(() =>
    readStoredJson<number>(STORAGE_VOLUME_KEY, 0.8),
  );
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  // Default ON so when a song ends, MarconiX automatically moves to the next new/unplayed
  // live radio, and STOPS cleanly once every live radio in the list has been played.
  const [smartSwitch, setSmartSwitch] = useState(true);
  const [switchNotice, setSwitchNotice] = useState<string | null>(null);
  const [endedSongNotice, setEndedSongNotice] = useState<SongEndedNotice | null>(null);

  const mainRef = useRef<HTMLElement | null>(null);
  const playerRef = useRef<RadiofyAudioPlayer | null>(null);
  const artistTracksCacheRef = useRef<Map<string, ArtistTracksApiResponse>>(new Map());
  const currentTrackKeyRef = useRef<string | null>(null);
  const currentTrackTitleRef = useRef<string>('');
  const smartSwitchRef = useRef(smartSwitch);
  smartSwitchRef.current = smartSwitch;
  const playedStationHistoryRef = useRef<string[]>([]);
  const playedTrackKeysRef = useRef<string[]>([]);
  const sessionContextKeyRef = useRef<string>('');
  const elapsedSecondsRef = useRef(0);
  elapsedSecondsRef.current = elapsedSeconds;
  const switchNoticeTimerRef = useRef<number | null>(null);

  // Always scroll the main viewport back to the top whenever switching artists, playlists, or pages
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [currentView]);

  // Derived catalog entities
  const artists = useMemo(() => extractArtistsFromCatalog(stations), [stations]);
  const editorialPlaylists = useMemo(() => buildEditorialPlaylists(stations), [stations]);
  const icyLiveCount = useMemo(
    () => stations.filter((s) => s.nowPlaying.source === 'icy-live').length,
    [stations],
  );
  const activeStation = useMemo(
    () => stations.find((s) => s.id === activeStationId) ?? null,
    [stations, activeStationId],
  );
  const isPlaying = playerStatus === 'playing';

  // Persist user library & volume
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LIKED_KEY, JSON.stringify(likedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [likedItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_PL_KEY, JSON.stringify(customPlaylists));
    } catch {
      // ignore
    }
  }, [customPlaylists]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FOLLOWED_ARTISTS_KEY, JSON.stringify(followedArtists));
    } catch {
      // ignore
    }
  }, [followedArtists]);

  const handleToggleFollowArtist = useCallback((artistName: string) => {
    const clean = canonicalizeArtistName(artistName).trim();
    if (!clean) return;
    setFollowedArtists((prev) => {
      const exists = prev.some((a) => a.toLowerCase() === clean.toLowerCase());
      if (exists) {
        return prev.filter((a) => a.toLowerCase() !== clean.toLowerCase());
      }
      return [clean, ...prev];
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, JSON.stringify(volume));
    } catch {
      // ignore
    }
  }, [volume]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(locationCode));
    } catch {
      // ignore
    }
    let cancelled = false;
    fetch(`/api/radiofy/charts?location=${encodeURIComponent(locationCode)}`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LocationChartsResponse | null) => {
        if (!cancelled && data && Array.isArray(data.artists)) {
          for (const a of data.artists) {
            if (a.artworkUrl) seedArtistArtwork(a.name, a.artworkUrl);
          }
          setLocationCharts(data);
        }
      })
      .catch(() => {
        // Curated location fallback renders seamlessly
      });

    fetch(`/api/radiofy/popular-radios?location=${encodeURIComponent(locationCode)}`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CatalogApiResponse | null) => {
        if (!cancelled && data && Array.isArray(data.stations) && data.stations.length > 0) {
          setStations(data.stations);
          setLastScannedAt(data.lastScannedAt || Date.now());
        }
      })
      .catch(() => {
        // Curated regional seed radios stay visible
      });

    return () => {
      cancelled = true;
    };
  }, [locationCode]);

  const showSwitchToast = useCallback((msg: string) => {
    setSwitchNotice(msg);
    if (switchNoticeTimerRef.current !== null) {
      window.clearTimeout(switchNoticeTimerRef.current);
    }
    switchNoticeTimerRef.current = window.setTimeout(() => {
      setSwitchNotice(null);
      switchNoticeTimerRef.current = null;
    }, 6500);
  }, []);

  // Merge catalog snapshots safely so a slower catalog response never overwrites a fresher
  // targeted /now-playing or /probe-stations update
  const mergeStationsSnapshot = useCallback((incoming: RadiofyStation[]) => {
    setStations((prev) => {
      if (prev.length === 0) return incoming;
      const prevById = new Map(prev.map((s) => [s.id, s]));
      return incoming.map((st) => {
        const existing = prevById.get(st.id);
        if (existing && existing.nowPlaying.updatedAt > st.nowPlaying.updatedAt) {
          return {
            ...st,
            nowPlaying: existing.nowPlaying,
            recentTracks: existing.recentTracks,
          };
        }
        return st;
      });
    });
  }, []);

  const mergeProbedStations = useCallback((updated: RadiofyStation[]) => {
    if (updated.length === 0) return;
    const byId = new Map(updated.map((s) => [s.id, s]));
    setStations((prev) =>
      prev.map((s) => {
        const fresh = byId.get(s.id);
        if (!fresh) return s;
        return fresh.nowPlaying.updatedAt >= s.nowPlaying.updatedAt ? fresh : s;
      }),
    );
  }, []);

  // Fetch live ICY-tracked catalog on mount and auto-poll every 2 seconds (in-flight guarded)
  const catalogInFlightRef = useRef(false);
  const fetchCatalog = useCallback(async () => {
    if (catalogInFlightRef.current) return;
    catalogInFlightRef.current = true;
    try {
      const resp = await fetch('/api/radiofy/catalog', { cache: 'no-store' });
      if (!resp.ok) return;
      const data = (await resp.json()) as CatalogApiResponse;
      if (Array.isArray(data.stations) && data.stations.length > 0) {
        mergeStationsSnapshot(data.stations);
        setLastScannedAt(data.lastScannedAt || Date.now());
      }
    } catch {
      // keep existing catalog smoothly
    } finally {
      catalogInFlightRef.current = false;
    }
  }, [mergeStationsSnapshot]);

  useEffect(() => {
    void fetchCatalog();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchCatalog();
      }
    }, 2_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void fetchCatalog();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchCatalog]);

  // Background Radio Browser artist-pool expansion whenever viewing an Artist Radio
  const expandedArtistsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (currentView.type !== 'artist') {
      setIsExpandingArtist(false);
      return;
    }
    const artist = currentView.artistName.trim();
    const key = artist.toLowerCase();
    if (!key || expandedArtistsRef.current.has(key)) {
      setIsExpandingArtist(false);
      return;
    }
    expandedArtistsRef.current.add(key);

    let cancelled = false;
    setIsExpandingArtist(true);
    (async () => {
      try {
        const resp = await fetch(
          `/api/radiofy/artist-pool?artist=${encodeURIComponent(artist)}`,
          { cache: 'no-store' },
        );
        if (!resp.ok || cancelled) return;
        const data = (await resp.json()) as CatalogApiResponse;
        if (Array.isArray(data.stations) && data.stations.length > 0) {
          setStations(data.stations);
          setLastScannedAt(data.lastScannedAt || Date.now());
        }
      } catch {
        // silent background discovery
      } finally {
        if (!cancelled) setIsExpandingArtist(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentView]);

  // Fetch verified artist-only top songs whenever viewing an Artist page
  useEffect(() => {
    if (currentView.type !== 'artist') {
      setViewedArtistTracks(null);
      setIsLoadingArtistTracks(false);
      return;
    }
    const artist = currentView.artistName.trim();
    const key = artist.toLowerCase();
    const cached = artistTracksCacheRef.current.get(key);
    if (cached) {
      setViewedArtistTracks(cached);
      setIsLoadingArtistTracks(false);
      return;
    }

    let cancelled = false;
    setViewedArtistTracks(null);
    setIsLoadingArtistTracks(true);
    fetch(`/api/radiofy/artist-tracks?artist=${encodeURIComponent(artist)}`, {
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ArtistTracksApiResponse | null) => {
        if (cancelled) return;
        if (data && Array.isArray(data.tracks)) {
          if (data.artistArtworkUrl) {
            seedArtistArtwork(artist, data.artistArtworkUrl);
          }
          if (data.tracks.length > 0) {
            artistTracksCacheRef.current.set(key, data);
          }
          setViewedArtistTracks(data);
        }
      })
      .catch(() => {
        // graceful empty fallback
      })
      .finally(() => {
        if (!cancelled) setIsLoadingArtistTracks(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentView]);

  const handleRefreshScan = useCallback(async () => {
    setIsScanning(true);
    try {
      const resp = await fetch('/api/radiofy/refresh', { method: 'POST' });
      if (resp.ok) {
        const data = (await resp.json()) as CatalogApiResponse;
        if (Array.isArray(data.stations) && data.stations.length > 0) {
          setStations(data.stations);
          setLastScannedAt(data.lastScannedAt || Date.now());
        }
      }
    } finally {
      setIsScanning(false);
    }
  }, []);

  const searchedQueriesRef = useRef<Set<string>>(new Set());
  const handleDiscoverGlobal = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    searchedQueriesRef.current.add(trimmed.toLowerCase());
    setIsDiscovering(true);
    try {
      const resp = await fetch(`/api/radiofy/search?q=${encodeURIComponent(trimmed)}`, {
        cache: 'no-store',
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as SearchApiResponse;
      if (Array.isArray(data.discoveredStations) && data.discoveredStations.length > 0) {
        setStations((prev) => {
          const byId = new Map(prev.map((s) => [s.id, s]));
          let changed = false;
          for (const st of data.discoveredStations) {
            const existing = byId.get(st.id);
            if (!existing) {
              byId.set(st.id, st);
              changed = true;
            } else if (
              (st.clickCount ?? 0) > (existing.clickCount ?? 0) ||
              (st.nowPlaying.source === 'icy-live' && existing.nowPlaying.source !== 'icy-live')
            ) {
              byId.set(st.id, st);
              changed = true;
            }
          }
          return changed ? Array.from(byId.values()) : prev;
        });
      }
    } finally {
      setIsDiscovering(false);
    }
  }, []);

  // Automatically discover matching worldwide radio stations as user types in Search
  useEffect(() => {
    if (currentView.type !== 'search') return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return;
    const key = trimmed.toLowerCase();
    if (searchedQueriesRef.current.has(key)) return;
    const timer = window.setTimeout(() => {
      void handleDiscoverGlobal(trimmed);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [currentView.type, handleDiscoverGlobal, searchQuery]);

  const handleRefreshSingleStation = useCallback(async (stationId: string) => {
    setIsScanning(true);
    try {
      const resp = await fetch(
        `/api/radiofy/now-playing/${encodeURIComponent(stationId)}`,
        { cache: 'no-store' },
      );
      if (!resp.ok) return;
      const data = (await resp.json()) as { station?: RadiofyStation };
      if (data.station) {
        const fresh = data.station;
        setStations((prev) => prev.map((s) => (s.id === fresh.id ? fresh : s)));
      }
    } finally {
      setIsScanning(false);
    }
  }, []);

  // Navigation helpers (atomic history updates)
  const navigateTo = useCallback((nextView: RouteView) => {
    setNavState((prev) => {
      const sliced = prev.stack.slice(0, prev.index + 1);
      const current = sliced[sliced.length - 1];
      if (JSON.stringify(current) === JSON.stringify(nextView)) {
        return prev;
      }
      const updated = [...sliced, nextView].slice(-30);
      return { stack: updated, index: updated.length - 1 };
    });
  }, []);

  const handleBack = useCallback(() => {
    setNavState((prev) => ({
      ...prev,
      index: Math.max(0, prev.index - 1),
    }));
  }, []);

  const handleForward = useCallback(() => {
    setNavState((prev) => ({
      ...prev,
      index: Math.min(prev.stack.length - 1, prev.index + 1),
    }));
  }, []);

  // Audio player lifecycle (never rapid-skips on stream errors)
  useEffect(() => {
    const player = new RadiofyAudioPlayer((status, msg) => {
      setPlayerStatus(status);
      setStatusMessage(msg);
    });
    player.setVolume(volume);
    playerRef.current = player;
    return () => {
      if (switchNoticeTimerRef.current !== null) {
        window.clearTimeout(switchNoticeTimerRef.current);
      }
      player.dispose();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    playerRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    playerRef.current?.setMuted(muted);
  }, [muted]);

  // Live elapsed timer when playing
  useEffect(() => {
    if (playerStatus !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [playerStatus]);

  const handlePlayArtistTrack = useCallback(
    (track: ArtistSongTrack, tracks: ArtistSongTrack[], artistName: string) => {
      setEndedSongNotice(null);
      setActiveArtistTrack(track);
      setArtistTracksQueue(tracks);
      setActivePlaylistArtist(artistName);
      setElapsedSeconds(0);
      const onEnded = () => {
        if (!smartSwitchRef.current) {
          playerRef.current?.stop('Song ended');
          void fetchCatalog();
          setEndedSongNotice({
            artistName,
            endedSongTitle: track.title,
            endedStationId: null,
            endedStationName: `${artistName} Songs`,
            timestamp: Date.now(),
          });
          showSwitchToast(
            `"${track.title}" ended · Playback stopped — check live ${artistName} radios in the list`,
          );
          return;
        }
        if (tracks.length <= 1) return;
        const idx = tracks.findIndex((t) => t.id === track.id);
        const nextTrack = tracks[(idx + 1) % tracks.length];
        if (nextTrack) {
          handlePlayArtistTrack(nextTrack, tracks, artistName);
        }
      };
      void playerRef.current?.playDirectTrack(track, onEnded);
    },
    [fetchCatalog, showSwitchToast],
  );

  const handlePlayStation = useCallback(
    (
      station: RadiofyStation,
      nextQueueIds?: string[],
      artistContext: string | null = null,
    ) => {
      const contextKey = artistContext
        ? `artist:${artistContext.trim().toLowerCase()}`
        : `queue:${(nextQueueIds && nextQueueIds.length > 0 ? nextQueueIds : [station.id]).slice(0, 6).join(',')}`;
      if (sessionContextKeyRef.current !== contextKey) {
        sessionContextKeyRef.current = contextKey;
        playedStationHistoryRef.current = [];
        playedTrackKeysRef.current = [];
      }

      setEndedSongNotice(null);
      setActiveArtistTrack(null);
      setActiveStationId(station.id);
      setElapsedSeconds(0);
      const liveKey = getLiveTrackKey(station);
      currentTrackKeyRef.current = liveKey;
      currentTrackTitleRef.current = station.nowPlaying.title;
      if (!playedStationHistoryRef.current.includes(station.id)) {
        playedStationHistoryRef.current = [...playedStationHistoryRef.current, station.id];
      }
      if (liveKey && !playedTrackKeysRef.current.includes(liveKey)) {
        playedTrackKeysRef.current = [...playedTrackKeysRef.current, liveKey];
      }
      setActivePlaylistArtist(artistContext);
      if (nextQueueIds && nextQueueIds.length > 0) {
        setQueueIds(Array.from(new Set(nextQueueIds)));
      }
      void playerRef.current?.playStation(station);

      // Immediately live-probe the clicked station (do not wait 2s) so if the displayed song
      // just finished right before clicking, MarconiX updates/switches right away
      void (async () => {
        try {
          const resp = await fetch(
            `/api/radiofy/now-playing/${encodeURIComponent(station.id)}`,
            { cache: 'no-store' },
          );
          if (!resp.ok) return;
          const data = (await resp.json()) as { station?: RadiofyStation };
          if (data.station) {
            mergeProbedStations([data.station]);
          }
        } catch {
          // active poller below continues monitoring
        }
      })();
    },
    [mergeProbedStations],
  );

  // Fast 1.5-second ICY watcher on the currently playing station to catch song finishes immediately
  const activeProbeInFlightRef = useRef(false);
  useEffect(() => {
    if (
      (playerStatus !== 'playing' && playerStatus !== 'connecting') ||
      !activeStationId ||
      activeArtistTrack
    ) {
      return;
    }
    const targetId = activeStationId;
    const pollActive = async () => {
      if (activeProbeInFlightRef.current) return;
      activeProbeInFlightRef.current = true;
      try {
        const resp = await fetch(
          `/api/radiofy/now-playing/${encodeURIComponent(targetId)}`,
          { cache: 'no-store' },
        );
        if (!resp.ok) return;
        const data = (await resp.json()) as { station?: RadiofyStation };
        if (!data.station) return;
        mergeProbedStations([data.station]);
      } catch {
        // ignore transient poll glitch
      } finally {
        activeProbeInFlightRef.current = false;
      }
    };

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollActive();
      }
    }, 1_500);
    return () => window.clearInterval(timer);
  }, [playerStatus, activeStationId, activeArtistTrack, mergeProbedStations]);

  // Song-End Watcher:
  // - In Artist Radio mode: watches both 'playing' and 'loading' so if a clicked song
  //   (like "Galliyan") had ALREADY finished right before click and switched to another
  //   artist, MarconiX catches it immediately instead of playing the wrong song!
  // - In general playlist mode: if Auto-Switch is ON, advance to the next radio on song end.
  useEffect(() => {
    if (
      (playerStatus !== 'playing' && playerStatus !== 'connecting') ||
      !activeStation ||
      activeArtistTrack
    ) {
      return;
    }

    if (activePlaylistArtist) {
      const decision = evaluateArtistSongEnd({
        prevTrackKey: currentTrackKeyRef.current,
        activeStation,
        artistName: activePlaylistArtist,
        stations,
        autoSwitch: smartSwitch,
        queueIds,
        playedStationIds: playedStationHistoryRef.current,
        playedTrackKeys: playedTrackKeysRef.current,
      });

      if (decision.action === 'none') {
        if (decision.nextKey && !currentTrackKeyRef.current) {
          currentTrackKeyRef.current = decision.nextKey;
          currentTrackTitleRef.current = activeStation.nowPlaying.title;
          if (!playedTrackKeysRef.current.includes(decision.nextKey)) {
            playedTrackKeysRef.current = [...playedTrackKeysRef.current, decision.nextKey];
          }
        }
        return;
      }

      if (!shouldActOnArtistSongTransition(decision, elapsedSecondsRef.current)) {
        currentTrackKeyRef.current = decision.nextKey;
        currentTrackTitleRef.current = activeStation.nowPlaying.title;
        return;
      }

      const endedTitle = currentTrackTitleRef.current || activeStation.nowPlaying.title;
      currentTrackKeyRef.current = decision.nextKey;
      currentTrackTitleRef.current = activeStation.nowPlaying.title;

      if (decision.action === 'switch') {
        showSwitchToast(
          `"${endedTitle}" ended · Switched to ${decision.targetStation.name} (${decision.reason})`,
        );
        const mergedQueue = queueIds.includes(decision.targetStation.id)
          ? queueIds
          : [...queueIds, decision.targetStation.id];
        handlePlayStation(decision.targetStation, mergedQueue, activePlaylistArtist);
        return;
      }

      // action === 'stop': either all live radios have been played with no new song, or Auto-Switch is OFF
      playerRef.current?.stop('Song ended');
      void fetchCatalog();
      setEndedSongNotice({
        artistName: activePlaylistArtist,
        endedSongTitle: endedTitle,
        endedStationId: activeStation.id,
        endedStationName: activeStation.name,
        timestamp: Date.now(),
      });
      const otherCount = decision.otherLiveStations.length;
      showSwitchToast(
        decision.allPlayed
          ? `All live ${activePlaylistArtist} radios played · Playback stopped until a new song airs`
          : otherCount > 0
            ? `"${endedTitle}" ended · Stopped. ${otherCount} other live radio${otherCount > 1 ? 's' : ''} playing ${activePlaylistArtist}`
            : `"${endedTitle}" ended · Stopped. No other radio playing ${activePlaylistArtist} right now`,
      );
      return;
    }

    // Non-artist editorial/genre playlist auto-switch (moves to next new/unplayed, stops when all played)
    if (!smartSwitch) return;
    const { changed, nextKey } = hasLiveSongChanged(
      currentTrackKeyRef.current,
      activeStation,
    );
    if (nextKey && !currentTrackKeyRef.current) {
      currentTrackKeyRef.current = nextKey;
      currentTrackTitleRef.current = activeStation.nowPlaying.title;
      if (!playedTrackKeysRef.current.includes(nextKey)) {
        playedTrackKeysRef.current = [...playedTrackKeysRef.current, nextKey];
      }
      return;
    }
    if (changed && elapsedSecondsRef.current >= 10) {
      currentTrackKeyRef.current = nextKey;
      currentTrackTitleRef.current = activeStation.nowPlaying.title;
      const nextPick = pickNextCrossRadioStation({
        currentStationId: activeStation.id,
        artistName: null,
        queueIds,
        stations,
        playedStationIds: playedStationHistoryRef.current,
        playedTrackKeys: playedTrackKeysRef.current,
        shuffle,
      });
      if (nextPick && nextPick.station.id !== activeStation.id) {
        showSwitchToast(
          `Song finished · Switched to ${nextPick.station.name} (${nextPick.reason})`,
        );
        handlePlayStation(nextPick.station, queueIds, null);
      } else {
        playerRef.current?.stop('Playlist finished');
        showSwitchToast('All radios in this playlist have been played · Playback stopped');
      }
    }
  }, [
    activeArtistTrack,
    activePlaylistArtist,
    activeStation,
    fetchCatalog,
    handlePlayStation,
    playerStatus,
    queueIds,
    showSwitchToast,
    shuffle,
    smartSwitch,
    stations,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (activeArtistTrack) {
      if (playerStatus === 'playing') {
        playerRef.current?.pause();
      } else if (playerStatus === 'paused') {
        void playerRef.current?.resume();
      } else {
        handlePlayArtistTrack(
          activeArtistTrack,
          artistTracksQueue.length > 0 ? artistTracksQueue : [activeArtistTrack],
          activePlaylistArtist || activeArtistTrack.artist,
        );
      }
      return;
    }
    if (!activeStation) {
      const first = stations[0];
      if (first) handlePlayStation(first, stations.map((s) => s.id), null);
      return;
    }
    if (playerStatus === 'playing') {
      playerRef.current?.pause();
    } else if (playerStatus === 'paused') {
      void playerRef.current?.resume();
    } else {
      void playerRef.current?.playStation(activeStation);
    }
  }, [
    activeArtistTrack,
    activePlaylistArtist,
    activeStation,
    artistTracksQueue,
    handlePlayArtistTrack,
    handlePlayStation,
    playerStatus,
    stations,
  ]);

  const handleNextStation = useCallback(() => {
    if (activeArtistTrack && artistTracksQueue.length > 0) {
      const idx = artistTracksQueue.findIndex((t) => t.id === activeArtistTrack.id);
      const nextTrack = artistTracksQueue[(idx + 1) % artistTracksQueue.length];
      if (nextTrack) {
        handlePlayArtistTrack(
          nextTrack,
          artistTracksQueue,
          activePlaylistArtist || nextTrack.artist,
        );
      }
      return;
    }
    if (!activeStationId) {
      const first = stations[0];
      if (first) handlePlayStation(first, stations.map((s) => s.id), activePlaylistArtist);
      return;
    }
    const nextPick = pickNextCrossRadioStation({
      currentStationId: activeStationId,
      artistName: activePlaylistArtist,
      queueIds,
      stations,
      playedStationIds: playedStationHistoryRef.current,
      playedTrackKeys: playedTrackKeysRef.current,
      shuffle,
    });
    if (nextPick) {
      const mergedQueue = queueIds.includes(nextPick.station.id)
        ? queueIds
        : [...queueIds, nextPick.station.id];
      handlePlayStation(nextPick.station, mergedQueue, activePlaylistArtist);
    } else {
      playerRef.current?.stop('All live radios played');
      showSwitchToast(
        activePlaylistArtist
          ? `No more unplayed live ${activePlaylistArtist} radios right now · Playback stopped`
          : 'No more unplayed radios in this list · Playback stopped',
      );
    }
  }, [
    activeArtistTrack,
    activePlaylistArtist,
    activeStationId,
    artistTracksQueue,
    handlePlayArtistTrack,
    handlePlayStation,
    queueIds,
    showSwitchToast,
    shuffle,
    stations,
  ]);

  const handlePrevStation = useCallback(() => {
    if (activeArtistTrack && artistTracksQueue.length > 0) {
      const idx = artistTracksQueue.findIndex((t) => t.id === activeArtistTrack.id);
      const prevTrack =
        artistTracksQueue[(idx - 1 + artistTracksQueue.length) % artistTracksQueue.length];
      if (prevTrack) {
        handlePlayArtistTrack(
          prevTrack,
          artistTracksQueue,
          activePlaylistArtist || prevTrack.artist,
        );
      }
      return;
    }
    const pool = queueIds.length > 0 ? queueIds : stations.map((s) => s.id);
    if (pool.length === 0) return;
    const idx = activeStationId ? pool.indexOf(activeStationId) : 0;
    const prevIdx = (idx - 1 + pool.length) % pool.length;
    const target = stations.find((s) => s.id === pool[prevIdx]);
    if (target) {
      handlePlayStation(target, pool, activePlaylistArtist);
    }
  }, [
    activeArtistTrack,
    activePlaylistArtist,
    activeStationId,
    artistTracksQueue,
    handlePlayArtistTrack,
    handlePlayStation,
    queueIds,
    stations,
  ]);

  const handleShufflePlay = useCallback(
    (ids: string[], artistContext?: string | null) => {
      if (ids.length === 0) return;
      const shuffled = [...ids].sort(() => Math.random() - 0.5);
      const first = stations.find((s) => s.id === shuffled[0]);
      setShuffle(true);
      if (first) handlePlayStation(first, shuffled, artistContext ?? null);
    },
    [handlePlayStation, stations],
  );

  // Spacebar toggles play/pause globally when not inside a text field
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  // Library handlers
  const handleToggleLikeStation = useCallback((station: RadiofyStation) => {
    setLikedItems((prev) => toggleLikedStationTrack(prev, station).next);
  }, []);

  const handleCreateCustomPlaylist = useCallback(
    (title: string, description: string, initialStationIds: string[] = []) => {
      const { next, created } = createUserPlaylist(
        customPlaylists,
        title,
        description,
        initialStationIds,
      );
      setCustomPlaylists(next);
      navigateTo({ type: 'custom', customId: created.id });
    },
    [customPlaylists, navigateTo],
  );

  const handleAddStationToCustom = useCallback((playlistId: string, stationId: string) => {
    setCustomPlaylists((prev) => addStationToUserPlaylist(prev, playlistId, stationId));
  }, []);

  const handleRemoveStationFromCustom = useCallback((playlistId: string, stationId: string) => {
    setCustomPlaylists((prev) => removeStationFromUserPlaylist(prev, playlistId, stationId));
  }, []);

  const handleDeleteCustomPlaylist = useCallback(
    (playlistId: string) => {
      setCustomPlaylists((prev) => deleteUserPlaylist(prev, playlistId));
      navigateTo({ type: 'home' });
    },
    [navigateTo],
  );

  const handleOpenPlaylist = useCallback(
    (pl: RadiofyPlaylist) => {
      if (pl.kind === 'artist-radio' && pl.artistName) {
        navigateTo({ type: 'artist', artistName: pl.artistName });
      } else {
        navigateTo({ type: 'playlist', playlistId: pl.id });
      }
    },
    [navigateTo],
  );

  const handleOpenArtistRadio = useCallback(
    (artistName: string) => {
      navigateTo({ type: 'artist', artistName });
    },
    [navigateTo],
  );

  const handlePlayArtistRadio = useCallback(
    (artistName: string) => {
      const pl = buildArtistRadioPlaylist(artistName, stations);
      const cleanName = pl.artistName || artistName;
      const liveFirst = pl.stationIds[0]
        ? stations.find((s) => s.id === pl.stationIds[0])
        : undefined;

      navigateTo({ type: 'artist', artistName: cleanName });

      // Only play an actual live radio broadcast spinning THIS artist (never 30s samples or unrelated artists)
      if (liveFirst) {
        if (activeStationId === liveFirst.id && !activeArtistTrack && isPlaying) {
          handleTogglePlay();
        } else {
          handlePlayStation(liveFirst, pl.stationIds, cleanName);
        }
        return;
      }

      showSwitchToast(
        `No live radio is playing ${cleanName} right now — scanning live airwaves every 2s`,
      );
    },
    [
      activeArtistTrack,
      activeStationId,
      handlePlayStation,
      handleTogglePlay,
      isPlaying,
      navigateTo,
      showSwitchToast,
      stations,
    ],
  );

  const handleOpenGenre = useCallback(
    (genreId: RadiofyGenreId) => {
      navigateTo({ type: 'genre', genreId });
    },
    [navigateTo],
  );

  const handleOpenStation = useCallback(
    (station: RadiofyStation) => {
      navigateTo({ type: 'station', stationId: station.id });
    },
    [navigateTo],
  );

  const activeStationDetail = useMemo<RadiofyStation | null>(() => {
    if (currentView.type !== 'station') return null;
    return stations.find((s) => s.id === currentView.stationId) ?? stations[0] ?? null;
  }, [currentView, stations]);

  // Resolve active PlaylistDetail object when on a detail route
  const activeDetailPlaylist = useMemo<RadiofyPlaylist | null>(() => {
    if (currentView.type === 'liked') {
      return {
        id: 'liked-songs',
        kind: 'liked',
        title: 'Liked Songs',
        subtitle: 'Your Collection',
        description: 'Live songs and radio stations you saved with a heart on MarconiX.',
        accentColor: '#450AF5',
        coverKey: 'liked',
        stationIds: likedItems.map((l) => l.stationId),
      };
    }
    if (currentView.type === 'artist') {
      return buildArtistRadioPlaylist(currentView.artistName, stations);
    }
    if (currentView.type === 'genre') {
      return buildGenrePlaylist(currentView.genreId, stations);
    }
    if (currentView.type === 'playlist') {
      return (
        editorialPlaylists.find((p) => p.id === currentView.playlistId) ??
        editorialPlaylists[0] ??
        null
      );
    }
    if (currentView.type === 'custom') {
      const found = customPlaylists.find((c) => c.id === currentView.customId);
      if (!found) return null;
      return {
        id: found.id,
        kind: 'custom',
        title: found.title,
        subtitle: 'Your Playlist',
        description: found.description,
        accentColor: '#2E2E2E',
        coverKey: 'custom',
        stationIds: found.stationIds,
        createdAt: found.createdAt,
      };
    }
    return null;
  }, [currentView, customPlaylists, editorialPlaylists, likedItems, stations]);

  // Fast live viewport probing: whenever viewing an Artist Radio, Playlist, Genre, Station,
  // or Live Airwaves page, immediately probe the visible stations (and top watched radios)
  // in parallel and refresh every 3 seconds so finished songs vanish before you click them!
  const viewportProbeIdsKey = useMemo(() => {
    let ids: string[] = [];
    if (currentView.type === 'artist' && activeDetailPlaylist) {
      ids = [
        ...activeDetailPlaylist.stationIds,
        ...(activeDetailPlaylist.scheduledStationIds ?? []).slice(0, 12),
      ];
    } else if (activeDetailPlaylist) {
      ids = activeDetailPlaylist.stationIds.slice(0, 16);
    } else if (currentView.type === 'station') {
      ids = [currentView.stationId];
    } else if (currentView.type === 'radar') {
      ids = stations
        .filter((s) => s.nowPlaying.source === 'icy-live')
        .slice(0, 20)
        .map((s) => s.id);
    }
    return Array.from(new Set(ids)).slice(0, 20).join(',');
  }, [activeDetailPlaylist, currentView, stations]);

  const viewportProbeInFlightRef = useRef(false);
  useEffect(() => {
    if (!viewportProbeIdsKey) return;
    const stationIds = viewportProbeIdsKey.split(',').filter(Boolean);
    if (stationIds.length === 0) return;

    let cancelled = false;
    const probeVisible = async () => {
      if (viewportProbeInFlightRef.current || document.visibilityState !== 'visible') return;
      viewportProbeInFlightRef.current = true;
      try {
        const resp = await fetch('/api/radiofy/probe-stations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stationIds }),
          cache: 'no-store',
        });
        if (!resp.ok || cancelled) return;
        const data = (await resp.json()) as { stations?: RadiofyStation[] };
        if (Array.isArray(data.stations) && data.stations.length > 0 && !cancelled) {
          mergeProbedStations(data.stations);
        }
      } catch {
        // silent background refresh
      } finally {
        viewportProbeInFlightRef.current = false;
      }
    };

    void probeVisible();
    const timer = window.setInterval(() => {
      void probeVisible();
    }, 3_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [viewportProbeIdsKey, mergeProbedStations]);

  const handleSelectCountryFromHome = useCallback(
    (countryName: string) => {
      setSearchQuery(countryName);
      navigateTo({ type: 'search' });
      void handleDiscoverGlobal(countryName);
    },
    [handleDiscoverGlobal, navigateTo],
  );

  const activeTopTab: 'home' | 'search' | 'radar' | 'detail' =
    currentView.type === 'home'
      ? 'home'
      : currentView.type === 'search'
        ? 'search'
        : currentView.type === 'radar'
          ? 'radar'
          : 'detail';

  const activeStationIsLiked = Boolean(
    activeStation &&
      likedItems.some(
        (l) =>
          l.stationId === activeStation.id &&
          l.songTitle.toLowerCase() === activeStation.nowPlaying.title.toLowerCase(),
      ),
  );

  return (
    <div className="w-full h-full bg-black text-white flex flex-col overflow-hidden">
      {/* Global MarconiX Top Bar */}
      <TopBar
        activeTab={activeTopTab}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (currentView.type !== 'search') {
            navigateTo({ type: 'search' });
          }
        }}
        onSearchFocus={() => {
          if (currentView.type !== 'search') {
            navigateTo({ type: 'search' });
          }
        }}
        onSearchSubmit={(q) => {
          if (q.trim().length >= 2) {
            void handleDiscoverGlobal(q);
          }
        }}
        onGoHome={() => navigateTo({ type: 'home' })}
        onGoRadar={() => navigateTo({ type: 'radar' })}
        canGoBack={navState.index > 0}
        canGoForward={navState.index < navState.stack.length - 1}
        onBack={handleBack}
        onForward={handleForward}
        isScanning={isScanning}
        icyLiveCount={icyLiveCount}
        locationCode={locationCode}
        onSelectLocation={setLocationCode}
        onRefreshScan={() => void handleRefreshScan()}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      {/* Main 3-Pane Radiofy Workspace */}
      <div className="flex-1 min-h-0 flex gap-2 px-2 pb-2 overflow-hidden">
        {/* Left Sidebar: Your Library */}
        <Sidebar
          activePlaylistId={activeDetailPlaylist?.id ?? null}
          activeStationRouteId={currentView.type === 'station' ? currentView.stationId : null}
          activeStationId={activeStationId}
          isPlaying={isPlaying}
          likedItems={likedItems}
          customPlaylists={customPlaylists}
          featuredPlaylists={editorialPlaylists}
          artists={artists}
          followedArtists={followedArtists}
          stations={stations}
          onOpenLiked={() => navigateTo({ type: 'liked' })}
          onOpenPlaylist={handleOpenPlaylist}
          onOpenCustomPlaylist={(cpl) => navigateTo({ type: 'custom', customId: cpl.id })}
          onOpenArtistRadio={handleOpenArtistRadio}
          onOpenStation={handleOpenStation}
          onPlayStation={handlePlayStation}
          onRequestCreatePlaylist={() => setCreateModalOpen(true)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Center Main Scrollable Surface */}
        <main
          ref={mainRef}
          className="flex-1 min-w-0 h-full bg-[#121212] rounded-lg overflow-y-auto rf-scroll"
        >
          {currentView.type === 'home' && (
            <HomeView
              stations={stations}
              artists={artists}
              playlists={editorialPlaylists}
              locationCode={locationCode}
              locationCharts={locationCharts}
              activeStationId={activeStationId}
              activePlaylistArtist={activePlaylistArtist}
              isPlaying={isPlaying}
              onSelectLocation={setLocationCode}
              onSelectCountry={handleSelectCountryFromHome}
              onPlayStation={handlePlayStation}
              onOpenStation={handleOpenStation}
              onTogglePlay={handleTogglePlay}
              onOpenPlaylist={handleOpenPlaylist}
              onOpenArtistRadio={handleOpenArtistRadio}
              onPlayArtistRadio={handlePlayArtistRadio}
              onOpenGenre={handleOpenGenre}
              onOpenLiked={() => navigateTo({ type: 'liked' })}
              onOpenRadar={() => navigateTo({ type: 'radar' })}
            />
          )}

          {currentView.type === 'search' && (
            <SearchView
              query={searchQuery}
              stations={stations}
              artists={artists}
              playlists={editorialPlaylists}
              locationCode={locationCode}
              chartArtists={locationCharts?.artists ?? []}
              activeStationId={activeStationId}
              isPlaying={isPlaying}
              isDiscovering={isDiscovering}
              onQueryChange={setSearchQuery}
              onDiscoverGlobal={(q) => void handleDiscoverGlobal(q)}
              onPlayStation={handlePlayStation}
              onOpenStation={handleOpenStation}
              onTogglePlay={handleTogglePlay}
              onOpenArtistRadio={handleOpenArtistRadio}
              onOpenPlaylist={handleOpenPlaylist}
              onOpenGenre={handleOpenGenre}
            />
          )}

          {currentView.type === 'radar' && (
            <LiveRadarView
              stations={stations}
              lastScannedAt={lastScannedAt}
              isScanning={isScanning}
              activeStationId={activeStationId}
              isPlaying={isPlaying}
              onRefreshScan={() => void handleRefreshScan()}
              onPlayStation={handlePlayStation}
              onTogglePlay={handleTogglePlay}
              onOpenArtistRadio={handleOpenArtistRadio}
              onOpenStation={handleOpenStation}
            />
          )}

          {currentView.type === 'station' && activeStationDetail && (
            <StationDetailView
              key={activeStationDetail.id}
              station={activeStationDetail}
              allStations={stations}
              likedItems={likedItems}
              customPlaylists={customPlaylists}
              activeStationId={activeStationId}
              activeArtistTrackId={activeArtistTrack?.id ?? null}
              isPlaying={isPlaying}
              isScanning={isScanning}
              onPlayStation={handlePlayStation}
              onTogglePlay={handleTogglePlay}
              onToggleLikeStation={handleToggleLikeStation}
              onAddStationToCustom={handleAddStationToCustom}
              onSaveAsCustomPlaylist={handleCreateCustomPlaylist}
              onOpenArtistRadio={handleOpenArtistRadio}
              onOpenStation={handleOpenStation}
              onOpenGenre={handleOpenGenre}
              onRefreshStation={(id) => void handleRefreshSingleStation(id)}
            />
          )}

          {activeDetailPlaylist && (
            <PlaylistDetailView
              key={activeDetailPlaylist.id}
              playlist={activeDetailPlaylist}
              stations={stations}
              artists={artists}
              editorialPlaylists={editorialPlaylists}
              followedArtists={followedArtists}
              locationCharts={locationCharts}
              artistTracks={viewedArtistTracks?.tracks ?? []}
              artistArtworkUrl={viewedArtistTracks?.artistArtworkUrl ?? null}
              isLoadingArtistTracks={isLoadingArtistTracks}
              activeArtistTrackId={activeArtistTrack?.id ?? null}
              endedSongNotice={endedSongNotice}
              onDismissEndedNotice={() => setEndedSongNotice(null)}
              likedItems={likedItems}
              customPlaylists={customPlaylists}
              activeStationId={activeStationId}
              isPlaying={isPlaying}
              isScanning={isScanning || isExpandingArtist}
              smartSwitch={smartSwitch}
              onToggleSmartSwitch={() => setSmartSwitch((v) => !v)}
              onPlayStation={handlePlayStation}
              onPlayArtistTrack={handlePlayArtistTrack}
              onTogglePlay={handleTogglePlay}
              onShufflePlay={handleShufflePlay}
              onToggleLikeStation={handleToggleLikeStation}
              onToggleFollowArtist={handleToggleFollowArtist}
              onOpenArtistRadio={handleOpenArtistRadio}
              onPlayArtistRadio={handlePlayArtistRadio}
              onOpenPlaylist={handleOpenPlaylist}
              onOpenStation={handleOpenStation}
              onSaveAsCustomPlaylist={handleCreateCustomPlaylist}
              onAddStationToCustom={handleAddStationToCustom}
              onRemoveStationFromCustom={handleRemoveStationFromCustom}
              onDeleteCustomPlaylist={handleDeleteCustomPlaylist}
              onRefreshScan={() => void handleRefreshScan()}
            />
          )}
        </main>

        {/* Right Panel: Now Playing & Other Radios Playing This Artist */}
        {showRightPanel && (
          <NowPlayingPanel
            station={activeStation}
            activeArtistTrack={activeArtistTrack}
            artistTracksQueue={artistTracksQueue}
            allStations={stations}
            queueIds={queueIds}
            activePlaylistArtist={activePlaylistArtist}
            smartSwitch={smartSwitch}
            isPlaying={isPlaying}
            onPlayStation={handlePlayStation}
            onPlayArtistTrack={handlePlayArtistTrack}
            onSwitchNow={handleNextStation}
            onOpenArtistRadio={handleOpenArtistRadio}
            onClose={() => setShowRightPanel(false)}
          />
        )}
      </div>

      {/* Subtle Cross-Radio Switch Toast */}
      {switchNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold shadow-2xl max-w-[90vw] truncate"
        >
          {switchNotice}
        </div>
      )}

      {/* Persistent Spotify Bottom Playback Bar */}
      <PlayerBar
        station={activeStation}
        activeArtistTrack={activeArtistTrack}
        status={playerStatus}
        statusMessage={statusMessage}
        elapsedSeconds={elapsedSeconds}
        volume={volume}
        muted={muted}
        shuffle={shuffle}
        autoHop={smartSwitch}
        isLiked={activeStationIsLiked}
        showRightPanel={showRightPanel}
        onTogglePlay={handleTogglePlay}
        onPrev={handlePrevStation}
        onNext={handleNextStation}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onToggleAutoHop={() => setSmartSwitch((a) => !a)}
        onToggleLike={() => {
          if (activeStation) handleToggleLikeStation(activeStation);
        }}
        onVolumeChange={(v) => {
          setVolume(v);
          if (muted && v > 0) setMuted(false);
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleRightPanel={() => setShowRightPanel((p) => !p)}
        onOpenArtistRadio={handleOpenArtistRadio}
      />

      {/* Compact Mobile Bottom Nav (< lg) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden h-14 bg-black border-t border-white/[0.08] grid grid-cols-4 items-center px-2 shrink-0"
      >
        <button
          type="button"
          onClick={() => navigateTo({ type: 'home' })}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            currentView.type === 'home' ? 'text-white' : 'text-[#A7A7A7]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo({ type: 'search' })}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            currentView.type === 'search' ? 'text-white' : 'text-[#A7A7A7]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo({ type: 'radar' })}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            currentView.type === 'radar' ? 'text-white' : 'text-[#A7A7A7]'
          }`}
        >
          <Radio className="w-5 h-5" />
          <span>Live</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#A7A7A7]"
        >
          <Library className="w-5 h-5" />
          <span>Library</span>
        </button>
      </nav>

      {/* Create Custom Playlist Modal */}
      <CreatePlaylistModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreate={(title, desc) => handleCreateCustomPlaylist(title, desc, [])}
      />
    </div>
  );
}
