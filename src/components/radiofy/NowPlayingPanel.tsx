import { Play, Radio, Repeat, SkipForward, Sparkles, X } from 'lucide-react';
import {
  extractPrimaryArtistName,
  findOtherRadiosForArtist,
  pickNextCrossRadioStation,
} from '../../radiofy/radiofyLogic';
import { ArtistSongTrack, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

interface NowPlayingPanelProps {
  station: RadiofyStation | null;
  activeArtistTrack?: ArtistSongTrack | null;
  artistTracksQueue?: ArtistSongTrack[];
  allStations: RadiofyStation[];
  queueIds: string[];
  activePlaylistArtist: string | null;
  smartSwitch: boolean;
  isPlaying: boolean;
  onPlayStation: (
    station: RadiofyStation,
    queueIds?: string[],
    artistContext?: string | null,
  ) => void;
  onPlayArtistTrack?: (
    track: ArtistSongTrack,
    tracks: ArtistSongTrack[],
    artistName: string,
  ) => void;
  onSwitchNow: () => void;
  onOpenArtistRadio: (artistName: string) => void;
  onClose: () => void;
}

export function NowPlayingPanel({
  station,
  activeArtistTrack = null,
  artistTracksQueue = [],
  allStations,
  queueIds,
  activePlaylistArtist,
  smartSwitch,
  isPlaying,
  onPlayStation,
  onPlayArtistTrack,
  onSwitchNow,
  onOpenArtistRadio,
  onClose,
}: NowPlayingPanelProps) {
  if (activeArtistTrack) {
    const artistLabel = activePlaylistArtist || activeArtistTrack.artist.split(',')[0].trim();
    const curIdx = artistTracksQueue.findIndex((t) => t.id === activeArtistTrack.id);
    const upNextTracks =
      curIdx >= 0
        ? artistTracksQueue.slice(curIdx + 1, curIdx + 7)
        : artistTracksQueue.filter((t) => t.id !== activeArtistTrack.id).slice(0, 6);

    return (
      <aside
        aria-label="Now Playing Artist Song"
        className="hidden xl:flex w-[312px] h-full bg-[#121212] rounded-lg flex-col overflow-hidden shrink-0"
      >
        <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2 shrink-0">
          <span className="font-display font-bold text-sm text-white truncate">
            {artistLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Now Playing panel"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto rf-scroll px-4 pb-6 space-y-5">
          <div>
            <ArtworkCover
              coverKey="pop-hits"
              alt={activeArtistTrack.title}
              accentColor="#1DB954"
              imageUrl={activeArtistTrack.artworkUrl}
              artistName={artistLabel}
              sizeClass="w-full aspect-square"
              rounded="lg"
              className="shadow-xl mb-3.5"
            />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-display font-extrabold text-lg text-white leading-snug">
                  {activeArtistTrack.title}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenArtistRadio(artistLabel)}
                  className="text-sm text-[#B3B3B3] hover:text-white hover:underline mt-0.5 text-left block truncate max-w-full"
                >
                  {activeArtistTrack.artist}
                </button>
              </div>
              {isPlaying && <PlayingEqualizer className="mt-1.5" />}
            </div>
            <div className="text-xs text-[#8C8C8C] mt-2 truncate">
              {activeArtistTrack.album}
            </div>
          </div>

          {upNextTracks.length > 0 && onPlayArtistTrack && (
            <section aria-label={`Next songs by ${artistLabel}`} className="rounded-lg bg-[#1F1F1F] p-3.5">
              <h3 className="font-display font-bold text-xs text-white mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1DB954] shrink-0" aria-hidden="true" />
                <span className="truncate">Up Next · {artistLabel}</span>
              </h3>
              <div className="space-y-1.5">
                {upNextTracks.map((trk) => (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => onPlayArtistTrack(trk, artistTracksQueue, artistLabel)}
                    className="w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-white/10 text-left transition-colors group"
                  >
                    <ArtworkCover
                      coverKey="pop-hits"
                      alt={trk.title}
                      accentColor="#282828"
                      imageUrl={trk.artworkUrl}
                      sizeClass="w-9 h-9"
                      rounded="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {trk.title}
                      </div>
                      <div className="text-[11px] text-[#A7A7A7] truncate">
                        {trk.artist}
                      </div>
                    </div>
                    <Play className="w-3.5 h-3.5 text-[#1DB954] opacity-0 group-hover:opacity-100 fill-[#1DB954] shrink-0 transition-opacity" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    );
  }

  if (!station) {
    return (
      <aside
        aria-label="Now Playing"
        className="hidden xl:flex w-[300px] h-full bg-[#121212] rounded-lg flex-col p-4 shrink-0"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-sm text-white">Now Playing</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Now Playing panel"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <Radio className="w-10 h-10 text-[#535353] mb-3" aria-hidden="true" />
          <p className="text-sm font-semibold text-white">Start listening</p>
          <p className="text-xs text-[#A7A7A7] mt-1 leading-relaxed">
            Play any station to see live track details and other radios spinning the same artist right now.
          </p>
        </div>
      </aside>
    );
  }

  const rawArtist = station.nowPlaying.artist || '';
  const leadArtist = rawArtist ? extractPrimaryArtistName(rawArtist) : '';
  const primaryArtist =
    activePlaylistArtist || leadArtist || station.name;
  const displayArtist = rawArtist || station.name;
  const displayArtistLink = leadArtist || station.name;
  const otherRadios = findOtherRadiosForArtist(primaryArtist, station.id, allStations, 5);
  const autoNextTarget = pickNextCrossRadioStation({
    currentStationId: station.id,
    artistName: activePlaylistArtist,
    queueIds,
    stations: allStations,
  });

  const stationMap = new Map(allStations.map((s) => [s.id, s]));
  const currentIdx = queueIds.indexOf(station.id);
  const nextQueueStations = (
    currentIdx >= 0 ? queueIds.slice(currentIdx + 1, currentIdx + 5) : queueIds.slice(0, 4)
  )
    .map((id) => stationMap.get(id))
    .filter((s): s is RadiofyStation => s !== undefined && s.id !== station.id);

  return (
    <aside
      aria-label="Now Playing and Related Radios"
      className="hidden xl:flex w-[312px] h-full bg-[#121212] rounded-lg flex-col overflow-hidden shrink-0"
    >
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2 shrink-0">
        <span className="font-display font-bold text-sm text-white truncate">
          {station.name}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Now Playing panel"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto rf-scroll px-4 pb-6 space-y-5">
        {/* Large Cover + Active Song Info */}
        <div>
          <ArtworkCover
            coverKey={station.coverKey}
            alt={station.name}
            accentColor={station.accentColor}
            imageUrl={station.nowPlaying.artworkUrl}
            artistName={station.nowPlaying.artist || activePlaylistArtist || undefined}
            sizeClass="w-full aspect-square"
            rounded="lg"
            className="shadow-xl mb-3.5"
          />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-display font-extrabold text-lg text-white leading-snug">
                {station.nowPlaying.title}
              </div>
              <button
                type="button"
                onClick={() => onOpenArtistRadio(displayArtistLink)}
                className="text-sm text-[#B3B3B3] hover:text-white hover:underline mt-0.5 text-left block truncate max-w-full"
              >
                {displayArtist}
              </button>
            </div>
            {isPlaying && <PlayingEqualizer className="mt-1.5" />}
          </div>

          <div className="text-xs text-[#8C8C8C] mt-2">
            {station.city}, {station.country} ·{' '}
            <span className="font-mono-tabular">
              {station.bitrate} kbps {station.codec}
            </span>
          </div>
        </div>

        {/* Cross-Radio Auto-Switch Preview Card */}
        {smartSwitch && autoNextTarget && (
          <section
            aria-label="Up next auto-switch radio"
            className="rounded-lg bg-[#1F1F1F] border border-[#1DB954]/25 p-3.5"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold text-[#1DB954] flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Auto-Switch After Song</span>
              </span>
              <button
                type="button"
                onClick={onSwitchNow}
                className="text-[11px] font-semibold text-[#B3B3B3] hover:text-white inline-flex items-center gap-1"
              >
                <span>Switch now</span>
                <SkipForward className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
            <div className="text-xs font-semibold text-white truncate">
              {autoNextTarget.station.name}
            </div>
            <div className="text-[11px] text-[#A7A7A7] truncate mt-0.5">
              {autoNextTarget.station.nowPlaying.title} · {autoNextTarget.reason}
            </div>
          </section>
        )}

        {/* KILLER FEATURE: Other Radios Playing or Watching This Artist */}
        <section
          aria-label={`Other radios playing ${primaryArtist}`}
          className="rounded-lg bg-[#1F1F1F] p-3.5"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5 min-w-0">
            <h3 className="font-display font-bold text-xs text-white flex items-center gap-1.5 min-w-0 flex-1">
              <Sparkles className="w-3.5 h-3.5 text-[#1DB954] shrink-0" aria-hidden="true" />
              <span className="truncate">More {primaryArtist} Radios</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenArtistRadio(primaryArtist)}
              className="text-[11px] font-bold text-[#1DB954] hover:underline whitespace-nowrap shrink-0"
            >
              Open playlist
            </button>
          </div>

          {otherRadios.length === 0 ? (
            <p className="text-xs text-[#A7A7A7]">
              Automatically tracking live radios for {primaryArtist}.
            </p>
          ) : (
            <div className="space-y-1.5">
              {otherRadios.map(({ station: rel, matchReason }) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() =>
                    onPlayStation(
                      rel,
                      [station.id, ...otherRadios.map((o) => o.station.id)],
                      primaryArtist,
                    )
                  }
                  className="w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-white/10 text-left transition-colors group"
                >
                  <ArtworkCover
                    coverKey={rel.coverKey}
                    alt={rel.name}
                    accentColor={rel.accentColor}
                    imageUrl={rel.nowPlaying.artworkUrl}
                    artistName={rel.nowPlaying.artist || undefined}
                    sizeClass="w-10 h-10"
                    rounded="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {rel.nowPlaying.title}
                    </div>
                    <div className="text-[11px] text-[#A7A7A7] truncate">
                      {rel.name} · {matchReason}
                    </div>
                  </div>
                  <Play className="w-3.5 h-3.5 text-[#1DB954] opacity-0 group-hover:opacity-100 fill-[#1DB954] shrink-0 transition-opacity" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Next in Queue */}
        {nextQueueStations.length > 0 && (
          <section aria-label="Next in queue" className="rounded-lg bg-[#1F1F1F] p-3.5">
            <h3 className="font-display font-bold text-xs text-white mb-2.5">
              Next in queue
            </h3>
            <div className="space-y-1.5">
              {nextQueueStations.map((nextSt) => (
                <button
                  key={nextSt.id}
                  type="button"
                  onClick={() => onPlayStation(nextSt, queueIds, activePlaylistArtist)}
                  className="w-full flex items-center gap-2.5 p-1.5 rounded-md hover:bg-white/10 text-left transition-colors"
                >
                  <ArtworkCover
                    coverKey={nextSt.coverKey}
                    alt={nextSt.name}
                    accentColor={nextSt.accentColor}
                    imageUrl={nextSt.nowPlaying.artworkUrl}
                    artistName={nextSt.nowPlaying.artist || undefined}
                    sizeClass="w-9 h-9"
                    rounded="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {nextSt.nowPlaying.title}
                    </div>
                    <div className="text-[11px] text-[#A7A7A7] truncate">
                      {nextSt.name}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
