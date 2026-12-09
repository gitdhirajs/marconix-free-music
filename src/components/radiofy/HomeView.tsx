import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Globe, Pause, Play, Radio, Search, Sparkles } from 'lucide-react';
import { GENRE_MAP, RADIOFY_GENRES } from '../../radiofy/catalogSeed';
import {
  WORLD_CONTINENTS,
  WORLD_COUNTRIES,
  WorldContinent,
} from '../../radiofy/countries';
import {
  getLocationProfile,
  getSimilarArtistsForArtist,
  LocationChartArtist,
  LocationChartsResponse,
  SUPPORTED_LOCATIONS,
} from '../../radiofy/locationCharts';
import {
  extractPrimaryArtistName,
  getPopularRadiosForRegion,
} from '../../radiofy/radiofyLogic';
import { RadiofyArtist, RadiofyGenreId, RadiofyPlaylist, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

type HomeSectionFilter = 'all' | 'radios' | 'artists' | 'genres' | 'live';
type ArtistRegionFilter =
  | 'all'
  | 'indian'
  | 'pop'
  | 'hiphop'
  | 'rock'
  | 'asian'
  | 'world'
  | 'jazz-classical';

const ARTIST_REGION_GENRES: Record<ArtistRegionFilter, RadiofyGenreId[] | null> = {
  all: null,
  indian: ['bollywood-retro', 'hindi-hits', 'punjabi-sufi'],
  pop: ['pop-hits', 'pop-80s', 'electronic-dance'],
  hiphop: ['hiphop-rnb'],
  rock: ['classic-rock', 'indie-alt'],
  asian: ['kpop-jpop'],
  world: ['latin-reggaeton', 'afrobeats-world'],
  'jazz-classical': ['jazz-lounge', 'classical', 'lofi-chill'],
};

interface HomeViewProps {
  stations: RadiofyStation[];
  artists: RadiofyArtist[];
  playlists: RadiofyPlaylist[];
  locationCode: string;
  locationCharts: LocationChartsResponse | null;
  activeStationId: string | null;
  activePlaylistArtist: string | null;
  isPlaying: boolean;
  onSelectLocation: (code: string) => void;
  onSelectCountry: (countryName: string) => void;
  onPlayStation: (
    station: RadiofyStation,
    queueIds?: string[],
    artistContext?: string | null,
  ) => void;
  onOpenStation: (station: RadiofyStation) => void;
  onTogglePlay: () => void;
  onOpenPlaylist: (playlist: RadiofyPlaylist) => void;
  onOpenArtistRadio: (artistName: string) => void;
  onPlayArtistRadio: (artistName: string) => void;
  onOpenGenre: (genreId: RadiofyGenreId) => void;
  onOpenLiked: () => void;
  onOpenRadar: () => void;
}

export function HomeView({
  stations,
  artists,
  playlists,
  locationCode,
  locationCharts,
  activeStationId,
  activePlaylistArtist,
  isPlaying,
  onSelectLocation,
  onSelectCountry,
  onPlayStation,
  onOpenStation,
  onTogglePlay,
  onOpenPlaylist,
  onOpenArtistRadio,
  onPlayArtistRadio,
  onOpenGenre,
  onOpenLiked,
  onOpenRadar,
}: HomeViewProps) {
  const [sectionFilter, setSectionFilter] = useState<HomeSectionFilter>('all');
  const [artistRegion, setArtistRegion] = useState<ArtistRegionFilter>('all');
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [continentTab, setContinentTab] = useState<'All' | WorldContinent>('All');
  const [countryFilter, setCountryFilter] = useState('');

  const stationCountsByCountry = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      const cc = (s.countryCode || '').toUpperCase();
      if (cc.length === 2) counts.set(cc, (counts.get(cc) ?? 0) + 1);
    }
    return counts;
  }, [stations]);

  const filteredCountries = useMemo(() => {
    const q = countryFilter.trim().toLowerCase();
    return WORLD_COUNTRIES.filter((c) => {
      if (continentTab !== 'All' && c.continent !== continentTab) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q ||
        c.aliases.some((a) => a.includes(q))
      );
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [continentTab, countryFilter]);

  const locationProfile = getLocationProfile(locationCode);
  const chartArtists: LocationChartArtist[] =
    locationCharts?.artists && locationCharts.artists.length > 0
      ? locationCharts.artists
      : locationProfile.curatedTopArtists.map((a, idx) => ({
          name: a.name,
          genreId: a.genreId,
          coverKey: a.coverKey,
          accentColor: a.accentColor,
          source: 'curated-top' as const,
          rank: idx + 1,
          tag: a.tag,
        }));

  const popularRadios = getPopularRadiosForRegion(
    stations,
    locationProfile.code,
    sectionFilter === 'radios' ? 24 : 8,
  );

  const seedArtistForSimilar =
    isPlaying && activePlaylistArtist
      ? activePlaylistArtist
      : chartArtists[0]?.name || 'The Weeknd';
  const seedGenreForSimilar =
    chartArtists.find((a) => a.name.toLowerCase() === seedArtistForSimilar.toLowerCase())?.genreId ||
    artists.find((a) => a.name.toLowerCase() === seedArtistForSimilar.toLowerCase())?.genreId ||
    locationProfile.defaultGenreId;

  const similarSuggestions = getSimilarArtistsForArtist({
    artistName: seedArtistForSimilar,
    genreId: seedGenreForSimilar,
    catalogArtists: artists,
    locationArtists: chartArtists,
    limit: 8,
  });

  const quickPicks = playlists.slice(0, 6);
  const liveTrackStations = [...stations]
    .sort((a, b) => {
      const aLive = a.nowPlaying.source === 'icy-live' ? 1 : 0;
      const bLive = b.nowPlaying.source === 'icy-live' ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive;
      return b.listenersScore - a.listenersScore;
    })
    .slice(0, sectionFilter === 'live' ? 24 : 8);

  const filteredArtists = artists.filter((a) => {
    const allowed = ARTIST_REGION_GENRES[artistRegion];
    return !allowed || allowed.includes(a.genreId);
  });
  const displayedArtists =
    sectionFilter === 'artists' ? filteredArtists.slice(0, 48) : filteredArtists.slice(0, 12);

  const playPlaylistFirst = (pl: RadiofyPlaylist) => {
    const firstId = pl.stationIds[0];
    const st = stations.find((s) => s.id === firstId);
    if (!st) return;
    if (activeStationId === st.id) {
      onTogglePlay();
    } else {
      onPlayStation(
        st,
        [...pl.stationIds, ...(pl.scheduledStationIds ?? [])],
        pl.kind === 'artist-radio' ? pl.artistName ?? null : null,
      );
    }
  };

  return (
    <div className="min-h-full pb-12">
      {/* Classic Spotify-style green top gradient header */}
      <div
        className="px-4 sm:px-6 pt-5 pb-6"
        style={{
          background:
            'linear-gradient(180deg, rgba(29,185,84,0.20) 0%, rgba(18,18,18,0.4) 65%, rgba(18,18,18,0) 100%)',
        }}
      >
        {/* Filter Chips Bar (Interactive Tabs) */}
        <div className="flex items-center gap-2 mb-5 overflow-x-auto rf-scroll-none pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'radios', label: 'Popular Radios' },
              { id: 'artists', label: 'Artists' },
              { id: 'genres', label: 'Genres' },
              { id: 'live', label: 'Live Songs' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSectionFilter(chip.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                sectionFilter === chip.id
                  ? 'bg-white text-black'
                  : 'bg-white/10 text-white hover:bg-white/18'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Spotify-style Time-of-Day Greeting + 2x3 Quick-Pick Horizontal Cards */}
        {sectionFilter === 'all' && (
          <section aria-label="Quick picks">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight mb-3.5">
              {(() => {
                const hr = new Date().getHours();
                if (hr < 12) return 'Good morning';
                if (hr < 18) return 'Good afternoon';
                return 'Good evening';
              })()}
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-2.5 sm:gap-3">
              {quickPicks.map((pl) => {
                const isPlaylistActive = pl.stationIds[0] === activeStationId;
                return (
                  <div
                    key={pl.id}
                    className="group relative flex items-center bg-white/[0.07] hover:bg-white/[0.15] rounded-md overflow-hidden transition-colors h-14 sm:h-16"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenPlaylist(pl)}
                      className="flex items-center gap-3 flex-1 min-w-0 h-full pr-4 group-hover:pr-14 text-left focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                    >
                      <ArtworkCover
                        coverKey={pl.coverKey}
                        alt={pl.title}
                        accentColor={pl.accentColor}
                        artistName={pl.artistName}
                        sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                        rounded="sm"
                        className="rounded-none"
                      />
                      <span className="font-display font-bold text-sm text-white line-clamp-2 leading-snug">
                        {pl.title}
                      </span>
                    </button>

                  <button
                    type="button"
                    onClick={() => playPlaylistFirst(pl)}
                    aria-label={
                      isPlaylistActive && isPlaying ? `Pause ${pl.title}` : `Play ${pl.title}`
                    }
                    className={`absolute right-2.5 w-10 h-10 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-lg transition-all ${
                      isPlaylistActive && isPlaying
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                    }`}
                  >
                    {isPlaylistActive && isPlaying ? (
                      <Pause className="w-4 h-4 fill-black" />
                    ) : (
                      <Play className="w-4 h-4 fill-black ml-0.5" />
                    )}
                  </button>
                </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <div className="px-4 sm:px-6 space-y-9">
        {/* Global / Regional Switcher Strip + More (All Countries) */}
        {(sectionFilter === 'all' || sectionFilter === 'radios' || sectionFilter === 'artists') && (
          <div className="space-y-3">
            <div
              className="flex items-center gap-1.5 overflow-x-auto rf-scroll-none pb-1"
              role="group"
              aria-label="Filter home by region"
            >
              {SUPPORTED_LOCATIONS.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => {
                    onSelectLocation(loc.code);
                    setShowAllCountries(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    locationProfile.code === loc.code && !showAllCountries
                      ? 'bg-[#1DB954] text-black'
                      : 'bg-[#232323] text-[#D4D4D4] hover:bg-[#2F2F2F] hover:text-white'
                  }`}
                >
                  {loc.shortLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowAllCountries((v) => !v)}
                aria-expanded={showAllCountries}
                aria-label="More countries"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  showAllCountries
                    ? 'bg-[#1DB954] text-black'
                    : 'bg-[#232323] text-[#D4D4D4] hover:bg-[#2F2F2F] hover:text-white border border-white/10'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>More</span>
                {showAllCountries ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {showAllCountries && (
              <section
                aria-label="All Countries Radio Directory"
                className="bg-[#181818] border border-white/10 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <h3 className="font-display font-bold text-sm text-white">
                      All Countries · Find Radios Worldwide ({WORLD_COUNTRIES.length})
                    </h3>
                    <p className="text-[11px] text-[#A7A7A7]">
                      Pick any country to browse and play its live radio stations ranked by popularity
                    </p>
                  </div>
                  <div className="relative w-full sm:w-60">
                    <Search
                      className="w-3.5 h-3.5 text-[#8C8C8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={countryFilter}
                      onChange={(e) => setCountryFilter(e.target.value)}
                      placeholder="Filter countries..."
                      aria-label="Filter countries"
                      className="w-full bg-[#242424] text-white placeholder-[#8C8C8C] text-xs rounded-full pl-8 pr-3 py-1.5 border border-white/10 focus:outline-none focus:border-[#1DB954]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto rf-scroll-none pb-0.5">
                  {(['All', ...WORLD_CONTINENTS] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setContinentTab(tab)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        continentTab === tab
                          ? 'bg-white text-black'
                          : 'bg-[#242424] text-[#C8C8C8] hover:bg-[#303030] hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-72 overflow-y-auto rf-scroll pr-1">
                  {filteredCountries.map((country) => {
                    const count = stationCountsByCountry.get(country.code) ?? 0;
                    return (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => {
                          setShowAllCountries(false);
                          onSelectCountry(country.name);
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#222222] hover:bg-[#2E2E2E] border border-white/[0.06] hover:border-[#1DB954]/50 text-left transition-colors group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tabular text-[10px] font-bold text-[#1DB954] shrink-0">
                            {country.code}
                          </span>
                          <span className="text-xs font-medium text-white truncate group-hover:text-[#1DB954] transition-colors">
                            {country.name}
                          </span>
                        </div>
                        {count > 0 && (
                          <span className="font-mono-tabular text-[10px] text-[#9A9A9A] shrink-0">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {filteredCountries.length === 0 && (
                    <div className="col-span-full py-6 text-center text-xs text-[#9A9A9A]">
                      No countries matched &ldquo;{countryFilter}&rdquo;.
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Section 0A: Most Listened Popular Radios (Global / Regional) */}
        {(sectionFilter === 'all' || sectionFilter === 'radios') && popularRadios.length > 0 && (
          <section aria-labelledby="heading-popular-radios">
            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
              <div>
                <h2
                  id="heading-popular-radios"
                  className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight flex items-center gap-2"
                >
                  <Flame className="w-5 h-5 text-[#1DB954] shrink-0" aria-hidden="true" />
                  <span>
                    {locationProfile.code === 'GLOBAL'
                      ? 'Popular Radios · Most Listened'
                      : `Popular Radios in ${locationProfile.label}`}
                  </span>
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  Most-listened live stations in {locationProfile.shortLabel} · open any radio to view its live stream &amp; history, or press play
                </p>
              </div>
              {sectionFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setSectionFilter('radios')}
                  className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline whitespace-nowrap shrink-0"
                >
                  Show all
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {popularRadios.map((st, idx) => {
                const isCurrent = activeStationId === st.id;
                const genreMeta = GENRE_MAP[st.genreId];
                return (
                  <div
                    key={st.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        aria-label={`Open ${st.name} radio station`}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-md"
                      >
                        <ArtworkCover
                          coverKey={st.coverKey}
                          alt={st.name}
                          accentColor={st.accentColor}
                          imageUrl={st.nowPlaying.artworkUrl}
                          artistName={st.nowPlaying.artist || undefined}
                          sizeClass="w-full aspect-square"
                          rounded="md"
                          className="shadow-md"
                        />
                      </button>

                      <span className="absolute left-2 top-2 px-2 py-0.5 rounded bg-black/75 backdrop-blur-xs text-[10px] font-bold font-mono-tabular text-white">
                        #{idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          isCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                st,
                                popularRadios.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                        className={`absolute right-2 bottom-2 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                          isCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-5 h-5 fill-black" />
                        ) : (
                          <Play className="w-5 h-5 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCurrent && isPlaying && <PlayingEqualizer />}
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        className={`font-display font-bold text-sm truncate text-left hover:underline ${
                          isCurrent ? 'text-[#1DB954]' : 'text-white'
                        }`}
                      >
                        {st.name}
                      </button>
                    </div>

                    <span className="text-xs text-[#B3B3B3] truncate mt-1">
                      {st.nowPlaying.title}
                    </span>

                    <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-[#8C8C8C]">
                      <span className="truncate">
                        {st.city} · {genreMeta?.shortLabel || st.country}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-[#1DB954]/90">
                        {st.clickCount && st.clickCount > 0
                          ? `${st.clickCount >= 1000 ? `${(st.clickCount / 1000).toFixed(1)}k` : st.clickCount} plays`
                          : st.nowPlaying.source === 'icy-live'
                            ? 'Live ID'
                            : `${st.bitrate}k`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 0B: Top Chart Artists For Chosen Location (Global default -> The Weeknd etc.) */}
        {(sectionFilter === 'all' || sectionFilter === 'artists') && (
          <section aria-labelledby="heading-location-charts">
            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
              <div>
                <h2
                  id="heading-location-charts"
                  className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight flex items-center gap-2"
                >
                  <Globe className="w-5 h-5 text-[#1DB954] shrink-0" aria-hidden="true" />
                  <span>
                    {locationProfile.code === 'GLOBAL'
                      ? 'Top Global Artists'
                      : `Top Artists in ${locationProfile.label}`}
                  </span>
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  {locationCharts?.liveChartActive
                    ? `Live ${locationProfile.shortLabel} top charts & icons · pick any region above to personalize`
                    : `Popular ${locationProfile.shortLabel} stars & top chart artists · click any artist for instant live radio`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 gap-3 sm:gap-4">
              {chartArtists.slice(0, sectionFilter === 'artists' ? 16 : 8).map((item) => (
                <div
                  key={`${locationProfile.code}-${item.name}`}
                  className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                >
                  <div className="relative mb-3">
                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(item.name)}
                      aria-label={`Open ${item.name} Radio`}
                      className="block w-full focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-full"
                    >
                      <ArtworkCover
                        coverKey={item.coverKey}
                        alt={item.name}
                        accentColor={item.accentColor}
                        imageUrl={item.artworkUrl}
                        artistName={item.name}
                        sizeClass="w-full aspect-square"
                        rounded="full"
                        className="shadow-lg"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onPlayArtistRadio(item.name)}
                      aria-label={`Play ${item.name} Radio`}
                      className="absolute right-1.5 bottom-1.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100"
                    >
                      <Play className="w-5 h-5 fill-black ml-0.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(item.name)}
                    className="font-display font-bold text-sm text-white truncate text-left hover:underline"
                  >
                    {item.name}
                  </button>
                  <span className="text-xs text-[#A7A7A7] truncate mt-1">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 0.5: Similar Genre Artist Suggestions */}
        {sectionFilter === 'all' && similarSuggestions.length > 0 && (
          <section aria-labelledby="heading-similar-artists">
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <div>
                <h2
                  id="heading-similar-artists"
                  className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight"
                >
                  Similar to {seedArtistForSimilar}
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  {locationProfile.code === 'GLOBAL'
                    ? 'Same-genre artists recommended from global live radios'
                    : `Same-genre artists recommended from ${locationProfile.shortLabel} & global live radios`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 gap-3 sm:gap-4">
              {similarSuggestions.map((sim) => (
                <div
                  key={sim.name}
                  className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                >
                  <div className="relative mb-3">
                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(sim.name)}
                      aria-label={`Open ${sim.name} Radio`}
                      className="block w-full focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-full"
                    >
                      <ArtworkCover
                        coverKey={sim.coverKey}
                        alt={sim.name}
                        accentColor={sim.accentColor}
                        imageUrl={sim.artworkUrl}
                        artistName={sim.name}
                        sizeClass="w-full aspect-square"
                        rounded="full"
                        className="shadow-lg"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayArtistRadio(sim.name)}
                      aria-label={`Play ${sim.name} Radio`}
                      className="absolute right-1.5 bottom-1.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100"
                    >
                      <Play className="w-5 h-5 fill-black ml-0.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(sim.name)}
                    className="font-display font-bold text-sm text-white truncate text-left hover:underline"
                  >
                    {sim.name}
                  </button>
                  <span className="text-xs text-[#A7A7A7] truncate mt-1">{sim.reason}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 1: Live On Air Right Now */}
        {(sectionFilter === 'all' || sectionFilter === 'live') && (
          <section aria-labelledby="heading-live-now">
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <div>
                <h2
                  id="heading-live-now"
                  className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight"
                >
                  Spinning Live Across Radios
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  Click any song to tune in, or click its artist to generate a live playlist of every radio playing them
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenRadar}
                className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline whitespace-nowrap shrink-0"
              >
                Show all
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {liveTrackStations.map((st) => {
                const isCurrent = activeStationId === st.id;
                const displayArtist = st.nowPlaying.artist || st.name;
                const primaryArtist = st.nowPlaying.artist
                  ? extractPrimaryArtistName(st.nowPlaying.artist)
                  : st.name;
                return (
                  <div
                    key={st.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() =>
                          isCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                st,
                                liveTrackStations.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={`Play ${st.nowPlaying.title} on ${st.name}`}
                        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-md"
                      >
                        <ArtworkCover
                          coverKey={st.coverKey}
                          alt={st.name}
                          accentColor={st.accentColor}
                          imageUrl={st.nowPlaying.artworkUrl}
                          artistName={st.nowPlaying.artist || undefined}
                          sizeClass="w-full aspect-square"
                          rounded="md"
                          className="shadow-md"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                st,
                                liveTrackStations.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                        className={`absolute right-2 bottom-2 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                          isCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-5 h-5 fill-black" />
                        ) : (
                          <Play className="w-5 h-5 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCurrent && isPlaying && <PlayingEqualizer />}
                      <span
                        className={`font-display font-bold text-sm truncate ${
                          isCurrent ? 'text-[#1DB954]' : 'text-white'
                        }`}
                      >
                        {st.nowPlaying.title}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(primaryArtist)}
                      className="text-xs text-[#B3B3B3] hover:text-white hover:underline truncate text-left mt-1"
                    >
                      {displayArtist}
                    </button>

                    <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px] text-[#8C8C8C]">
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        className="truncate flex items-center gap-1 hover:text-white hover:underline text-left min-w-0"
                      >
                        <Radio className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{st.name}</span>
                      </button>
                      <span className="font-mono-tabular shrink-0">
                        {st.nowPlaying.source === 'icy-live' ? 'Live ID' : `${st.bitrate}k`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 2: Popular Artists On Radio (Circular Spotify Cards) */}
        {(sectionFilter === 'all' || sectionFilter === 'artists') && (
          <section aria-labelledby="heading-artists">
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <div>
                <h2
                  id="heading-artists"
                  className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight"
                >
                  Artists Playing On Air
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  Open any artist to get an instant playlist of all radio stations playing their songs
                </p>
              </div>
              {sectionFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => setSectionFilter('artists')}
                  className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline whitespace-nowrap shrink-0"
                >
                  Show all
                </button>
              )}
            </div>

            {/* Worldwide Artist Region & Style Filter Strip */}
            <div className="flex items-center gap-1.5 mb-4 overflow-x-auto rf-scroll pb-1">
              {(
                [
                  { id: 'all', label: 'All World' },
                  { id: 'indian', label: 'Indian & Bollywood' },
                  { id: 'pop', label: 'Global Pop & Dance' },
                  { id: 'hiphop', label: 'Hip-Hop & R&B' },
                  { id: 'rock', label: 'Rock & Indie' },
                  { id: 'asian', label: 'K-Pop & J-Pop' },
                  { id: 'world', label: 'Latin & World' },
                  { id: 'jazz-classical', label: 'Jazz & Classical' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setArtistRegion(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    artistRegion === tab.id
                      ? 'bg-white text-black'
                      : 'bg-[#232323] text-[#D4D4D4] hover:bg-[#2F2F2F] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 gap-3 sm:gap-4">
              {displayedArtists.map((artist) => {
                const isArtistContextPlaying =
                  Boolean(activePlaylistArtist) &&
                  activePlaylistArtist?.toLowerCase() === artist.name.toLowerCase() &&
                  isPlaying;
                return (
                  <div
                    key={artist.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenArtistRadio(artist.name)}
                        aria-label={`Open ${artist.name} Radio playlist`}
                        className="block w-full focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-full"
                      >
                        <ArtworkCover
                          coverKey={artist.coverKey}
                          alt={artist.name}
                          accentColor={artist.accentColor}
                          artistName={artist.name}
                          sizeClass="w-full aspect-square"
                          rounded="full"
                          className="shadow-lg"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isArtistContextPlaying
                            ? onTogglePlay()
                            : onPlayArtistRadio(artist.name)
                        }
                        aria-label={`Play ${artist.name} Radio`}
                        className={`absolute right-1.5 bottom-1.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                          isArtistContextPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isArtistContextPlaying ? (
                          <Pause className="w-5 h-5 fill-black" />
                        ) : (
                          <Play className="w-5 h-5 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(artist.name)}
                      className="font-display font-bold text-sm text-white hover:underline truncate text-left"
                    >
                      {artist.name}
                    </button>
                    <div className="text-xs text-[#A7A7A7] truncate mt-1 flex items-center gap-1.5">
                      {artist.liveIcyMatchCount > 0 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#1DB954] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{artist.subtitle}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 3A: Made For You — Spotify Daily Mixes */}
        {sectionFilter === 'all' && (() => {
          const dailyMixes = playlists.filter((pl) => pl.id.startsWith('pl-daily-mix-'));
          if (dailyMixes.length === 0) return null;
          return (
            <section aria-labelledby="heading-made-for-you">
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <div>
                  <h2
                    id="heading-made-for-you"
                    className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight"
                  >
                    Made For You
                  </h2>
                  <p className="text-xs text-[#A7A7A7] mt-0.5">
                    Personalized live radio mixes blending your favorite genres and artists
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLiked}
                  className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline whitespace-nowrap shrink-0"
                >
                  Liked Songs
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {dailyMixes.map((pl, idx) => {
                  const isPlActive = pl.stationIds[0] === activeStationId;
                  return (
                    <div
                      key={pl.id}
                      className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                    >
                      <div className="relative mb-3">
                        <button
                          type="button"
                          onClick={() => onOpenPlaylist(pl)}
                          aria-label={`Open ${pl.title}`}
                          className="block w-full relative overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                        >
                          <ArtworkCover
                            coverKey={pl.coverKey}
                            alt={pl.title}
                            accentColor={pl.accentColor}
                            artistName={pl.artistName}
                            sizeClass="w-full aspect-square"
                            rounded="md"
                            className="shadow-md"
                          />
                          <div
                            className="absolute inset-x-0 bottom-0 h-1.5"
                            style={{ backgroundColor: pl.accentColor }}
                            aria-hidden="true"
                          />
                          <span
                            className="absolute left-2.5 bottom-3 px-2 py-0.5 rounded bg-black/80 text-[10px] font-extrabold uppercase tracking-wider text-white border-l-2"
                            style={{ borderLeftColor: pl.accentColor }}
                          >
                            Mix 0{idx + 1}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => playPlaylistFirst(pl)}
                          aria-label={`Play ${pl.title}`}
                          className={`absolute right-2 bottom-3 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                            isPlActive && isPlaying
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                          }`}
                        >
                          {isPlActive && isPlaying ? (
                            <Pause className="w-5 h-5 fill-black" />
                          ) : (
                            <Play className="w-5 h-5 fill-black ml-0.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPlaylist(pl)}
                        className="font-display font-bold text-sm text-white hover:underline truncate text-left"
                      >
                        {pl.title}
                      </button>
                      <p className="text-xs text-[#A7A7A7] line-clamp-2 mt-1 leading-relaxed">
                        {pl.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Section 3B: Popular Spotify-Style Radio Playlists */}
        {sectionFilter === 'all' && (() => {
          const curatedPlaylists = playlists.filter((pl) => !pl.id.startsWith('pl-daily-mix-'));
          return (
            <section aria-labelledby="heading-playlists">
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <div>
                  <h2
                    id="heading-playlists"
                    className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight"
                  >
                    Popular Playlists
                  </h2>
                  <p className="text-xs text-[#A7A7A7] mt-0.5">
                    Curated live radio collections from Today&apos;s Top Hits to Bollywood &amp; Rock Classics
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {curatedPlaylists.map((pl) => {
                  const isPlActive = pl.stationIds[0] === activeStationId;
                  return (
                    <div
                      key={pl.id}
                      className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                    >
                      <div className="relative mb-3">
                        <button
                          type="button"
                          onClick={() => onOpenPlaylist(pl)}
                          aria-label={`Open ${pl.title}`}
                          className="block w-full focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-md"
                        >
                          <ArtworkCover
                            coverKey={pl.coverKey}
                            alt={pl.title}
                            accentColor={pl.accentColor}
                            artistName={pl.artistName}
                            sizeClass="w-full aspect-square"
                            rounded="md"
                            className="shadow-md"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => playPlaylistFirst(pl)}
                          aria-label={`Play ${pl.title}`}
                          className={`absolute right-2 bottom-2 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                            isPlActive && isPlaying
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                          }`}
                        >
                          {isPlActive && isPlaying ? (
                            <Pause className="w-5 h-5 fill-black" />
                          ) : (
                            <Play className="w-5 h-5 fill-black ml-0.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPlaylist(pl)}
                        className="font-display font-bold text-sm text-white hover:underline truncate text-left flex items-center gap-1.5"
                      >
                        {pl.kind === 'artist-radio' && (
                          <Sparkles className="w-3.5 h-3.5 text-[#1DB954] shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{pl.title}</span>
                      </button>
                      <p className="text-xs text-[#A7A7A7] line-clamp-2 mt-1 leading-relaxed">
                        {pl.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Section 4: Browse by Genre (Spotify Vibrant Color Tiles) */}
        {(sectionFilter === 'all' || sectionFilter === 'genres') && (
          <section aria-labelledby="heading-genres">
            <h2
              id="heading-genres"
              className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight mb-4"
            >
              Browse by Genre
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {RADIOFY_GENRES.map((genre) => {
                const count = stations.filter((s) => s.genreId === genre.id).length;
                return (
                  <button
                    key={genre.id}
                    type="button"
                    onClick={() => onOpenGenre(genre.id)}
                    style={{ backgroundColor: genre.cardColor }}
                    className="relative h-28 sm:h-32 rounded-lg p-4 overflow-hidden text-left hover:brightness-110 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <div className="relative z-10 pr-14">
                      <div className="font-display font-extrabold text-base sm:text-lg text-white leading-tight">
                        {genre.label}
                      </div>
                      <div className="text-xs text-white/80 font-mono-tabular mt-1">
                        {count} live {count === 1 ? 'radio' : 'radios'}
                      </div>
                    </div>
                    <div className="absolute -right-3 -bottom-3 w-20 h-20 rotate-[22deg] shadow-2xl rounded-md overflow-hidden pointer-events-none">
                      <ArtworkCover
                        coverKey={genre.coverKey}
                        alt=""
                        accentColor={genre.gradientFrom}
                        sizeClass="w-full h-full"
                        rounded="sm"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
