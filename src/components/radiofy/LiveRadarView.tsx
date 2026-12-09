import { useState } from 'react';
import { Play, Radio, Sparkles } from 'lucide-react';
import { GENRE_MAP, RADIOFY_GENRES } from '../../radiofy/catalogSeed';
import { extractPrimaryArtistName } from '../../radiofy/radiofyLogic';
import { RadiofyGenreId, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

interface LiveRadarViewProps {
  stations: RadiofyStation[];
  lastScannedAt: number;
  isScanning: boolean;
  activeStationId: string | null;
  isPlaying: boolean;
  onRefreshScan: () => void;
  onPlayStation: (
    station: RadiofyStation,
    queueIds: string[],
    artistContext?: string | null,
  ) => void;
  onTogglePlay: () => void;
  onOpenArtistRadio: (artistName: string) => void;
  onOpenStation: (station: RadiofyStation) => void;
}

export function LiveRadarView({
  stations,
  lastScannedAt,
  activeStationId,
  isPlaying,
  onPlayStation,
  onTogglePlay,
  onOpenArtistRadio,
  onOpenStation,
}: LiveRadarViewProps) {
  const [genreFilter, setGenreFilter] = useState<'all' | RadiofyGenreId>('all');

  const filtered = stations
    .filter((s) => genreFilter === 'all' || s.genreId === genreFilter)
    .sort((a, b) => {
      const aLive = a.nowPlaying.source === 'icy-live' ? 1 : 0;
      const bLive = b.nowPlaying.source === 'icy-live' ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive;
      return b.listenersScore - a.listenersScore;
    });

  const icyCount = stations.filter((s) => s.nowPlaying.source === 'icy-live').length;
  const queueIds = filtered.map((s) => s.id);
  const scanTimeText = lastScannedAt
    ? new Date(lastScannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Just now';

  return (
    <div className="px-4 sm:px-7 pt-6 pb-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="text-xs font-semibold text-[#1DB954] flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Automatic Real-Time Song Tracker</span>
          </div>
          <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight mt-1">
            Live Airwaves Radar
          </h1>
          <p className="text-xs text-[#A7A7A7] mt-1.5">
            Tracking <span className="font-mono-tabular text-white">{stations.length}</span> live radio streams ·{' '}
            <span className="font-mono-tabular text-[#1DB954]">{icyCount}</span> live ICY track titles · Auto-synced{' '}
            <span className="font-mono-tabular">{scanTimeText}</span>
          </p>
        </div>
      </div>

      {/* Genre Filter Bar */}
      <div className="flex items-center gap-1.5 py-4 overflow-x-auto rf-scroll">
        <button
          type="button"
          onClick={() => setGenreFilter('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            genreFilter === 'all'
              ? 'bg-white text-black'
              : 'bg-[#232323] text-white hover:bg-[#2F2F2F]'
          }`}
        >
          All Genres ({stations.length})
        </button>
        {RADIOFY_GENRES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGenreFilter(g.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              genreFilter === g.id
                ? 'bg-white text-black'
                : 'bg-[#232323] text-white hover:bg-[#2F2F2F]'
            }`}
          >
            {g.shortLabel}
          </button>
        ))}
      </div>

      {/* Live Track Index Table */}
      <div className="mt-1">
        <div className="grid grid-cols-[32px_minmax(0,1fr)_auto] lg:grid-cols-[32px_minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_140px] gap-3 px-3 py-2 text-xs font-medium text-[#A7A7A7] border-b border-white/[0.08]">
          <span className="text-right">#</span>
          <span>Detected Song / Broadcast</span>
          <span className="hidden lg:inline">Artist</span>
          <span className="hidden lg:inline">Radio Station</span>
          <span className="text-right">Artist Playlist</span>
        </div>

        <div className="divide-y divide-white/[0.03] mt-1">
          {filtered.map((st, idx) => {
            const isCurrent = activeStationId === st.id;
            const artistName = st.nowPlaying.artist || st.name;
            const primaryArtistName = st.nowPlaying.artist
              ? extractPrimaryArtistName(st.nowPlaying.artist)
              : st.name;
            const genre = GENRE_MAP[st.genreId];

            return (
              <div
                key={st.id}
                className={`group grid grid-cols-[32px_minmax(0,1fr)_auto] lg:grid-cols-[32px_minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.2fr)_140px] gap-3 items-center px-3 py-2.5 rounded-md transition-colors ${
                  isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      isCurrent ? onTogglePlay() : onPlayStation(st, queueIds, null)
                    }
                    aria-label={`Play ${st.name}`}
                    className="w-7 h-7 flex items-center justify-center text-white hover:text-[#1DB954]"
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
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        isCurrent ? onTogglePlay() : onPlayStation(st, queueIds, null)
                      }
                      className={`text-sm font-semibold truncate block max-w-full text-left hover:underline ${
                        isCurrent ? 'text-[#1DB954]' : 'text-white'
                      }`}
                    >
                      {st.nowPlaying.title}
                    </button>
                    <div className="text-xs text-[#A7A7A7] truncate">
                      {st.nowPlaying.source === 'icy-live' ? (
                        <span className="text-[#1DB954]">Live ICY Metadata</span>
                      ) : (
                        <span>{genre?.shortLabel} Broadcast</span>
                      )}
                      {' · '}
                      <span className="font-mono-tabular">{st.bitrate} kbps</span>
                    </div>
                  </div>
                </div>

                <div className="hidden lg:block min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(primaryArtistName)}
                    className="text-sm text-[#B3B3B3] hover:text-white hover:underline truncate max-w-full text-left"
                  >
                    {artistName}
                  </button>
                </div>

                <div className="hidden lg:block min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenStation(st)}
                    className="text-xs font-medium text-white hover:text-[#1DB954] hover:underline truncate max-w-full text-left block"
                  >
                    {st.name}
                  </button>
                  <div className="text-[11px] text-[#8C8C8C] truncate">
                    {st.city}, {st.country}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenArtistRadio(primaryArtistName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#242424] hover:bg-[#1DB954] hover:text-black text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Artist Radio</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
