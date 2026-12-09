import Hls from 'hls.js';
import { ArtistSongTrack, RadiofyStation } from './types';

export type PlayerConnectionStatus = 'idle' | 'connecting' | 'playing' | 'paused' | 'error';

function shouldPreferRelay(streamUrl: string): boolean {
  try {
    const host = new URL(streamUrl).hostname.toLowerCase();
    // Zeno.fm & certain Shoutcast hosts frequently drop direct browser connections due to
    // ISP/ad-blocker rules or cross-origin redirects; routing through our same-origin relay
    // makes playback immediate and rock-solid.
    return host.endsWith('zeno.fm') || host.includes('desizoneradio.com');
  } catch {
    return false;
  }
}

export class RadiofyAudioPlayer {
  private audio: HTMLAudioElement;
  private hls: Hls | null = null;
  private currentStation: RadiofyStation | null = null;
  private currentTrack: ArtistSongTrack | null = null;
  private onTrackEnded?: () => void;
  private triedFallback = false;
  private switchingFallback = false;
  private hlsRetries = 0;
  private playSeq = 0;
  private intentionallyPaused = false;
  private onStatus?: (status: PlayerConnectionStatus, message?: string) => void;

  constructor(onStatus?: (status: PlayerConnectionStatus, message?: string) => void) {
    this.onStatus = onStatus;
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.audio.volume = 0.8;

    this.audio.addEventListener('playing', () => {
      if (!this.currentStation && !this.currentTrack) return;
      this.switchingFallback = false;
      this.onStatus?.('playing');
    });

    this.audio.addEventListener('waiting', () => {
      if (
        (this.currentStation || this.currentTrack) &&
        !this.audio.paused &&
        !this.intentionallyPaused
      ) {
        this.onStatus?.('connecting');
      }
    });

    this.audio.addEventListener('pause', () => {
      if ((this.currentStation || this.currentTrack) && this.intentionallyPaused) {
        this.onStatus?.('paused');
      }
    });

    this.audio.addEventListener('ended', () => {
      if (this.currentTrack && !this.intentionallyPaused) {
        this.onTrackEnded?.();
      }
    });

    this.audio.addEventListener('error', () => {
      // Ignore errors caused by intentionally clearing src or when nothing is active
      if (
        (!this.currentStation && !this.currentTrack) ||
        !this.audio.getAttribute('src') ||
        this.intentionallyPaused
      ) {
        return;
      }
      if (this.currentTrack) {
        this.onStatus?.('error', 'Track unavailable');
        return;
      }
      void this.handlePlaybackError(this.playSeq);
    });
  }

