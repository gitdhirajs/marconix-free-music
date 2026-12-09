import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Flame,
  Globe,
  Pause,
  Play,
  Radio,
  Search as SearchIcon,
  Sparkles,
  X,
} from 'lucide-react';
import { GENRE_MAP, RADIOFY_GENRES } from '../../radiofy/catalogSeed';
import {
  getCountriesByContinent,
  POPULAR_COUNTRY_CHIPS,
  WORLD_CONTINENTS,
  WORLD_COUNTRIES,
  WorldContinent,
} from '../../radiofy/countries';
import { LocationChartArtist } from '../../radiofy/locationCharts';
import {
  extractPrimaryArtistName,
  getPopularRadiosForRegion,
  searchRadiofyCatalog,
} from '../../radiofy/radiofyLogic';
import {
  RadiofyArtist,
  RadiofyGenreId,
  RadiofyPlaylist,
  RadiofyStation,
} from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

type SearchTab = 'all' | 'radios' | 'artists' | 'songs' | 'playlists';

interface SearchViewProps {
  query: string;
  stations: RadiofyStation[];
  artists: RadiofyArtist[];
  playlists: RadiofyPlaylist[];
  locationCode: string;
  chartArtists?: LocationChartArtist[];
  activeStationId: string | null;
  isPlaying: boolean;
  isDiscovering: boolean;
  onQueryChange: (q: string) => void;
  onDiscoverGlobal: (q: string) => void;
  onPlayStation: (
    station: RadiofyStation,
    queueIds?: string[],
    artistContext?: string | null,
  ) => void;
  onOpenStation: (station: RadiofyStation) => void;
  onTogglePlay: () => void;
  onOpenArtistRadio: (artistName: string) => void;
  onOpenPlaylist: (playlist: RadiofyPlaylist) => void;
  onOpenGenre: (genreId: RadiofyGenreId) => void;
}

const QUICK_SEARCH_PROMPTS = [
  'Vividh Bharati',
  'Capital FM',
  'BBC Radio',
  'KEXP',
  'The Weeknd',
  'Kishore Kumar',
  'Arijit Singh',
  'Jazz',
];

function formatPopularityPlays(clickCount?: number): string | null {
  if (!clickCount || clickCount <= 0) return null;
  if (clickCount >= 1_000_000) {
    return `${(clickCount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M plays`;
  }
  if (clickCount >= 1_000) {
    return `${(clickCount / 1_000).toFixed(1).replace(/\.0$/, '')}k plays`;
  }
  return `${clickCount} plays`;
}

