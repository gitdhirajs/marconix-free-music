import { useState } from 'react';
import {
  BookmarkPlus,
  Heart,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { GENRE_MAP } from '../../radiofy/catalogSeed';
import {
  getSimilarArtistsForArtist,
  LocationChartsResponse,
} from '../../radiofy/locationCharts';
import {
  extractPrimaryArtistName,
  normalizeTextKey,
} from '../../radiofy/radiofyLogic';
import {
  ArtistSongTrack,
  CustomPlaylist,
  LikedTrackItem,
  RadiofyArtist,
  RadiofyPlaylist,
  RadiofyStation,
  SongEndedNotice,
} from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

interface PlaylistDetailViewProps {
  playlist: RadiofyPlaylist;
  stations: RadiofyStation[];
  artists?: RadiofyArtist[];
  editorialPlaylists?: RadiofyPlaylist[];
  followedArtists?: string[];
  locationCharts?: LocationChartsResponse | null;
  artistTracks?: ArtistSongTrack[];
  artistArtworkUrl?: string | null;
  isLoadingArtistTracks?: boolean;
  activeArtistTrackId?: string | null;
  endedSongNotice?: SongEndedNotice | null;
  onDismissEndedNotice?: () => void;
  likedItems: LikedTrackItem[];
  customPlaylists: CustomPlaylist[];
  activeStationId: string | null;
  isPlaying: boolean;
  isScanning: boolean;
  smartSwitch: boolean;
  onToggleSmartSwitch: () => void;
  onPlayStation: (
    station: RadiofyStation,
    queueIds: string[],
    artistContext?: string | null,
  ) => void;
  onPlayArtistTrack?: (
    track: ArtistSongTrack,
    tracks: ArtistSongTrack[],
    artistName: string,
  ) => void;
  onTogglePlay: () => void;
  onShufflePlay: (queueIds: string[], artistContext?: string | null) => void;
  onToggleLikeStation: (station: RadiofyStation) => void;
  onToggleFollowArtist?: (artistName: string) => void;
  onOpenArtistRadio: (artistName: string) => void;
  onPlayArtistRadio?: (artistName: string) => void;
  onOpenPlaylist?: (playlist: RadiofyPlaylist) => void;
  onOpenStation?: (station: RadiofyStation) => void;
  onSaveAsCustomPlaylist: (title: string, description: string, stationIds: string[]) => void;
  onAddStationToCustom: (playlistId: string, stationId: string) => void;
  onRemoveStationFromCustom?: (playlistId: string, stationId: string) => void;
  onDeleteCustomPlaylist?: (playlistId: string) => void;
  onRefreshScan: () => void;
}

export function PlaylistDetailView({
  playlist,
  stations,
  artists = [],
  editorialPlaylists = [],
  followedArtists = [],
  locationCharts = null,
  artistArtworkUrl = null,
  activeArtistTrackId = null,
  endedSongNotice = null,
  onDismissEndedNotice,
  likedItems,
  customPlaylists,
  activeStationId,
  isPlaying,
  isScanning,
  smartSwitch,
  onToggleSmartSwitch,
  onPlayStation,
  onTogglePlay,
  onShufflePlay,
  onToggleLikeStation,
  onToggleFollowArtist,
  onOpenArtistRadio,
  onPlayArtistRadio,
  onOpenPlaylist,
  onOpenStation,
  onSaveAsCustomPlaylist,
  onAddStationToCustom,
  onRemoveStationFromCustom,
  onDeleteCustomPlaylist,
  onRefreshScan,
}: PlaylistDetailViewProps) {
  const [menuStationId, setMenuStationId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const isLikedView = playlist.kind === 'liked';
  const isCustomView = playlist.kind === 'custom';
  const isArtistView = playlist.kind === 'artist-radio';
  const isGenreView = playlist.kind === 'genre';
  const artistContext = isArtistView ? playlist.artistName ?? null : null;
  const isFollowingArtist = Boolean(
    isArtistView &&
      playlist.artistName &&
      followedArtists.some(
        (a) => a.toLowerCase() === playlist.artistName!.toLowerCase(),
      ),
  );

  const genreArtists =
    isGenreView && playlist.genreId
      ? artists.filter((a) => a.genreId === playlist.genreId).slice(0, 8)
      : [];

  const relatedPlaylists = editorialPlaylists
    .filter((pl) => pl.id !== playlist.id)
    .filter((pl) =>
      playlist.genreId ? pl.genreId === playlist.genreId || pl.id.startsWith('pl-daily-mix-') : true,
    )
    .slice(0, 4);

  const stationById = new Map(stations.map((s) => [s.id, s]));
  const rows: RadiofyStation[] = isLikedView
    ? likedItems
        .map((item) => stationById.get(item.stationId))
        .filter((s): s is RadiofyStation => Boolean(s))
    : playlist.stationIds
        .map((id) => stationById.get(id))
        .filter((s): s is RadiofyStation => Boolean(s));

  const scheduledRows: RadiofyStation[] = (playlist.scheduledStationIds ?? [])
    .map((id) => stationById.get(id))
    .filter((s): s is RadiofyStation => Boolean(s));

  // For Artist pages, keep live queue strictly artist-pure (never unrelated artists)
  const queueIds = isArtistView
    ? rows.map((r) => r.id)
    : Array.from(new Set([...rows.map((r) => r.id), ...scheduledRows.map((r) => r.id)]));

  const isThisPlaylistPlaying =
    isPlaying &&
    Boolean(activeStationId) &&
    !activeArtistTrackId &&
    queueIds.includes(activeStationId!);

  const isStationLiked = (st: RadiofyStation) =>
    likedItems.some(
      (l) =>
        l.stationId === st.id &&
        l.songTitle.toLowerCase() === st.nowPlaying.title.toLowerCase(),
    );

  const canPlayPrimary = rows.length > 0;

  const handlePrimaryPlay = () => {
    if (!rows[0]) return;
    if (activeStationId && !activeArtistTrackId && queueIds.includes(activeStationId)) {
      onTogglePlay();
    } else {
      onPlayStation(rows[0], queueIds, artistContext);
    }
  };

  const handleSaveCopy = () => {
    onSaveAsCustomPlaylist(playlist.title, playlist.description, queueIds);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="min-h-full pb-14">
      {/* Spotify-Authentic Gradient Hero Header */}
      <div
        className="px-4 sm:px-7 pt-7 pb-6 flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-6"
        style={{
          background: `linear-gradient(180deg, ${playlist.accentColor} 0%, #121212 100%)`,
        }}
      >
        <ArtworkCover
          coverKey={playlist.coverKey}
          alt={playlist.title}
          accentColor={playlist.accentColor}
          imageUrl={artistArtworkUrl || undefined}
          artistName={playlist.artistName}
          sizeClass="w-36 h-36 sm:w-48 sm:h-48"
          rounded={isArtistView ? 'full' : 'md'}
          className="shadow-2xl"
        />

        <div className="min-w-0 flex-1">
          {!isArtistView && (
            <div className="text-xs font-semibold text-white/95 flex items-center gap-1.5">
              <span>{playlist.subtitle}</span>
            </div>
          )}

          <h1
            className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight mt-1.5 leading-[1.06]"
            style={{ textWrap: 'balance' }}
          >
            {playlist.title}
          </h1>

          <p className="text-sm text-white/80 mt-2.5 max-w-2xl leading-relaxed">
            {isArtistView && playlist.artistName
              ? rows.length > 0
                ? `${rows.length} live radio${rows.length === 1 ? '' : 's'} playing ${playlist.artistName} on air right now · updating every 2 seconds.`
                : `No live radio is playing ${playlist.artistName} at this exact second · watching live airwaves every 2 seconds.`
              : playlist.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 mt-3">
            <span className="font-bold text-white">MarconiX</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {rows.length} live radio{rows.length === 1 ? '' : 's'}
            </span>
            {isGenreView && genreArtists.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{genreArtists.length} featured artists</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {isArtistView
                ? 'Live full-length radio broadcasts only'
                : 'Auto-switches radios when song ends'}
            </span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-7 py-5 flex flex-wrap items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={handlePrimaryPlay}
          disabled={!canPlayPrimary}
          aria-label={isThisPlaylistPlaying ? `Pause ${playlist.title}` : `Play ${playlist.title}`}
          className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 active:scale-95 text-black flex items-center justify-center shadow-xl disabled:opacity-40 transition-all shrink-0"
        >
          {isThisPlaylistPlaying ? (
            <Pause className="w-6 h-6 fill-black" />
          ) : (
            <Play className="w-6 h-6 fill-black ml-0.5" />
          )}
        </button>

        {isArtistView && playlist.artistName && onToggleFollowArtist && (
          <button
            type="button"
            onClick={() => onToggleFollowArtist(playlist.artistName!)}
            aria-pressed={isFollowingArtist}
            className={`inline-flex items-center justify-center h-9 px-5 rounded-full border text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
              isFollowingArtist
                ? 'border-white text-white bg-white/10 hover:bg-white/15'
                : 'border-white/35 text-white hover:border-white'
            }`}
          >
            {isFollowingArtist ? 'Following' : 'Follow'}
          </button>
        )}

        {!isArtistView && (
          <button
            type="button"
            onClick={() => onShufflePlay(queueIds, artistContext)}
            disabled={queueIds.length < 2}
            aria-label="Shuffle play stations"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-white/20 hover:border-white text-white text-xs font-semibold disabled:opacity-35 transition-colors whitespace-nowrap"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span>Shuffle Radios</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSmartSwitch}
          aria-pressed={smartSwitch}
          title={
            isArtistView
              ? smartSwitch
                ? 'Moves to the next new or unplayed live radio when a song ends, and stops once all live radios have been played'
                : 'Stops playback immediately when the current song ends'
              : 'Moves to the next unplayed live radio when the current song finishes, and stops when all are played'
          }
          className={`inline-flex items-center gap-2 h-10 px-4 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap ${
            smartSwitch
              ? 'border-[#1DB954] bg-[#1DB954]/15 text-[#1DB954] hover:bg-[#1DB954]/20'
              : 'border-white/20 text-[#B3B3B3] hover:border-white hover:text-white'
          }`}
        >
          {isArtistView && !smartSwitch ? (
            <Square className="w-3 h-3 fill-current" aria-hidden="true" />
          ) : (
            <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>
            {isArtistView
              ? smartSwitch
                ? 'On Song End: Next New / Stop'
                : 'On Song End: Always Stop'
              : `Auto-Next Unplayed: ${smartSwitch ? 'ON' : 'OFF'}`}
          </span>
        </button>

        {!isCustomView && !isLikedView && queueIds.length > 0 && (
          <button
            type="button"
            onClick={handleSaveCopy}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-white/20 hover:border-white text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <BookmarkPlus className="w-4 h-4 text-[#1DB954]" aria-hidden="true" />
            <span>{savedNotice ? 'Saved to Library' : 'Save to Your Library'}</span>
          </button>
        )}

        {isCustomView && onDeleteCustomPlaylist && (
          <button
            type="button"
            onClick={() => onDeleteCustomPlaylist(playlist.id)}
            className="ml-auto inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full text-xs font-semibold text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete Playlist</span>
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className="px-4 sm:px-7">
        {/* Song Ended Banner on Artist Pages: confirms playback stopped + shows if other radios are playing this artist */}
        {isArtistView &&
          playlist.artistName &&
          endedSongNotice &&
          normalizeTextKey(endedSongNotice.artistName) ===
            normalizeTextKey(playlist.artistName) &&
          (() => {
            const otherLiveRadios = rows.filter(
              (s) => s.id !== endedSongNotice.endedStationId,
            );
            const firstOther = otherLiveRadios[0] ?? rows[0] ?? null;
            return (
              <div
                role="status"
                className="mb-5 rounded-lg bg-[#1A241E] border border-[#1DB954]/45 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Square className="w-3.5 h-3.5 text-[#1DB954] fill-[#1DB954] shrink-0" />
                    <span className="truncate">
                      &ldquo;{endedSongNotice.endedSongTitle}&rdquo; ended on{' '}
                      {endedSongNotice.endedStationName} — Playback stopped
                    </span>
                  </div>
                  <p className="text-xs text-[#C7D3CC] mt-1">
                    {otherLiveRadios.length > 0
                      ? `${otherLiveRadios.length} other live radio${otherLiveRadios.length > 1 ? 's are' : ' is'} playing ${playlist.artistName} right now — pick one from the list below.`
                      : rows.length > 0
                        ? `${rows[0].name} is now spinning another ${playlist.artistName} song (${rows[0].nowPlaying.title}) — click below to play.`
                        : `No other live radio is playing ${playlist.artistName} right now — checking live airwaves every 2s.`}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {firstOther && (
                    <button
                      type="button"
                      onClick={() => onPlayStation(firstOther, queueIds, artistContext)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-black" />
                      <span>Play {firstOther.name}</span>
                    </button>
                  )}
                  {onDismissEndedNotice && (
                    <button
                      type="button"
                      onClick={onDismissEndedNotice}
                      aria-label="Dismiss song ended notice"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

        {/* Section 1: Live Radio Stations (strictly spinning THIS artist on Artist pages) */}
        {rows.length > 0 ? (
          <div className="w-full">
            {isArtistView && playlist.artistName && (
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1DB954] animate-pulse shrink-0" />
                  <h2 className="font-display font-bold text-lg text-white">
                    Live On Air · {playlist.artistName} Radios
                  </h2>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#A7A7A7] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1DB954] animate-pulse" />
                  <span>
                    {isScanning ? 'Scanning global radios…' : 'Live · Updating every 2s'}
                  </span>
                </div>
              </div>
            )}

            {/* Table Header */}
            <div className="grid grid-cols-[36px_minmax(0,1fr)_auto] md:grid-cols-[36px_minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_84px_76px] gap-3 px-3 py-2 text-xs font-medium text-[#A7A7A7] border-b border-white/[0.08] select-none">
              <span className="text-right pr-1">#</span>
              <span>Now Playing &amp; Radio Station</span>
              <span className="hidden md:inline">Artist</span>
              <span className="hidden md:inline">Origin &amp; Genre</span>
              <span className="hidden md:inline text-right">Stream</span>
              <span className="text-right">Save</span>
            </div>

            <div className="divide-y divide-white/[0.03] mt-1">
              {rows.map((st, idx) => {
                const isCurrent = activeStationId === st.id && !activeArtistTrackId;
                const liked = isStationLiked(st);
                const displayArtist = st.nowPlaying.artist || st.name;
                const primaryArtist = st.nowPlaying.artist
                  ? extractPrimaryArtistName(st.nowPlaying.artist)
                  : st.name;
                const genreMeta = GENRE_MAP[st.genreId];

                return (
                  <div
                    key={`${st.id}-${idx}`}
                    className={`group relative grid grid-cols-[36px_minmax(0,1fr)_auto] md:grid-cols-[36px_minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_84px_76px] gap-3 items-center px-3 py-2.5 rounded-md transition-colors ${
                      isCurrent ? 'bg-white/[0.10]' : 'hover:bg-white/[0.07]'
                    }`}
                  >
                    {/* Index / Play button */}
                    <div className="flex items-center justify-end pr-1">
                      <button
                        type="button"
                        onClick={() =>
                          isCurrent ? onTogglePlay() : onPlayStation(st, queueIds, artistContext)
                        }
                        aria-label={
                          isCurrent && isPlaying
                            ? `Pause ${st.name}`
                            : `Play ${st.nowPlaying.title} on ${st.name}`
                        }
                        className="w-7 h-7 flex items-center justify-center rounded-full text-white hover:text-[#1DB954] transition-colors"
                      >
                        {isCurrent && isPlaying ? (
                          <PlayingEqualizer />
                        ) : (
                          <>
                            <span className="font-mono-tabular text-xs text-[#A7A7A7] group-hover:hidden">
                              {idx + 1}
                            </span>
                            <Play className="w-3.5 h-3.5 fill-current hidden group-hover:block" />
                          </>
                        )}
                      </button>
                    </div>

                    {/* Song & Radio Title */}
                    <div className="flex items-center gap-3 min-w-0">
                      <ArtworkCover
                        coverKey={st.coverKey}
                        alt={st.name}
                        accentColor={st.accentColor}
                        imageUrl={st.nowPlaying.artworkUrl}
                        artistName={st.nowPlaying.artist || undefined}
                        sizeClass="w-10 h-10"
                        rounded="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            isCurrent ? onTogglePlay() : onPlayStation(st, queueIds, artistContext)
                          }
                          className={`text-sm font-semibold truncate block max-w-full text-left hover:underline ${
                            isCurrent ? 'text-[#1DB954]' : 'text-white'
                          }`}
                        >
                          {st.nowPlaying.title}
                        </button>
                        <div className="text-xs text-[#A7A7A7] truncate flex items-center gap-1.5 mt-0.5">
                          {onOpenStation ? (
                            <button
                              type="button"
                              onClick={() => onOpenStation(st)}
                              className="truncate hover:text-white hover:underline text-left"
                            >
                              {st.name}
                            </button>
                          ) : (
                            <span className="truncate">{st.name}</span>
                          )}
                          {st.nowPlaying.source === 'icy-live' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1DB954] shrink-0">Live ID</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Clickable Artist -> Auto-generates Artist Radio */}
                    <div className="hidden md:block min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenArtistRadio(primaryArtist)}
                        title={`Open ${primaryArtist} songs & live radios`}
                        className="text-sm text-[#B3B3B3] hover:text-white hover:underline truncate max-w-full text-left"
                      >
                        {displayArtist}
                      </button>
                    </div>

                    {/* Origin & Genre */}
                    <div className="hidden md:block min-w-0 text-xs text-[#A7A7A7] truncate">
                      {st.city} · {genreMeta?.shortLabel || 'Radio'}
                    </div>

                    {/* Bitrate */}
                    <div className="hidden md:block text-right text-xs font-mono-tabular text-[#A7A7A7]">
                      {st.bitrate} kbps
                    </div>

                    {/* Actions: Like & Add/Remove */}
                    <div className="flex items-center justify-end gap-1 relative">
                      <button
                        type="button"
                        onClick={() => onToggleLikeStation(st)}
                        aria-label={
                          liked
                            ? `Remove ${st.nowPlaying.title} from Liked Songs`
                            : `Like ${st.nowPlaying.title}`
                        }
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          liked
                            ? 'text-[#1DB954]'
                            : 'text-[#B3B3B3] hover:text-white opacity-80 group-hover:opacity-100'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
                      </button>

                      {isCustomView && onRemoveStationFromCustom ? (
                        <button
                          type="button"
                          onClick={() => onRemoveStationFromCustom(playlist.id, st.id)}
                          aria-label={`Remove ${st.name} from playlist`}
                          title="Remove from playlist"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setMenuStationId((prev) => (prev === st.id ? null : st.id))
                          }
                          aria-label={`Add ${st.name} to a custom playlist`}
                          title="Add to playlist"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      )}

                      {menuStationId === st.id && (
                        <div className="absolute right-0 top-9 z-30 w-52 rounded-md bg-[#282828] border border-white/10 shadow-2xl p-1.5 text-left">
                          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[#A7A7A7]">
                            Add to playlist
                          </div>
                          {customPlaylists.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSaveAsCustomPlaylist(`${primaryArtist} Mix`, '', [st.id]);
                                setMenuStationId(null);
                              }}
                              className="w-full px-2.5 py-2 rounded text-xs text-white hover:bg-white/10 text-left"
                            >
                              + New "{primaryArtist} Mix"
                            </button>
                          ) : (
                            customPlaylists.map((cpl) => (
                              <button
                                key={cpl.id}
                                type="button"
                                onClick={() => {
                                  onAddStationToCustom(cpl.id, st.id);
                                  setMenuStationId(null);
                                }}
                                className="w-full px-2.5 py-2 rounded text-xs text-white hover:bg-white/10 text-left truncate"
                              >
                                {cpl.title}
                              </button>
                            ))
                          )}
                          {onOpenStation && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenStation(st);
                                setMenuStationId(null);
                              }}
                              className="w-full mt-1 pt-1.5 border-t border-white/10 px-2.5 py-2 rounded text-xs text-white hover:bg-white/10 text-left flex items-center gap-1.5"
                            >
                              <Radio className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
                              <span className="truncate">Open {st.name}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onOpenArtistRadio(primaryArtist);
                              setMenuStationId(null);
                            }}
                            className="w-full mt-1 pt-1.5 border-t border-white/10 px-2.5 py-2 rounded text-xs text-[#1DB954] hover:bg-white/10 text-left flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">Open {primaryArtist} Radio</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : isArtistView && playlist.artistName ? (
          <div className="rounded-lg bg-[#181818] border border-white/[0.06] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1DB954]">
                  <span className="w-2 h-2 rounded-full bg-[#1DB954] animate-pulse shrink-0" />
                  <span>
                    {isScanning
                      ? `Scanning worldwide live radios for ${playlist.artistName}…`
                      : `Watching live airwaves every 2 seconds for ${playlist.artistName}`}
                  </span>
                </div>
                <p className="text-sm text-white/90 font-semibold mt-2">
                  No live radio is playing {playlist.artistName} at this exact second.
                </p>
                <p className="text-xs text-[#A7A7A7] mt-1 leading-relaxed max-w-xl">
                  Only actual full-length live radio songs by {playlist.artistName} are shown here. Live stations will appear automatically the moment {playlist.artistName} comes on air.
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshScan}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold disabled:opacity-50 transition-colors shrink-0"
              >
                <Radio className="w-3.5 h-3.5 text-[#1DB954]" aria-hidden="true" />
                <span>{isScanning ? 'Scanning…' : 'Scan Live Radios'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg bg-[#181818] p-8 text-center">
            <Radio className="w-9 h-9 text-[#6A6A6A] mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-display font-bold text-base text-white">
              {isLikedView ? 'No liked songs yet' : 'This playlist has no radios yet'}
            </h3>
            <p className="text-xs text-[#A7A7A7] mt-1.5 max-w-md mx-auto">
              {isLikedView
                ? 'Tap the heart icon on any live song or radio station to save it to your Liked Songs.'
                : 'Use Search or click the + button on any live radio row to add stations here.'}
            </p>
          </div>
        )}

        {/* Section 2: Spotify Genre Hub — Popular Artists in This Genre */}
        {isGenreView && genreArtists.length > 0 && (
          <section
            aria-label={`Popular artists in ${playlist.title}`}
            className="mt-10 pt-6 border-t border-white/[0.08]"
          >
            <div className="mb-4">
              <h2 className="font-display font-bold text-lg text-white">
                Popular Artists in {playlist.title}
              </h2>
              <p className="text-xs text-[#A7A7A7] mt-0.5">
                Spin live artist radio pools across {playlist.title} broadcasts
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {genreArtists.map((artist) => (
                <div
                  key={artist.id}
                  className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 transition-colors flex flex-col"
                >
                  <div className="relative mb-3">
                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(artist.name)}
                      aria-label={`Open ${artist.name} Radio`}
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
                    {onPlayArtistRadio && (
                      <button
                        type="button"
                        onClick={() => onPlayArtistRadio(artist.name)}
                        aria-label={`Play ${artist.name} Radio`}
                        className="absolute right-1.5 bottom-1.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100"
                      >
                        <Play className="w-5 h-5 fill-black ml-0.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(artist.name)}
                    className="font-display font-bold text-sm text-white truncate text-left hover:underline"
                  >
                    {artist.name}
                  </button>
                  <span className="text-xs text-[#A7A7A7] truncate mt-0.5">
                    {artist.liveStationCount > 0
                      ? `Artist · ${artist.liveStationCount} live ${artist.liveStationCount === 1 ? 'radio' : 'radios'}`
                      : 'Artist'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 3: Fans Also Like · Similar Artists In Same Genre (Spotify Artist Page) */}
        {playlist.kind === 'artist-radio' && playlist.artistName && (() => {
          const similarArtists = getSimilarArtistsForArtist({
            artistName: playlist.artistName,
            genreId: playlist.genreId || rows[0]?.genreId || scheduledRows[0]?.genreId,
            catalogArtists: artists,
            locationArtists: locationCharts?.artists ?? [],
            limit: 8,
          });
          if (similarArtists.length === 0) return null;
          return (
            <section
              aria-label={`Fans also like ${playlist.artistName}`}
              className="mt-10 pt-6 border-t border-white/[0.08]"
            >
              <div className="mb-4">
                <h2 className="font-display font-bold text-lg text-white">
                  Fans Also Like
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  Explore similar-genre artists and spin their live radio pools
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {similarArtists.map((sim) => (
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
                      {onPlayArtistRadio && (
                        <button
                          type="button"
                          onClick={() => onPlayArtistRadio(sim.name)}
                          aria-label={`Play ${sim.name} Radio`}
                          className="absolute right-1.5 bottom-1.5 w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition-all opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100"
                        >
                          <Play className="w-5 h-5 fill-black ml-0.5" />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenArtistRadio(sim.name)}
                      className="font-display font-bold text-sm text-white truncate text-left hover:underline"
                    >
                      {sim.name}
                    </button>
                    <span className="text-xs text-[#A7A7A7] truncate mt-0.5">
                      Artist · {sim.reason}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Section 4: Spotify-style About Artist Card */}
        {isArtistView && playlist.artistName && (() => {
          const genreId = playlist.genreId || rows[0]?.genreId || scheduledRows[0]?.genreId;
          const genreMeta = genreId ? GENRE_MAP[genreId] : undefined;
          return (
            <section
              aria-label={`About ${playlist.artistName}`}
              className="mt-10 pt-6 border-t border-white/[0.08]"
            >
              <h2 className="font-display font-bold text-lg text-white mb-4">About</h2>
              <div className="rounded-xl bg-[#181818] border border-white/[0.06] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
                <ArtworkCover
                  coverKey={playlist.coverKey}
                  alt={playlist.artistName}
                  accentColor={playlist.accentColor}
                  imageUrl={artistArtworkUrl || undefined}
                  artistName={playlist.artistName}
                  sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                  rounded="full"
                  className="shadow-xl shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#1DB954]">
                    <span>
                      {rows.length} live {rows.length === 1 ? 'broadcast' : 'broadcasts'} on air
                    </span>
                    {genreMeta && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-white/90">{genreMeta.label}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-[#D4D4D4] mt-2 leading-relaxed max-w-2xl">
                    MarconiX monitors global live radio airwaves in real time for {playlist.artistName}.
                    Every stream listed above is verified via live ICY broadcast metadata so you hear full-length
                    songs on air with zero previews or subscriptions.
                  </p>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Section 5: Related Playlists (Spotify Playlist & Genre Pages) */}
        {!isArtistView && onOpenPlaylist && relatedPlaylists.length > 0 && (
          <section
            aria-label="More playlists like this"
            className="mt-10 pt-6 border-t border-white/[0.08]"
          >
            <h2 className="font-display font-bold text-lg text-white mb-4">
              {isGenreView ? `Playlists Featuring ${playlist.title}` : 'You Might Also Like'}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {relatedPlaylists.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onOpenPlaylist(rel)}
                  className="group bg-[#181818] hover:bg-[#282828] rounded-lg p-3.5 text-left transition-colors flex flex-col"
                >
                  <ArtworkCover
                    coverKey={rel.coverKey}
                    alt={rel.title}
                    accentColor={rel.accentColor}
                    artistName={rel.artistName}
                    sizeClass="w-full aspect-square mb-3"
                    rounded="md"
                    className="shadow-md"
                  />
                  <span className="font-display font-bold text-sm text-white truncate w-full group-hover:underline">
                    {rel.title}
                  </span>
                  <span className="text-xs text-[#A7A7A7] line-clamp-2 mt-1 leading-relaxed">
                    {rel.description}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
