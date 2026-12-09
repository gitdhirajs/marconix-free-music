import {
  Heart,
  PanelRight,
  Pause,
  Play,
  Radio,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayerConnectionStatus } from '../../radiofy/audioPlayer';
import {
  extractPrimaryArtistName,
  formatElapsedTime,
} from '../../radiofy/radiofyLogic';
import { ArtistSongTrack, RadiofyStation } from '../../radiofy/types';
import { ArtworkCover, PlayingEqualizer } from './ArtworkCover';

interface PlayerBarProps {
  station: RadiofyStation | null;
  activeArtistTrack?: ArtistSongTrack | null;
  status: PlayerConnectionStatus;
  statusMessage?: string;
  elapsedSeconds: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  autoHop: boolean;
  isLiked: boolean;
  showRightPanel: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onToggleAutoHop: () => void;
  onToggleLike: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleRightPanel: () => void;
  onOpenArtistRadio: (artistName: string) => void;
}

export function PlayerBar({
  station,
  activeArtistTrack = null,
  status,
  statusMessage,
  elapsedSeconds,
  volume,
  muted,
  shuffle,
  autoHop,
  isLiked,
  showRightPanel,
  onTogglePlay,
  onPrev,
  onNext,
  onToggleShuffle,
  onToggleAutoHop,
  onToggleLike,
  onVolumeChange,
  onToggleMute,
  onToggleRightPanel,
  onOpenArtistRadio,
}: PlayerBarProps) {
  const isPlaying = status === 'playing';
  const isConnecting = status === 'connecting';
  const hasPlayback = Boolean(activeArtistTrack || station);
  const displayTitle = activeArtistTrack
    ? activeArtistTrack.title
    : station?.nowPlaying.title || '';
  const primaryArtist = activeArtistTrack
    ? activeArtistTrack.artist
    : station?.nowPlaying.artist || station?.name || '';
  const secondaryLabel = activeArtistTrack
    ? activeArtistTrack.album
    : station?.name || '';

  const primaryArtistLink = primaryArtist
    ? extractPrimaryArtistName(primaryArtist)
    : '';

  return (
    <footer
      aria-label="MarconiX Playback Controls"
      className="h-[76px] sm:h-[84px] bg-black px-3 sm:px-4 border-t border-white/[0.06] flex items-center justify-between gap-2.5 sm:gap-3 shrink-0 select-none"
    >
      {/* Left: Now Playing Track + Station Info */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 sm:flex-none sm:w-[30%] max-w-[360px]">
        {hasPlayback ? (
          <>
            <ArtworkCover
              coverKey={station?.coverKey ?? 'pop-hits'}
              alt={displayTitle}
              accentColor={station?.accentColor ?? '#1DB954'}
              imageUrl={activeArtistTrack?.artworkUrl || station?.nowPlaying.artworkUrl}
              artistName={primaryArtist || undefined}
              sizeClass="w-11 h-11 sm:w-14 sm:h-14"
              rounded="sm"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-white truncate">
                  {displayTitle}
                </span>
                {isPlaying && <PlayingEqualizer />}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#B3B3B3] truncate mt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenArtistRadio(primaryArtistLink)}
                  className="hover:text-white hover:underline truncate text-left"
                >
                  {primaryArtist}
                </button>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline truncate text-[#8C8C8C]">{secondaryLabel}</span>
              </div>
            </div>
            {!activeArtistTrack && (
              <button
                type="button"
                onClick={onToggleLike}
                aria-label={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                title={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isLiked ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#1DB954]' : ''}`} />
              </button>
            )}
          </>
        ) : (
          <div className="flex items-center gap-3 text-[#A7A7A7]">
            <div className="w-12 h-12 rounded bg-[#181818] flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5 text-[#6A6A6A]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate">Pick a live radio</div>
              <div className="text-xs text-[#A7A7A7] truncate">
                Free worldwide airwaves on MarconiX
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Center: Playback Controls + Live Progress Bar */}
      <div className="flex flex-col items-center justify-center shrink-0 sm:flex-1 sm:max-w-[540px] min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-5">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            title="Shuffle stations"
            className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-full transition-colors ${
              shuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Shuffle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPlayback}
            aria-label={activeArtistTrack ? 'Previous artist song' : 'Previous radio station'}
            title={activeArtistTrack ? 'Previous song' : 'Previous station'}
            className="hidden sm:flex w-8 h-8 items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-35 transition-colors"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playback' : 'Play'}
            className="w-9 h-9 rounded-full bg-white hover:scale-105 active:scale-95 text-black flex items-center justify-center transition-transform shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-black" />
            ) : (
              <Play className="w-4 h-4 fill-black ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasPlayback}
            aria-label={activeArtistTrack ? 'Next artist song' : 'Next radio station'}
            title={activeArtistTrack ? 'Next song' : 'Next station in playlist'}
            className="w-8 h-8 flex items-center justify-center text-[#B3B3B3] hover:text-white disabled:opacity-35 transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleAutoHop}
            aria-label={
              autoHop
                ? 'Disable auto-switch to next radio when song ends'
                : 'Enable auto-switch to next radio when song ends'
            }
            title="Auto-switch to another live radio when each song finishes"
            className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-full transition-colors ${
              autoHop ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        {/* Live Bar */}
        <div className="hidden sm:flex items-center gap-2.5 w-full mt-1.5">
          <span className="text-[11px] font-mono-tabular text-[#A7A7A7] w-10 text-right">
            {formatElapsedTime(elapsedSeconds)}
          </span>
          <div className="flex-1 h-1 rounded-full bg-[#4D4D4D] overflow-hidden relative">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                status === 'error'
                  ? 'bg-[#E91429] w-full'
                  : isPlaying
                    ? 'bg-[#1DB954] w-full'
                    : isConnecting
                      ? 'bg-[#1DB954]/60 w-2/3 animate-pulse'
                      : 'bg-white/40 w-1/3'
              }`}
            />
          </div>
          <span className="text-[11px] font-medium whitespace-nowrap min-w-[64px]">
            {status === 'error' ? (
              <span className="text-[#F87171]">Offline</span>
            ) : isConnecting ? (
              <span className="text-[#1DB954]">Tuning…</span>
            ) : isPlaying ? (
              <span className="text-[#1DB954] font-semibold">
                {activeArtistTrack ? 'Playing' : 'Live'}
              </span>
            ) : statusMessage ? (
              <span className="text-[#A7A7A7]">{statusMessage.slice(0, 14)}</span>
            ) : (
              <span className="text-[#A7A7A7]">
                {activeArtistTrack ? 'Song' : 'Radio'}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Right: Create Artist Radio CTA + Right Panel Toggle + Volume */}
      <div className="hidden md:flex items-center justify-end gap-2.5 w-[30%] max-w-[340px]">
        {hasPlayback && primaryArtist && (
          <button
            type="button"
            onClick={() => onOpenArtistRadio(primaryArtistLink)}
            title={`Open ${primaryArtistLink} songs & live radios`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1F1F1F] hover:bg-[#2A2A2A] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" aria-hidden="true" />
            <span className="max-w-[118px] truncate">Artist Radio</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-label={showRightPanel ? 'Hide Now Playing view' : 'Show Now Playing view'}
          title="Now Playing & Other Radios"
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            showRightPanel ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
          }`}
        >
          <PanelRight className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 w-[124px]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
            className="text-[#B3B3B3] hover:text-white transition-colors"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="rf-range w-full"
          />
        </div>
      </div>
    </footer>
  );
}