export function SearchView({
  query,
  stations,
  artists,
  playlists,
  locationCode,
  chartArtists = [],
  activeStationId,
  isPlaying,
  isDiscovering,
  onQueryChange,
  onDiscoverGlobal,
  onPlayStation,
  onOpenStation,
  onTogglePlay,
  onOpenArtistRadio,
  onOpenPlaylist,
  onOpenGenre,
}: SearchViewProps) {
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [countryContinent, setCountryContinent] = useState<WorldContinent | 'All'>('All');
  const [countryFilter, setCountryFilter] = useState('');

  const trimmed = query.trim();

  useEffect(() => {
    setActiveTab('all');
  }, [trimmed]);

  const stationCountByCountryCode = useMemo(() => {
    const counts = new Map<string, number>();
    for (const st of stations) {
      const cc = (st.countryCode || '').toUpperCase();
      if (!cc) continue;
      counts.set(cc, (counts.get(cc) ?? 0) + 1);
    }
    return counts;
  }, [stations]);

  const filteredAllCountries = useMemo(() => {
    const base = getCountriesByContinent(countryContinent);
    const q = countryFilter.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q ||
        c.aliases.some((a) => a.includes(q)),
    );
  }, [countryContinent, countryFilter]);

  const results = searchRadiofyCatalog(trimmed, stations, artists, playlists, chartArtists);
  const popularRadios = getPopularRadiosForRegion(stations, locationCode, 8);

  const mobileSearchInput = (
    <div className="sm:hidden relative">
      <SearchIcon
        className="w-4 h-4 text-[#B3B3B3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && query.trim().length >= 2) {
            e.preventDefault();
            onDiscoverGlobal(query.trim());
          }
        }}
        placeholder="Search radios, countries, artists, or songs..."
        aria-label="Search radios, countries, artists, or songs"
        className="w-full h-11 pl-10 pr-9 rounded-full bg-[#1F1F1F] focus:bg-[#242424] text-sm text-white placeholder-[#A7A7A7] border border-white/10 focus:border-white/70 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          onClick={() => onQueryChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  if (!trimmed) {
    return (
      <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-14 space-y-8">
        {mobileSearchInput}
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
            Search Radios, Countries &amp; Artists
          </h1>
          <p className="text-xs text-[#A7A7A7] mt-1">
            Type any country (India, USA, UK, Brazil, Japan…), radio station, artist, city, or genre
          </p>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            {QUICK_SEARCH_PROMPTS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  onQueryChange(term);
                  onDiscoverGlobal(term);
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#323232] text-xs font-medium text-white transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        {/* Browse Radios by Country */}
        <section aria-label="Browse radios by country">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#1DB954]" aria-hidden="true" />
              <span>Browse Radios by Country</span>
            </h2>
            <span className="text-xs text-[#A7A7A7]">Ranked by popularity</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {POPULAR_COUNTRY_CHIPS.map((country) => (
              <button
                key={country.code}
                type="button"
                onClick={() => {
                  onQueryChange(country.name);
                  onDiscoverGlobal(country.name);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1B1B1B] hover:bg-[#2A2A2A] border border-white/[0.08] text-xs font-semibold text-white transition-colors"
              >
                <span className="font-mono-tabular text-[10px] font-bold text-[#1DB954]">
                  {country.code}
                </span>
                <span>{country.name}</span>
              </button>
            ))}
          </div>

          {/* Expandable "More" toggle listing ALL countries across every region of the world */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowAllCountries((prev) => !prev)}
              aria-expanded={showAllCountries}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#242424] hover:bg-[#303030] border border-white/[0.1] text-xs font-semibold text-white transition-colors"
            >
              <span>
                {showAllCountries
                  ? 'Show fewer countries'
                  : `More · All Countries (${WORLD_COUNTRIES.length})`}
              </span>
              {showAllCountries ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#1DB954]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#1DB954]" aria-hidden="true" />
              )}
            </button>
          </div>

          {showAllCountries && (
            <div className="mt-4 rounded-xl bg-[#161616] border border-white/[0.08] p-4 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter countries by region">
                  {(['All', ...WORLD_CONTINENTS] as const).map((region) => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => setCountryContinent(region)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        countryContinent === region
                          ? 'bg-[#1DB954] text-black'
                          : 'bg-[#242424] text-[#B3B3B3] hover:text-white hover:bg-[#2E2E2E]'
                      }`}
                    >
                      {region}
                    </button>
                  ))}
                </div>

                <div className="relative sm:w-56 shrink-0">
                  <SearchIcon
                    className="w-3.5 h-3.5 text-[#A7A7A7] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    placeholder={`Filter ${WORLD_COUNTRIES.length} countries...`}
                    aria-label="Filter countries list"
                    className="w-full h-8 pl-8 pr-7 rounded-full bg-[#242424] text-xs text-white placeholder-[#8E8E8E] border border-white/10 focus:border-white/50 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                  />
                  {countryFilter && (
                    <button
                      type="button"
                      onClick={() => setCountryFilter('')}
                      aria-label="Clear country filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A7A7A7] hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto rf-scroll pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
                {filteredAllCountries.map((country) => {
                  const liveCount = stationCountByCountryCode.get(country.code) ?? 0;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => {
                        onQueryChange(country.name);
                        onDiscoverGlobal(country.name);
                      }}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-white/[0.05] text-left transition-colors group"
                    >
                      <span className="min-w-0 flex items-center gap-1.5">
                        <span className="font-mono-tabular text-[10px] font-bold text-[#1DB954] shrink-0">
                          {country.code}
                        </span>
                        <span className="text-xs font-medium text-[#E5E5E5] group-hover:text-white truncate">
                          {country.name}
                        </span>
                      </span>
                      {liveCount > 0 && (
                        <span className="font-mono-tabular text-[10px] text-[#A7A7A7] shrink-0">
                          {liveCount}
                        </span>
                      )}
                    </button>
                  );
                })}
                {filteredAllCountries.length === 0 && (
                  <p className="col-span-full text-xs text-[#A7A7A7] py-4 text-center">
                    No matching countries found. You can still type any country directly in Search.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Most Listened Popular Radios right in Browse All */}
        {popularRadios.length > 0 && (
          <section aria-label="Most listened popular radios">
            <h2 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#1DB954]" aria-hidden="true" />
              <span>Popular Radios · Most Listened</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {popularRadios.map((st) => {
                const isCurrent = activeStationId === st.id;
                return (
                  <div
                    key={st.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        aria-label={`Open ${st.name}`}
                        className="block w-full rounded-md focus-visible:outline-2 focus-visible:outline-[#1DB954]"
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
                                popularRadios.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                        className={`absolute right-2 bottom-2 w-10 h-10 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                          isCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 fill-black" />
                        ) : (
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenStation(st)}
                      className={`font-display font-bold text-sm truncate text-left hover:underline ${
                        isCurrent ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      {st.name}
                    </button>
                    <span className="text-xs text-[#A7A7A7] truncate mt-0.5">
                      {st.city}, {st.country}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Browse by Genre */}
        <section aria-label="Browse all genres">
          <h2 className="font-display font-bold text-lg text-white mb-3">Browse by Genre</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {RADIOFY_GENRES.map((genre) => {
              const count = stations.filter((s) => s.genreId === genre.id).length;
              return (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => onOpenGenre(genre.id)}
                  style={{ backgroundColor: genre.cardColor }}
                  className="relative h-32 sm:h-36 rounded-lg p-4 overflow-hidden text-left hover:brightness-110 transition-all"
                >
                  <div className="relative z-10 pr-14">
                    <div className="font-display font-extrabold text-lg text-white leading-tight">
                      {genre.label}
                    </div>
                    <div className="text-xs text-white/80 font-mono-tabular mt-1">
                      {count} live stations
                    </div>
                  </div>
                  <div className="absolute -right-3 -bottom-3 w-24 h-24 rotate-[22deg] shadow-2xl rounded-md overflow-hidden pointer-events-none">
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
      </div>
    );
  }

  const matchedCountry = results.matchedCountry;
  const topArtist = results.artists[0];
  const topStation = results.topStationResult ?? results.stations[0] ?? null;
  const artistNameForRadio = results.topArtistSuggestion || trimmed;
  const showStationAsTopResult =
    (results.topResultKind === 'station' && Boolean(topStation)) || Boolean(matchedCountry);

  const displayedRadios =
    activeTab === 'radios' ? results.stations : results.stations.slice(0, 12);
  const displayedSongs =
    activeTab === 'songs' ? results.liveSongStations : results.liveSongStations.slice(0, 6);

  return (
    <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-14 space-y-7">
      {mobileSearchInput}
      {/* Live Global Radio Search Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-white flex items-center gap-2">
            {matchedCountry ? (
              <>
                <Globe className="w-5 h-5 text-[#1DB954] shrink-0" aria-hidden="true" />
                <span>Top Radios in {matchedCountry.name}</span>
              </>
            ) : (
              <span>Results for &ldquo;{trimmed}&rdquo;</span>
            )}
          </h1>
          <p className="text-xs text-[#A7A7A7] mt-0.5">
            {matchedCountry ? (
              <>
                {results.stations.length} live radio{results.stations.length === 1 ? '' : 's'} from{' '}
                {matchedCountry.name} · Ranked by popularity
              </>
            ) : (
              <>
                {results.stations.length} matching radio{results.stations.length === 1 ? '' : 's'}{' '}
                · {results.artists.length} artist{results.artists.length === 1 ? '' : 's'}
              </>
            )}
            {isDiscovering && (
              <span className="text-[#1DB954] ml-2">· Searching worldwide stations…</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!showStationAsTopResult && (
            <button
              type="button"
              onClick={() => onOpenArtistRadio(artistNameForRadio)}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black text-xs font-bold whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open &ldquo;{artistNameForRadio} Radio&rdquo;</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onDiscoverGlobal(trimmed)}
            disabled={isDiscovering}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#242424] hover:bg-[#323232] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60 transition-colors"
          >
            <SearchIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isDiscovering ? 'Searching worldwide…' : 'Search Worldwide Radios'}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs: All / Radios / Artists / Live Songs / Playlists */}
      <div className="flex items-center gap-2 overflow-x-auto rf-scroll pb-1" role="tablist" aria-label="Filter search results">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'radios', label: `Radios (${results.stations.length})` },
            { id: 'artists', label: `Artists (${results.artists.length})` },
            { id: 'songs', label: `Live Songs (${results.liveSongStations.length})` },
            { id: 'playlists', label: `Playlists (${results.playlists.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-black'
                : 'bg-[#232323] text-white hover:bg-[#2F2F2F]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Country Popularity-Ranked Full List (All tab when searching any country) */}
      {activeTab === 'all' && matchedCountry && (
        <section aria-label={`All live radios in ${matchedCountry.name} ranked by popularity`}>
          {results.stations.length === 0 ? (
            <div className="bg-[#181818] rounded-lg p-8 text-center">
              <Globe className="w-8 h-8 text-[#1DB954] mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm text-white font-semibold">
                {isDiscovering
                  ? `Finding most popular live radios in ${matchedCountry.name}…`
                  : `No live radios loaded for ${matchedCountry.name} yet`}
              </p>
              <p className="text-xs text-[#A7A7A7] mt-1">
                {isDiscovering
                  ? 'Ranking stations by global listener popularity.'
                  : 'Click “Search Worldwide Radios” above to fetch stations from this country.'}
              </p>
            </div>
          ) : (
            <div className="bg-[#161616] rounded-lg border border-white/[0.06] overflow-hidden">
              <div className="hidden sm:grid grid-cols-[44px_minmax(0,1.8fr)_minmax(0,1fr)_116px_48px] items-center gap-3 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#A7A7A7] border-b border-white/[0.07]">
                <span className="text-center">#</span>
                <span>Radio Station &amp; On Air</span>
                <span>City &amp; Genre</span>
                <span className="text-right">Listens / Stream</span>
                <span className="sr-only">Play</span>
              </div>

              <div className="divide-y divide-white/[0.04]">
                {results.stations.map((st, idx) => {
                  const isCurrent = activeStationId === st.id;
                  const genreMeta = GENRE_MAP[st.genreId];
                  const playsLabel = formatPopularityPlays(st.clickCount);
                  const isIcyLive = st.nowPlaying.source === 'icy-live';
                  const rank = idx + 1;

                  return (
                    <div
                      key={st.id}
                      className={`grid grid-cols-[32px_minmax(0,1fr)_auto] sm:grid-cols-[44px_minmax(0,1.8fr)_minmax(0,1fr)_116px_48px] items-center gap-3 px-3 sm:px-4 py-2.5 transition-colors ${
                        isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center justify-center">
                        {isCurrent && isPlaying ? (
                          <PlayingEqualizer />
                        ) : (
                          <span
                            className={`font-mono-tabular text-xs font-bold ${
                              rank <= 3 ? 'text-[#1DB954]' : 'text-[#A7A7A7]'
                            }`}
                          >
                            {rank}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenStation(st)}
                          aria-label={`Open ${st.name}`}
                          className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                        >
                          <ArtworkCover
                            coverKey={st.coverKey}
                            alt={st.name}
                            accentColor={st.accentColor}
                            imageUrl={st.nowPlaying.artworkUrl}
                            artistName={st.nowPlaying.artist || undefined}
                            sizeClass="w-11 h-11"
                            rounded="sm"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onOpenStation(st)}
                            className={`text-sm font-semibold truncate block max-w-full text-left hover:underline ${
                              isCurrent ? 'text-[#1DB954]' : 'text-white'
                            }`}
                          >
                            {st.name}
                          </button>
                          <div className="text-xs text-[#A7A7A7] truncate flex items-center gap-1.5">
                            <span className="truncate text-white/80">
                              {st.nowPlaying.title}
                              {st.nowPlaying.artist ? ` · ${st.nowPlaying.artist}` : ''}
                            </span>
                            {isIcyLive && (
                              <span className="text-[10px] font-semibold text-[#1DB954] shrink-0">
                                · Live ID
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="hidden sm:block text-xs text-[#B3B3B3] truncate">
                        {st.city}
                        {genreMeta?.shortLabel ? ` · ${genreMeta.shortLabel}` : ''}
                      </div>

                      <div className="hidden sm:block text-right font-mono-tabular text-xs">
                        {playsLabel ? (
                          <span className="text-white/90 font-medium">{playsLabel}</span>
                        ) : (
                          <span className="text-[#8C8C8C]">{st.bitrate} kbps</span>
                        )}
                      </div>

                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            isCurrent
                              ? onTogglePlay()
                              : onPlayStation(
                                  st,
                                  results.stations.map((s) => s.id),
                                  null,
                                )
                          }
                          aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            isCurrent && isPlaying
                              ? 'bg-[#1DB954] text-black'
                              : 'bg-white/10 hover:bg-[#1DB954] hover:text-black text-white'
                          }`}
                        >
                          {isCurrent && isPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Classic Spotify Top Result + Radio Stations Split (All tab for non-country queries) */}
      {activeTab === 'all' && !matchedCountry && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] gap-6">
          {/* Smart Top Result Card (Radio Station OR Artist!) */}
          <section aria-label="Top result">
            <h2 className="font-display font-bold text-lg text-white mb-3">Top result</h2>
            {showStationAsTopResult && topStation ? (
              <div className="group relative bg-[#181818] hover:bg-[#282828] rounded-lg p-5 transition-colors">
                <button
                  type="button"
                  onClick={() => onOpenStation(topStation)}
                  aria-label={`Open ${topStation.name}`}
                  className="block mb-4 rounded-md focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                >
                  <ArtworkCover
                    coverKey={topStation.coverKey}
                    alt={topStation.name}
                    accentColor={topStation.accentColor}
                    imageUrl={topStation.nowPlaying.artworkUrl}
                    artistName={topStation.nowPlaying.artist || undefined}
                    sizeClass="w-24 h-24"
                    rounded="md"
                    className="shadow-lg"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenStation(topStation)}
                  className="font-display font-extrabold text-2xl sm:text-3xl text-white hover:underline tracking-tight block text-left truncate max-w-full"
                >
                  {topStation.name}
                </button>
                <div className="text-xs text-[#B3B3B3] mt-1.5 flex flex-wrap items-center gap-1.5 pr-16">
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-semibold">
                    Radio Station
                  </span>
                  <span>
                    {topStation.city}, {topStation.country}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{topStation.bitrate} kbps</span>
                </div>
                <div className="text-xs text-[#1DB954] mt-2 truncate pr-16">
                  On air: {topStation.nowPlaying.title}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    activeStationId === topStation.id
                      ? onTogglePlay()
                      : onPlayStation(
                          topStation,
                          results.stations.map((s) => s.id),
                          null,
                        )
                  }
                  aria-label={
                    activeStationId === topStation.id && isPlaying
                      ? `Pause ${topStation.name}`
                      : `Play ${topStation.name}`
                  }
                  className="absolute right-5 bottom-5 w-12 h-12 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-transform"
                >
                  {activeStationId === topStation.id && isPlaying ? (
                    <Pause className="w-5 h-5 fill-black" />
                  ) : (
                    <Play className="w-5 h-5 fill-black ml-0.5" />
                  )}
                </button>
              </div>
            ) : (
              <div className="group relative bg-[#181818] hover:bg-[#282828] rounded-lg p-5 transition-colors">
                <button
                  type="button"
                  onClick={() => onOpenArtistRadio(artistNameForRadio)}
                  aria-label={`Open ${artistNameForRadio} Radio`}
                  className="block mb-4 rounded-full focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                >
                  <ArtworkCover
                    coverKey={topArtist?.coverKey ?? topStation?.coverKey ?? 'kishore-retro'}
                    alt={artistNameForRadio}
                    accentColor={topArtist?.accentColor ?? topStation?.accentColor}
                    artistName={topArtist?.name || artistNameForRadio}
                    sizeClass="w-24 h-24"
                    rounded="full"
                    className="shadow-lg"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArtistRadio(artistNameForRadio)}
                  className="font-display font-extrabold text-2xl sm:text-3xl text-white hover:underline tracking-tight block text-left truncate max-w-full"
                >
                  {topArtist?.name || artistNameForRadio}
                </button>
                <div className="text-xs text-[#B3B3B3] mt-1.5 flex flex-wrap items-center gap-1.5 pr-16">
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-semibold">
                    Artist
                  </span>
                  <span>
                    {topArtist && topArtist.liveStationCount > 0
                      ? `${topArtist.liveStationCount} live ${
                          topArtist.liveStationCount === 1 ? 'radio' : 'radios'
                        } on air`
                      : 'Open Artist Radio'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArtistRadio(artistNameForRadio)}
                  aria-label={`Open ${artistNameForRadio} Radio`}
                  className="absolute right-5 bottom-5 w-12 h-12 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-transform"
                >
                  <Play className="w-5 h-5 fill-black ml-0.5" />
                </button>
              </div>
            )}
          </section>

          {/* Matching Radio Stations (click station name to Open Radio Station, or Play directly) */}
          <section aria-label="Matching radio stations">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <h2 className="font-display font-bold text-lg text-white">Radio Stations</h2>
              {results.stations.length > 6 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('radios')}
                  className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline"
                >
                  Show all ({results.stations.length})
                </button>
              )}
            </div>

            {results.stations.length === 0 ? (
              <div className="bg-[#181818] rounded-lg p-6 text-center">
                <Radio className="w-8 h-8 text-[#6A6A6A] mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm text-white font-semibold">
                  {isDiscovering ? `Searching global radios for "${trimmed}"…` : 'No matching radios yet'}
                </p>
                <p className="text-xs text-[#A7A7A7] mt-1">
                  Try another radio name, city, genre, or click &ldquo;Search Worldwide Radios&rdquo; above.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {results.stations.slice(0, 6).map((st) => {
                  const isCurrent = activeStationId === st.id;
                  const genreMeta = GENRE_MAP[st.genreId];
                  return (
                    <div
                      key={st.id}
                      className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
                        isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.07]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        aria-label={`Open ${st.name}`}
                        className="relative shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-[#1DB954]"
                      >
                        <ArtworkCover
                          coverKey={st.coverKey}
                          alt={st.name}
                          accentColor={st.accentColor}
                          imageUrl={st.nowPlaying.artworkUrl}
                          artistName={st.nowPlaying.artist || undefined}
                          sizeClass="w-11 h-11"
                          rounded="sm"
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenStation(st)}
                          className={`text-sm font-semibold truncate block max-w-full text-left hover:underline ${
                            isCurrent ? 'text-[#1DB954]' : 'text-white'
                          }`}
                        >
                          {st.name}
                        </button>
                        <div className="text-xs text-[#A7A7A7] truncate">
                          <span className="text-white/80">{st.nowPlaying.title}</span>
                          {' · '}
                          <span>
                            {st.city} · {genreMeta?.shortLabel || st.country}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            isCurrent
                              ? onTogglePlay()
                              : onPlayStation(
                                  st,
                                  results.stations.map((s) => s.id),
                                  null,
                                )
                          }
                          aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            isCurrent && isPlaying
                              ? 'bg-[#1DB954] text-black'
                              : 'bg-white/10 hover:bg-[#1DB954] hover:text-black text-white'
                          }`}
                        >
                          {isCurrent && isPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Full Radios Grid Tab */}
      {activeTab === 'radios' && (
        <section aria-label="All matching radio stations">
          {displayedRadios.length === 0 ? (
            <div className="bg-[#181818] rounded-lg p-8 text-center">
              <Radio className="w-8 h-8 text-[#6A6A6A] mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm text-white font-semibold">No radios matched &ldquo;{trimmed}&rdquo;</p>
              <p className="text-xs text-[#A7A7A7] mt-1">
                Click &ldquo;Search Worldwide Radios&rdquo; to query the live global radio directory.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {displayedRadios.map((st, idx) => {
                const isCurrent = activeStationId === st.id;
                const genreMeta = GENRE_MAP[st.genreId];
                const playsLabel = formatPopularityPlays(st.clickCount);
                return (
                  <div
                    key={st.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenStation(st)}
                        aria-label={`Open ${st.name}`}
                        className="block w-full rounded-md"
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
                      {matchedCountry && (
                        <span className="absolute left-2 top-2 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono-tabular font-bold text-white pointer-events-none">
                          #{idx + 1}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          isCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                st,
                                results.stations.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={isCurrent && isPlaying ? `Pause ${st.name}` : `Play ${st.name}`}
                        className={`absolute right-2 bottom-2 w-10 h-10 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black flex items-center justify-center shadow-xl transition-all ${
                          isCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 fill-black" />
                        ) : (
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenStation(st)}
                      className={`font-display font-bold text-sm truncate text-left hover:underline ${
                        isCurrent ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      {st.name}
                    </button>
                    <span className="text-xs text-[#B3B3B3] truncate mt-0.5">
                      {st.nowPlaying.title}
                    </span>
                    <span className="text-[11px] text-[#8C8C8C] truncate mt-1">
                      {playsLabel
                        ? `${playsLabel} · ${st.city}`
                        : `${st.city}, ${st.country} · ${genreMeta?.shortLabel || 'Radio'}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Matching Artists Section (now rendered in both All and Artists tabs!) */}
      {(activeTab === 'all' || activeTab === 'artists') && results.artists.length > 0 && (
        <section aria-label="Matching artists">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="font-display font-bold text-lg text-white">Artists</h2>
            {activeTab === 'all' && results.artists.length > 8 && (
              <button
                type="button"
                onClick={() => setActiveTab('artists')}
                className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline"
              >
                Show all ({results.artists.length})
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {(activeTab === 'artists' ? results.artists : results.artists.slice(0, 8)).map(
              (artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => onOpenArtistRadio(artist.name)}
                  className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 text-left transition-colors flex flex-col"
                >
                  <ArtworkCover
                    coverKey={artist.coverKey}
                    alt={artist.name}
                    accentColor={artist.accentColor}
                    artistName={artist.name}
                    sizeClass="w-full aspect-square mb-3"
                    rounded="full"
                    className="shadow-lg"
                  />
                  <div className="font-display font-bold text-sm text-white truncate w-full group-hover:underline">
                    {artist.name}
                  </div>
                  <div className="text-xs text-[#A7A7A7] truncate w-full mt-0.5">
                    {artist.subtitle}
                  </div>
                </button>
              ),
            )}
          </div>
        </section>
      )}

      {/* Live Songs Tab */}
      {activeTab === 'songs' && (
        <section aria-label="Matching live songs on air">
          {displayedSongs.length === 0 ? (
            <div className="bg-[#181818] rounded-lg p-8 text-center">
              <Radio className="w-8 h-8 text-[#6A6A6A] mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm text-white font-semibold">
                No live songs matching &ldquo;{trimmed}&rdquo; on air right now
              </p>
              <p className="text-xs text-[#A7A7A7] mt-1">
                Try the Radios or Artists tab, or open {artistNameForRadio} Radio to watch live airwaves.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {displayedSongs.map((st) => {
                const isCurrent = activeStationId === st.id;
                const displayArtist = st.nowPlaying.artist || st.name;
                const primaryArtist = st.nowPlaying.artist
                  ? extractPrimaryArtistName(st.nowPlaying.artist)
                  : st.name;
                return (
                  <div
                    key={st.id}
                    className={`flex items-center gap-3 p-2.5 rounded-md transition-colors ${
                      isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.07]'
                    }`}
                  >
                    <ArtworkCover
                      coverKey={st.coverKey}
                      alt={st.nowPlaying.title}
                      accentColor={st.accentColor}
                      imageUrl={st.nowPlaying.artworkUrl}
                      artistName={st.nowPlaying.artist || undefined}
                      sizeClass="w-11 h-11"
                      rounded="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          isCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                st,
                                displayedSongs.map((s) => s.id),
                                null,
                              )
                        }
                        className={`text-sm font-semibold truncate block max-w-full text-left hover:underline ${
                          isCurrent ? 'text-[#1DB954]' : 'text-white'
                        }`}
                      >
                        {st.nowPlaying.title}
                      </button>
                      <div className="text-xs text-[#A7A7A7] truncate">
                        <button
                          type="button"
                          onClick={() => onOpenArtistRadio(primaryArtist)}
                          className="hover:text-white hover:underline"
                        >
                          {displayArtist}
                        </button>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => onOpenStation(st)}
                          className="hover:text-white hover:underline"
                        >
                          {st.name}
                        </button>
                      </div>
                    </div>
                    {isCurrent && isPlaying ? (
                      <PlayingEqualizer />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onPlayStation(
                            st,
                            displayedSongs.map((s) => s.id),
                            null,
                          )
                        }
                        aria-label={`Play ${st.nowPlaying.title}`}
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#1DB954] hover:text-black text-white flex items-center justify-center transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Matching Playlists */}
      {(activeTab === 'all' || activeTab === 'playlists') && results.playlists.length > 0 && (
        <section aria-label="Matching playlists">
          <h2 className="font-display font-bold text-lg text-white mb-3">Playlists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {results.playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onOpenPlaylist(pl)}
                className="bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 text-left transition-colors"
              >
                <ArtworkCover
                  coverKey={pl.coverKey}
                  alt={pl.title}
                  accentColor={pl.accentColor}
                  sizeClass="w-full aspect-square mb-3"
                  rounded="md"
                />
                <div className="font-display font-bold text-sm text-white truncate">
                  {pl.title}
                </div>
                <div className="text-xs text-[#A7A7A7] truncate mt-1">
                  {pl.stationIds.length} live {pl.stationIds.length === 1 ? 'radio' : 'radios'}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Matching Genres */}
      {activeTab === 'all' && results.genres.length > 0 && (
        <section aria-label="Matching genres">
          <h2 className="font-display font-bold text-lg text-white mb-3">Genres</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {results.genres.map((genre) => (
              <button
                key={genre.id}
                type="button"
                onClick={() => onOpenGenre(genre.id)}
                style={{ backgroundColor: genre.cardColor }}
                className="relative h-24 rounded-lg p-3.5 overflow-hidden text-left hover:brightness-110 transition-all"
              >
                <div className="font-display font-extrabold text-base text-white leading-tight pr-10">
                  {genre.label}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