  private destroyHls(): void {
    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // ignore
      }
      this.hls = null;
    }
  }

  private async handlePlaybackError(seq: number): Promise<void> {
    if (seq !== this.playSeq) return;
    if (this.switchingFallback) return;

    const station = this.currentStation;
    if (!station) return;

    const isHls = /\.m3u8(\?|$)/i.test(station.streamUrl);
    if (!this.triedFallback && !isHls) {
      this.triedFallback = true;
      this.switchingFallback = true;
      const preferredRelay = shouldPreferRelay(station.streamUrl);
      const fallbackUrl = preferredRelay
        ? station.streamUrl
        : `/api/radiofy/relay/${encodeURIComponent(station.id)}`;

      this.onStatus?.('connecting', 'Reconnecting…');
      this.audio.src = fallbackUrl;
      this.audio.load();
      try {
        await this.audio.play();
        if (seq === this.playSeq) {
          this.switchingFallback = false;
        }
      } catch (err) {
        if (seq !== this.playSeq) return;
        this.switchingFallback = false;
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          this.intentionallyPaused = true;
          this.onStatus?.('paused', 'Click Play to listen');
          return;
        }
        this.onStatus?.('error', 'Stream temporarily unavailable');
      }
      return;
    }

    this.onStatus?.('error', 'Stream temporarily unavailable');
  }

  public async playDirectTrack(track: ArtistSongTrack, onEnded?: () => void): Promise<void> {
    const seq = ++this.playSeq;
    this.currentStation = null;
    this.currentTrack = track;
    this.onTrackEnded = onEnded;
    this.triedFallback = true;
    this.switchingFallback = false;
    this.hlsRetries = 0;
    this.intentionallyPaused = false;

    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.onStatus?.('connecting');

    this.audio.src = track.previewUrl;
    this.audio.load();
    try {
      await this.audio.play();
    } catch (err) {
      if (seq !== this.playSeq) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.intentionallyPaused = true;
        this.onStatus?.('paused', 'Click Play to listen');
        return;
      }
      this.onStatus?.('error', 'Track unavailable');
    }
  }

  public async playStation(station: RadiofyStation): Promise<void> {
    const seq = ++this.playSeq;
    this.currentTrack = null;
    this.onTrackEnded = undefined;
    this.currentStation = station;
    this.triedFallback = false;
    this.switchingFallback = false;
    this.hlsRetries = 0;
    this.intentionallyPaused = false;

    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.onStatus?.('connecting');

    const isHls = /\.m3u8(\?|$)/i.test(station.streamUrl);

    if (isHls) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
        });
        this.hls = hls;
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (seq !== this.playSeq) return;
          if (!data.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && this.hlsRetries < 2) {
            this.hlsRetries += 1;
            hls.startLoad();
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && this.hlsRetries < 2) {
            this.hlsRetries += 1;
            hls.recoverMediaError();
            return;
          }
          this.destroyHls();
          this.onStatus?.('error', 'Live broadcast interrupted');
        });
        hls.loadSource(station.streamUrl);
        hls.attachMedia(this.audio);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (seq !== this.playSeq) return;
          this.audio.play().catch((err) => {
            if (seq !== this.playSeq) return;
            if (err instanceof DOMException && err.name === 'NotAllowedError') {
              this.intentionallyPaused = true;
              this.onStatus?.('paused', 'Click Play to listen');
            }
          });
        });
        return;
      }
      if (this.audio.canPlayType('application/vnd.apple.mpegurl')) {
        this.audio.src = station.streamUrl;
        this.audio.load();
        try {
          await this.audio.play();
        } catch {
          if (seq === this.playSeq) {
            this.intentionallyPaused = true;
            this.onStatus?.('paused');
          }
        }
        return;
      }
    }

    // Use same-origin relay first for Zeno.fm / ISP-throttled hosts, direct HTTPS otherwise
    const primaryUrl = shouldPreferRelay(station.streamUrl)
      ? `/api/radiofy/relay/${encodeURIComponent(station.id)}`
      : station.streamUrl;

    this.audio.src = primaryUrl;
    this.audio.load();
    try {
      await this.audio.play();
    } catch (err) {
      if (seq !== this.playSeq) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.intentionallyPaused = true;
        this.onStatus?.('paused', 'Click Play to listen');
        return;
      }
      await this.handlePlaybackError(seq);
    }
  }

  public async resume(): Promise<void> {
    if (!this.currentStation && !this.currentTrack) return;
    this.intentionallyPaused = false;
    if (!this.audio.getAttribute('src') && !this.hls) {
      if (this.currentTrack) {
        await this.playDirectTrack(this.currentTrack, this.onTrackEnded);
      } else if (this.currentStation) {
        await this.playStation(this.currentStation);
      }
      return;
    }
    try {
      this.onStatus?.('connecting');
      await this.audio.play();
    } catch {
      if (this.currentTrack) {
        await this.playDirectTrack(this.currentTrack, this.onTrackEnded);
      } else if (this.currentStation) {
        await this.playStation(this.currentStation);
      }
    }
  }

  public pause(): void {
    this.intentionallyPaused = true;
    this.audio.pause();
    this.onStatus?.('paused');
  }

  public stop(reason?: string): void {
    this.playSeq++;
    this.intentionallyPaused = true;
    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.onStatus?.('paused', reason || 'Song ended');
  }

  public setVolume(vol01: number): void {
    const clamped = Math.max(0, Math.min(1, vol01));
    this.audio.volume = clamped;
  }

  public setMuted(muted: boolean): void {
    this.audio.muted = muted;
  }

  public dispose(): void {
    this.playSeq++;
    this.intentionallyPaused = true;
    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.currentStation = null;
    this.currentTrack = null;
    this.onTrackEnded = undefined;
  }
}
