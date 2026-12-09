import { useState } from 'react';
import {
  Clock,
  Globe,
  Heart,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { GENRE_MAP } from '../../radiofy/catalogSeed';
import {
  extractPrimaryArtistName,
  getSimilarRadiosForStation,
  isValidArtistName,
} from '../../radiofy/radiofyLogic';
import { CustomPlaylist, LikedTrackItem, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

interface StationDetailViewProps {
  station: RadiofyStation;
  allStations: RadiofyStation[];
  likedItems: LikedTrackItem[];
  customPlaylists: CustomPlaylist[];
  activeStationId: string | null;
  activeArtistTrackId: string | null;
  isPlaying: boolean;
  isScanning: boolean;
  onPlayStation: (
    station: RadiofyStation,
    queueIds?: string[],
    artistContext?: string | null,
  ) => void;
  onTogglePlay: () => void;
  onToggleLikeStation: (station: RadiofyStation) => void;
  onAddStationToCustom: (playlistId: string, stationId: string) => void;
  onSaveAsCustomPlaylist: (title: string, description: string, stationIds: string[]) => void;
  onOpenArtistRadio: (artistName: string) => void;
  onOpenStation: (station: RadiofyStation) => void;
  onOpenGenre: (genreId: RadiofyStation['genreId']) => void;
  onRefreshStation: (stationId: string) => void;
}

function formatRecentTime(ts: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  return `${hrs}h ago`;
}

export function StationDetailView({
  station,
  allStations,
  likedItems,
  customPlaylists,
  activeStationId,
  activeArtistTrackId,
  isPlaying,
  isScanning,
  onPlayStation,
  onTogglePlay,
  onToggleLikeStation,
  onAddStationToCustom,
  onSaveAsCustomPlaylist,
  onOpenArtistRadio,
  onOpenStation,
  onOpenGenre,
  onRefreshStation,
}: StationDetailViewProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const genreMeta = GENRE_MAP[station.genreId];
  const isCurrent = activeStationId === station.id && !activeArtistTrackId;
  const isThisPlaying = isCurrent && isPlaying;
  const similarRadios = getSimilarRadiosForStation(station, allStations, 8);
  const queueIds = [station.id, ...similarRadios.map((s) => s.id)];

  const isLiked = likedItems.some(
    (l) =>
      l.stationId === station.id &&
      l.songTitle.toLowerCase() === station.nowPlaying.title.toLowerCase(),
  );

  const currentArtist =
    station.nowPlaying.artist && isValidArtistName(station.nowPlaying.artist)
      ? station.nowPlaying.artist
      : null;
  const primaryArtistLink = currentArtist
    ? extractPrimaryArtistName(currentArtist)
    : null;

  return (
    <div className="min-h-full pb-14">
      {/* Spotify-style Gradient Hero Header */}
      <div
        className="px-4 sm:px-7 pt-7 pb-6 flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-6"
        style={{
          background: `linear-gradient(180deg, ${station.accentColor} 0%, #121212 100%)`,
        }}
      >
        <ArtworkCover
          coverKey={station.coverKey}
          alt={station.name}
          accentColor={station.accentColor}
          imageUrl={station.nowPlaying.artworkUrl}
          artistName={currentArtist || undefined}
          sizeClass="w-36 h-36 sm:w-48 sm:h-48"
          rounded="md"
          className="shadow-2xl"
        />

        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-white/90 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#1DB954] shrink-0" aria-hidden="true" />
            <span>Live Radio Station</span>
            <span aria-hidden="true">·</span>
            <span>
              {station.city}, {station.country}
            </span>
          </div>

          <h1
            className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight mt-1.5 leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            {station.name}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 mt-3">
            <button
              type="button"
              onClick={() => onOpenGenre(station.genreId)}
              className="font-bold text-white hover:underline"
            >
              {genreMeta?.label || 'Live Radio'}
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {station.bitrate} kbps {station.codec}
            </span>
            {station.nowPlaying.source === 'icy-live' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1DB954] font-semibold">Live Song ID</span>
              </>
            )}
            {station.clickCount && station.clickCount > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {station.clickCount.toLocaleString()} recent listens
                </span>
              </>
            ) : null}
          </div>

          {station.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              {station.tags.slice(0, 5).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full bg-black/35 text-[11px] font-medium text-white/85"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-7 py-5 flex flex-wrap items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => (isCurrent ? onTogglePlay() : onPlayStation(station, queueIds, null))}
          aria-label={isThisPlaying ? `Pause ${station.name}` : `Play ${station.name}`}
          className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-xl transition-all shrink-0"
        >
          {isThisPlaying ? (
            <Pause className="w-6 h-6 fill-black" />
          ) : (
            <Play className="w-6 h-6 fill-black ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleLikeStation(station)}
          aria-label={isLiked ? `Remove ${station.nowPlaying.title} from Liked Songs` : `Like ${station.nowPlaying.title}`}
          className={`inline-flex items-center gap-2 h-10 px-4 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
            isLiked
              ? 'border-[#1DB954] bg-[#1DB954]/15 text-[#1DB954]'
              : 'border-white/20 text-white hover:border-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#1DB954]' : ''}`} aria-hidden="true" />
          <span>{isLiked ? 'Saved to Liked' : 'Like Now Playing'}</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-white/20 hover:border-white text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add to Playlist</span>
          </button>

          {menuOpen && (
            <div className="absolute left-0 top-12 z-30 w-56 rounded-md bg-[#282828] border border-white/10 shadow-2xl p-1.5">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[#A7A7A7]">
                Save {station.name} to
              </div>
              {customPlaylists.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    onSaveAsCustomPlaylist(`${station.name} Mix`, '', [station.id]);
                    setMenuOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded text-xs text-white hover:bg-white/10 text-left"
                >
                  + New &ldquo;{station.name} Mix&rdquo;
                </button>
              ) : (
                customPlaylists.map((cpl) => (
                  <button
                    key={cpl.id}
                    type="button"
                    onClick={() => {
                      onAddStationToCustom(cpl.id, station.id);
                      setMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded text-xs text-white hover:bg-white/10 text-left truncate"
                  >
                    {cpl.title}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {primaryArtistLink && (
          <button
            type="button"
            onClick={() => onOpenArtistRadio(primaryArtistLink)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" aria-hidden="true" />
            <span>Open {primaryArtistLink} Radio</span>
          </button>
        )}
      </div>

      <div className="px-4 sm:px-7 space-y-8">
        {/* On Air Right Now Card */}
        <section aria-label="On air right now">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1DB954] animate-pulse shrink-0" />
              <span>On Air Right Now</span>
            </h2>
            <button
              type="button"
              onClick={() => onRefreshStation(station.id)}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B3B3B3] hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh Live Song</span>
            </button>
          </div>

          <div className="rounded-lg bg-[#181818] border border-white/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <ArtworkCover
                coverKey={station.coverKey}
                alt={station.nowPlaying.title}
                accentColor={station.accentColor}
                imageUrl={station.nowPlaying.artworkUrl}
                artistName={currentArtist || undefined}
                sizeClass="w-16 h-16"
                rounded="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  {isThisPlaying && <PlayingEqualizer />}
                  <div
                    className={`font-display font-bold text-base sm:text-lg truncate ${
                      isCurrent ? 'text-[#1DB954]' : 'text-white'
                    }`}
                  >
                    {station.nowPlaying.title}
                  </div>
                </div>

                {currentArtist && primaryArtistLink ? (
                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(primaryArtistLink)}
                    className="text-sm text-[#B3B3B3] hover:text-white hover:underline truncate block max-w-full text-left mt-0.5"
                  >
                    {currentArtist}
                  </button>
                ) : (
                  <div className="text-sm text-[#A7A7A7] truncate mt-0.5">
                    {station.name} · {genreMeta?.shortLabel || 'Live Broadcast'}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-[#8C8C8C] mt-1">
                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {station.city}, {station.country}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{station.bitrate} kbps</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => (isCurrent ? onTogglePlay() : onPlayStation(station, queueIds, null))}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              {isThisPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-black" />
                  <span>Pause Stream</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-black ml-0.5" />
                  <span>Tune In Live</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Recently Played History */}
        {station.recentTracks.length > 0 && (
          <section aria-label="Recently played on this radio">
            <h2 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#A7A7A7]" aria-hidden="true" />
              <span>Recently Played on {station.name}</span>
            </h2>
            <div className="divide-y divide-white/[0.05] rounded-lg bg-[#181818] border border-white/[0.06] px-4">
              {station.recentTracks.slice(0, 8).map((item, idx) => {
                const validArtist = item.artist && isValidArtistName(item.artist) ? item.artist : null;
                return (
                  <div
                    key={`${item.title}-${item.heardAt}-${idx}`}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                      {validArtist ? (
                        <button
                          type="button"
                          onClick={() => onOpenArtistRadio(validArtist)}
                          className="text-xs text-[#A7A7A7] hover:text-white hover:underline truncate block max-w-full text-left mt-0.5"
                        >
                          {validArtist}
                        </button>
                      ) : (
                        <div className="text-xs text-[#8C8C8C] truncate mt-0.5">
                          {station.name}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-mono-tabular text-[#8C8C8C] shrink-0">
                      {formatRecentTime(item.heardAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Featured Artists on this Radio */}
        {station.featuredArtists.length > 0 && (
          <section aria-label="Featured artists on this radio">
            <h2 className="font-display font-bold text-lg text-white mb-3">
              Artists Featured on {station.name}
            </h2>
            <div className="flex flex-wrap gap-2">
              {station.featuredArtists.map((artistName) => (
                <button
                  key={artistName}
                  type="button"
                  onClick={() => onOpenArtistRadio(artistName)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#242424] hover:bg-[#1DB954] hover:text-black text-white text-xs font-semibold transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{artistName}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Similar Popular Radios */}
        {similarRadios.length > 0 && (
          <section aria-label="More popular radios like this">
            <h2 className="font-display font-bold text-lg text-white mb-3">
              More Popular Radios Like {station.name}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {similarRadios.map((sim) => {
                const isSimCurrent = activeStationId === sim.id && !activeArtistTrackId;
                return (
                  <div
                    key={sim.id}
                    className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                  >
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => onOpenStation(sim)}
                        aria-label={`Open ${sim.name}`}
                        className="block w-full focus-visible:outline-2 focus-visible:outline-[#1DB954] rounded-md"
                      >
                        <ArtworkCover
                          coverKey={sim.coverKey}
                          alt={sim.name}
                          accentColor={sim.accentColor}
                          imageUrl={sim.nowPlaying.artworkUrl}
                          artistName={sim.nowPlaying.artist || undefined}
                          sizeClass="w-full aspect-square"
                          rounded="md"
                          className="shadow-md"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isSimCurrent
                            ? onTogglePlay()
                            : onPlayStation(
                                sim,
                                similarRadios.map((s) => s.id),
                                null,
                              )
                        }
                        aria-label={isSimCurrent && isPlaying ? `Pause ${sim.name}` : `Play ${sim.name}`}
                        className={`absolute right-2 bottom-2 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all ${
                          isSimCurrent && isPlaying
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                        }`}
                      >
                        {isSimCurrent && isPlaying ? (
                          <Pause className="w-5 h-5 fill-black" />
                        ) : (
                          <Play className="w-5 h-5 fill-black ml-0.5" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenStation(sim)}
                      className={`font-display font-bold text-sm truncate text-left hover:underline ${
                        isSimCurrent ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      {sim.name}
                    </button>
                    <span className="text-xs text-[#A7A7A7] truncate mt-1">
                      {sim.city}, {sim.country}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
