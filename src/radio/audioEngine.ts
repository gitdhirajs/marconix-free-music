import Hls from 'hls.js';
import { StationProgramStyle, TuningReception, WavebandId } from './stations';

export type LiveStreamStatus = 'idle' | 'loading' | 'playing' | 'fallback';

function isHlsStreamUrl(url: string): boolean {
  return /\.m3u8(\?|$)/i.test(url);
}

/**
 * Hybrid Real-Stream + Procedural Vintage Valve-Radio Audio Engine.
 * - Plays real live HTTPS radio streams from location-discovered stations via HTMLAudioElement
 *   (cross-faded smoothly with tuning signal strength so tuning feels physical and real).
 * - Synthesizes authentic FM hiss, AM static/crackle, AM/LW carrier heterodyne whistles,
 *   50Hz mains valve hum, and tactile mechanical knob clicks in Web Audio API.
 * - Seamlessly falls back to procedural vintage broadcasts on GRAM phono mode or if a
 *   specific live stream is temporarily offline.
 */
export class VintageRadioAudioEngine {
  private ctx: AudioContext | null = null;
  private isUnlocked = false;

  // Live HTML5 media stream element (detached <video> supports MP3/AAC plus audio-only & muxed HLS/MPEG-TS via hls.js)
  private streamAudio: HTMLMediaElement | null = null;
  private hls: Hls | null = null;
  private activeStreamUrl = '';
  private activeSourceId = '';
  private retriedViaRelay = false;
  private streamStatus: LiveStreamStatus = 'idle';
  private streamConnectTimer: number | null = null;
  private onStreamStatusChange: ((status: LiveStreamStatus) => void) | null = null;

  // Master & DSP nodes
  private masterGain: GainNode | null = null;
  private warmupGain: GainNode | null = null;
  private toneFilter: BiquadFilterNode | null = null;
  private cabinetFilter: BiquadFilterNode | null = null;

  // Noise & Radio Carrier nodes
  private staticGain: GainNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private crackleGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private heterodyneOsc: OscillatorNode | null = null;
  private heterodyneGain: GainNode | null = null;

  // Procedural fallback / Gramophone bus
  private programBus: GainNode | null = null;
  private programScheduler: number | null = null;
  private stepIndex = 0;

  // Live state mirrors
  private powered = true;
  private volume = 0.62;
  private tone = 0.58;
  private reception: TuningReception | null = null;
  private warmupLevel = 1;

  public setStatusListener(cb: (status: LiveStreamStatus) => void): void {
    this.onStreamStatusChange = cb;
  }

  private setStreamStatus(next: LiveStreamStatus): void {
    if (this.streamStatus !== next) {
      this.streamStatus = next;
      this.onStreamStatusChange?.(next);
    }
  }

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
      this.startProgramLoop();
    }

    if (!this.streamAudio) {
      const audio = document.createElement('video');
      audio.preload = 'none';
      audio.playsInline = true;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.setAttribute('referrerpolicy', 'no-referrer');
      audio.addEventListener('playing', () => {
        this.clearConnectTimer();
        if (this.activeStreamUrl) {
          this.setStreamStatus('playing');
          this.applyState();
        }
      });
      audio.addEventListener('timeupdate', () => {
        if (
          this.activeStreamUrl &&
          this.streamStatus === 'loading' &&
          !audio.paused &&
          audio.currentTime > 0
        ) {
          this.clearConnectTimer();
          this.setStreamStatus('playing');
          this.applyState();
        }
      });
      audio.addEventListener('waiting', () => {
        if (this.activeStreamUrl && this.powered && this.streamStatus !== 'fallback') {
          this.setStreamStatus('loading');
        }
      });
      audio.addEventListener('error', () => {
        // When hls.js owns the media element, let Hls.Events.ERROR manage recovery & fallback
        if (this.hls || !this.activeStreamUrl || isHlsStreamUrl(this.activeStreamUrl)) {
          return;
        }
        this.clearConnectTimer();
        if (this.tryRelayFallback(this.activeStreamUrl, this.activeSourceId)) {
          return;
        }
        this.setStreamStatus('fallback');
        this.applyState();
      });
      this.streamAudio = audio;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.isUnlocked = true;
    this.syncLiveStream();
    if (this.streamAudio && this.activeStreamUrl && this.powered && this.streamAudio.paused) {
      const resumePlay = this.streamAudio.play();
      if (resumePlay && typeof resumePlay.catch === 'function') {
        resumePlay.catch(() => {
          // Will play once stream buffers
        });
      }
    }
    this.applyState();
    return true;
  }

  public getIsUnlocked(): boolean {
    return this.isUnlocked && this.ctx !== null && this.ctx.state === 'running';
  }

  private buildGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0;

    this.warmupGain = ctx.createGain();
    this.warmupGain.gain.value = this.powered ? 1 : 0;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 155;
    highpass.Q.value = 0.8;

    this.cabinetFilter = ctx.createBiquadFilter();
    this.cabinetFilter.type = 'peaking';
    this.cabinetFilter.frequency.value = 880;
    this.cabinetFilter.Q.value = 1.1;
    this.cabinetFilter.gain.value = 3.2;

    this.toneFilter = ctx.createBiquadFilter();
    this.toneFilter.type = 'lowpass';
    this.toneFilter.frequency.value = 2600;
    this.toneFilter.Q.value = 0.7;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createTubeCurve(256);
    shaper.oversample = '2x';

    this.programBus = ctx.createGain();
    this.programBus.gain.value = 0;

    this.programBus.connect(highpass);
    highpass.connect(this.cabinetFilter);
    this.cabinetFilter.connect(this.toneFilter);
    this.toneFilter.connect(shaper);
    shaper.connect(this.warmupGain);
    this.warmupGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // 1. Continuous Radio Static Buffer
    const noiseBuffer = this.createStaticBuffer(ctx, 3);
    const staticSource = ctx.createBufferSource();
    staticSource.buffer = noiseBuffer;
    staticSource.loop = true;

    this.staticFilter = ctx.createBiquadFilter();
    this.staticFilter.type = 'bandpass';
    this.staticFilter.frequency.value = 1800;
    this.staticFilter.Q.value = 0.65;

    this.staticGain = ctx.createGain();
    this.staticGain.gain.value = 0.08;

    staticSource.connect(this.staticFilter);
    this.staticFilter.connect(this.staticGain);
    this.staticGain.connect(highpass);
    staticSource.start();

    // 2. Vinyl / AM Atmospheric Crackle Buffer
    const crackleBuffer = this.createCrackleBuffer(ctx, 4);
    const crackleSource = ctx.createBufferSource();
    crackleSource.buffer = crackleBuffer;
    crackleSource.loop = true;

    this.crackleGain = ctx.createGain();
    this.crackleGain.gain.value = 0.04;
    crackleSource.connect(this.crackleGain);
    this.crackleGain.connect(highpass);
    crackleSource.start();

    // 3. Subtle 50Hz British Mains Valve Hum
    const humOsc = ctx.createOscillator();
    humOsc.type = 'sine';
    humOsc.frequency.value = 50;
    const humHarmonic = ctx.createOscillator();
    humHarmonic.type = 'triangle';
    humHarmonic.frequency.value = 100;

    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0.01;

    humOsc.connect(this.humGain);
    humHarmonic.connect(this.humGain);
    this.humGain.connect(this.warmupGain);
    humOsc.start();
    humHarmonic.start();

    // 4. AM/LW Carrier Heterodyne Whistle Oscillator
    this.heterodyneOsc = ctx.createOscillator();
    this.heterodyneOsc.type = 'sine';
    this.heterodyneOsc.frequency.value = 900;
    this.heterodyneGain = ctx.createGain();
    this.heterodyneGain.gain.value = 0;

    this.heterodyneOsc.connect(this.heterodyneGain);
    this.heterodyneGain.connect(highpass);
    this.heterodyneOsc.start();
  }

  private createTubeCurve(samples: number): Float32Array<ArrayBuffer> {
    const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 1.45) * 0.92;
    }
    return curve;
  }

  private createStaticBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
    }
    return buffer;
  }

  private createCrackleBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const r = Math.random();
      if (r > 0.9992) {
        data[i] = (Math.random() * 2 - 1) * 0.75;
      } else if (r > 0.996) {
        data[i] = (Math.random() * 2 - 1) * 0.16;
      } else {
        data[i] = 0;
      }
    }
    return buffer;
  }

  public playMechanicalClick(kind: 'power' | 'band' | 'detent'): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.value = kind === 'power' ? 680 : kind === 'band' ? 1150 : 1900;
    filter.Q.value = 2.4;

    osc.type = 'triangle';
    const startFreq = kind === 'power' ? 210 : kind === 'band' ? 320 : 480;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + (kind === 'power' ? 0.045 : 0.028));

    const amp = kind === 'power' ? 0.24 : kind === 'band' ? 0.16 : 0.07;
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'power' ? 0.055 : 0.032));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  public updateState(params: {
    powered: boolean;
    volume: number;
    tone: number;
    reception: TuningReception;
    warmupLevel: number;
  }): void {
    this.powered = params.powered;
    this.volume = params.volume;
    this.tone = params.tone;
    this.reception = params.reception;
    this.warmupLevel = params.warmupLevel;
    this.syncLiveStream();
    this.applyState();
  }

  private clearConnectTimer(): void {
    if (this.streamConnectTimer !== null) {
      window.clearTimeout(this.streamConnectTimer);
      this.streamConnectTimer = null;
    }
  }

  private destroyHls(): void {
    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // Ignore teardown errors
      }
      this.hls = null;
    }
  }

  /** Immediately halts any playing live stream and silences output (used when switching radios). */
  public stopBroadcast(): void {
    this.clearConnectTimer();
    this.destroyHls();
    this.powered = false;
    this.warmupLevel = 0;
    this.activeStreamUrl = '';
    this.activeSourceId = '';
    this.retriedViaRelay = false;
    if (this.streamAudio) {
      try {
        this.streamAudio.volume = 0;
        this.streamAudio.pause();
        this.streamAudio.removeAttribute('src');
        this.streamAudio.load();
      } catch {
        // Ignore media reset errors
      }
    }
    this.setStreamStatus('idle');
    if (this.ctx && this.masterGain && this.warmupGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.015);
      this.warmupGain.gain.cancelScheduledValues(now);
      this.warmupGain.gain.setTargetAtTime(0, now, 0.015);
    }
  }

  /**
   * If direct browser playback of an external HTTPS stream fails or stalls (e.g. ISP/ad-blocker
   * blocking zeno.fm/surfernetwork redirects), retry once through our allowlisted same-origin relay.
   */
  private tryRelayFallback(expectedUrl: string, sourceId: string): boolean {
    if (
      !this.streamAudio ||
      this.retriedViaRelay ||
      !sourceId ||
      expectedUrl.startsWith('/api/') ||
      isHlsStreamUrl(expectedUrl) ||
      !this.powered ||
      this.activeStreamUrl !== expectedUrl
    ) {
      return false;
    }
    this.retriedViaRelay = true;
    this.clearConnectTimer();
    this.destroyHls();
    this.setStreamStatus('loading');
    const relayUrl = `/api/radio/relay/${encodeURIComponent(sourceId)}`;
    this.streamAudio.src = relayUrl;
    this.streamConnectTimer = window.setTimeout(() => {
      this.streamConnectTimer = null;
      if (this.activeStreamUrl === expectedUrl && this.streamStatus === 'loading') {
        this.setStreamStatus('fallback');
        this.applyState();
      }
    }, 9500);
    const retryPromise = this.streamAudio.play();
    if (retryPromise && typeof retryPromise.catch === 'function') {
      retryPromise.catch(() => {
        this.clearConnectTimer();
        if (this.activeStreamUrl === expectedUrl) {
          this.setStreamStatus('fallback');
          this.applyState();
        }
      });
    }
    return true;
  }

  private syncLiveStream(): void {
    if (!this.streamAudio || !this.isUnlocked) return;

    const lockedStation = this.reception?.lockedStation;
    const signal = this.reception?.signalStrength ?? 0;
    const desiredUrl =
      this.powered && lockedStation?.streamUrl && signal >= 0.35
        ? lockedStation.streamUrl
        : '';
    const desiredSourceId = lockedStation?.sourceId || '';

    if (desiredUrl !== this.activeStreamUrl) {
      this.clearConnectTimer();
      this.destroyHls();
      this.activeStreamUrl = desiredUrl;
      this.activeSourceId = desiredSourceId;
      this.retriedViaRelay = false;
      if (!desiredUrl) {
        this.streamAudio.pause();
        this.streamAudio.removeAttribute('src');
        this.streamAudio.load();
        this.setStreamStatus('idle');
      } else {
        this.setStreamStatus('loading');
        this.streamAudio.volume = 0;

        if (isHlsStreamUrl(desiredUrl) && Hls.isSupported()) {
          // Cleanly reset any previous direct MP3 source before attaching MSE
          try {
            this.streamAudio.pause();
            this.streamAudio.removeAttribute('src');
          } catch {
            // Ignore reset errors
          }
          // Play HLS live broadcasts (Akashvani / AIR, Vividh Bharati, BBC Radio 1/2/4, etc.) via hls.js
          // enableWorker: false avoids blob-worker CSP/iframe restrictions; liveSyncDurationCount: 1 locks immediately onto 3-segment live playlists.
          const hls = new Hls({
            enableWorker: false,
            lowLatencyMode: false,
            liveSyncDurationCount: 1,
            liveMaxLatencyDurationCount: 4,
            maxBufferLength: 30,
            backBufferLength: 20,
            manifestLoadingTimeOut: 12000,
            levelLoadingTimeOut: 12000,
            fragLoadingTimeOut: 15000,
          });
          this.hls = hls;
          let networkRecoveries = 0;
          let mediaRecoveries = 0;

          const tryPlayHls = () => {
            if (this.activeStreamUrl !== desiredUrl || this.hls !== hls || !this.streamAudio) {
              return;
            }
            if (!this.streamAudio.paused) return;
            const p = this.streamAudio.play();
            if (p && typeof p.catch === 'function') {
              p.catch((err: unknown) => {
                const name = (err as { name?: string })?.name;
                // Ignore transient AbortError or autoplay NotAllowedError (next gesture unlocks audio)
                if (name === 'AbortError' || name === 'NotAllowedError') return;
                if (this.activeStreamUrl === desiredUrl && this.hls === hls) {
                  this.clearConnectTimer();
                  this.destroyHls();
                  this.setStreamStatus('fallback');
                  this.applyState();
                }
              });
            }
          };

          this.streamConnectTimer = window.setTimeout(() => {
            this.streamConnectTimer = null;
            if (this.activeStreamUrl === desiredUrl && this.hls === hls && this.streamStatus === 'loading') {
              this.destroyHls();
              this.setStreamStatus('fallback');
              this.applyState();
            }
          }, 16000);

          hls.on(Hls.Events.MEDIA_ATTACHED, () => {
            if (this.activeStreamUrl === desiredUrl && this.hls === hls) {
              hls.loadSource(desiredUrl);
            }
          });
          hls.on(Hls.Events.MANIFEST_PARSED, tryPlayHls);
          hls.on(Hls.Events.FRAG_BUFFERED, tryPlayHls);
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (!data.fatal || this.activeStreamUrl !== desiredUrl || this.hls !== hls) return;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRecoveries < 2) {
              networkRecoveries += 1;
              hls.startLoad();
              return;
            }
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveries < 2) {
              mediaRecoveries += 1;
              hls.recoverMediaError();
              return;
            }
            this.clearConnectTimer();
            this.destroyHls();
            this.setStreamStatus('fallback');
            this.applyState();
          });
          hls.attachMedia(this.streamAudio);
        } else {
          this.streamAudio.src = desiredUrl;
          // Watchdog: if direct stream stalls >5.5s, retry via allowlisted server relay before analog fallback
          this.streamConnectTimer = window.setTimeout(() => {
            this.streamConnectTimer = null;
            if (this.activeStreamUrl === desiredUrl && this.streamStatus === 'loading') {
              if (!this.tryRelayFallback(desiredUrl, desiredSourceId)) {
                this.setStreamStatus('fallback');
                this.applyState();
              }
            }
          }, 5500);
          const playPromise = this.streamAudio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((err: unknown) => {
              const name = (err as { name?: string })?.name;
              if (name === 'AbortError' || name === 'NotAllowedError') return;
              this.clearConnectTimer();
              if (this.activeStreamUrl === desiredUrl) {
                if (!this.tryRelayFallback(desiredUrl, desiredSourceId)) {
                  this.setStreamStatus('fallback');
                  this.applyState();
                }
              }
            });
          }
        }
      }
    }

    // Smoothly control live stream playback volume by tuning lock & master volume
    if (this.activeStreamUrl) {
      const targetStreamVol = this.powered
        ? Math.max(0, Math.min(1, Math.pow(this.volume, 1.25) * Math.pow(signal, 1.15) * this.warmupLevel))
        : 0;
      this.streamAudio.volume = targetStreamVol;
    }
  }

  private applyState(): void {
    if (!this.ctx || !this.masterGain || !this.warmupGain || !this.toneFilter) return;
    const now = this.ctx.currentTime;

    const targetVol = this.powered ? Math.pow(this.volume, 1.45) * 0.48 : 0;
    this.masterGain.gain.setTargetAtTime(targetVol, now, 0.04);
    this.warmupGain.gain.setTargetAtTime(this.powered ? this.warmupLevel : 0, now, 0.08);

    const cutoff = 650 * Math.pow(5600 / 650, this.tone);
    this.toneFilter.frequency.setTargetAtTime(cutoff, now, 0.04);

    if (!this.reception) return;
    const { band, signalStrength, heterodyneHz, lockedStation } = this.reception;

    // When a real live HTTPS stream is actively playing (or loading), mute procedural synth program
    const livePlaying = Boolean(lockedStation?.streamUrl) && this.streamStatus === 'playing';
    const liveLoading = Boolean(lockedStation?.streamUrl) && this.streamStatus === 'loading';
    const useProceduralProgram = !livePlaying && !liveLoading;

    if (this.staticGain && this.staticFilter && this.crackleGain && this.programBus) {
      if (band === 'GRAM') {
        this.staticGain.gain.setTargetAtTime(0.012, now, 0.06);
        this.staticFilter.frequency.setTargetAtTime(1100, now, 0.06);
        this.crackleGain.gain.setTargetAtTime(0.14, now, 0.06);
        this.programBus.gain.setTargetAtTime(0.85, now, 0.06);
      } else if (band === 'VHF') {
        const hiss = liveLoading
          ? 0.08
          : Math.pow(1 - signalStrength, 1.35) * 0.24 + (livePlaying ? 0.004 : 0.01);
        this.staticGain.gain.setTargetAtTime(hiss, now, 0.05);
        this.staticFilter.frequency.setTargetAtTime(2400, now, 0.05);
        this.crackleGain.gain.setTargetAtTime(0.008, now, 0.05);
        this.programBus.gain.setTargetAtTime(
          useProceduralProgram ? Math.pow(signalStrength, 1.2) * 0.85 : 0,
          now,
          0.06,
        );
      } else if (band === 'SW') {
        const swStatic = liveLoading
          ? 0.1
          : (1 - signalStrength * 0.84) * 0.24 + (livePlaying ? 0.014 : 0);
        this.staticGain.gain.setTargetAtTime(swStatic, now, 0.05);
        this.staticFilter.frequency.setTargetAtTime(1880, now, 0.05);
        this.crackleGain.gain.setTargetAtTime(
          (livePlaying ? 0.036 : 0.085) + (1 - signalStrength) * 0.16,
          now,
          0.05,
        );
        this.programBus.gain.setTargetAtTime(
          useProceduralProgram ? Math.pow(signalStrength, 1.1) * 0.78 : 0,
          now,
          0.06,
        );
      } else {
        const amStatic = liveLoading
          ? 0.09
          : (1 - signalStrength * 0.86) * 0.22 + (livePlaying ? 0.012 : 0);
        this.staticGain.gain.setTargetAtTime(amStatic, now, 0.05);
        this.staticFilter.frequency.setTargetAtTime(band === 'LONG' ? 1150 : 1500, now, 0.05);
        this.crackleGain.gain.setTargetAtTime(
          (livePlaying ? 0.03 : 0.07) + (1 - signalStrength) * 0.14,
          now,
          0.05,
        );
        this.programBus.gain.setTargetAtTime(
          useProceduralProgram ? Math.pow(signalStrength, 1.1) * 0.8 : 0,
          now,
          0.06,
        );
      }
    }

    if (this.heterodyneOsc && this.heterodyneGain) {
      if (heterodyneHz > 0 && this.powered) {
        this.heterodyneOsc.frequency.setTargetAtTime(heterodyneHz, now, 0.03);
        const whistleAmp = Math.sin(signalStrength * Math.PI) * 0.042;
        this.heterodyneGain.gain.setTargetAtTime(whistleAmp, now, 0.04);
      } else {
        this.heterodyneGain.gain.setTargetAtTime(0, now, 0.04);
      }
    }
  }

  private startProgramLoop(): void {
    if (this.programScheduler !== null) return;
    this.programScheduler = window.setInterval(() => {
      if (!this.ctx || !this.programBus || !this.powered || this.ctx.state !== 'running') return;
      if (!this.reception || !this.reception.lockedStation || this.reception.signalStrength < 0.15) {
        return;
      }
      // Skip synthesizing notes whenever a real live stream is active or connecting
      if (
        this.reception.lockedStation.streamUrl &&
        (this.streamStatus === 'playing' || this.streamStatus === 'loading')
      ) {
        return;
      }
      this.triggerProgramStep(
        this.reception.lockedStation.programStyle,
        this.reception.band,
        this.stepIndex,
      );
      this.stepIndex = (this.stepIndex + 1) % 32;
    }, 380);
  }

  private triggerProgramStep(style: StationProgramStyle, band: WavebandId, step: number): void {
    if (!this.ctx || !this.programBus) return;
    const now = this.ctx.currentTime;
    const slightDrift =
      band === 'MED' || band === 'LONG' || band === 'SW'
        ? 1 + Math.sin(step * (band === 'SW' ? 0.62 : 0.45)) * (band === 'SW' ? 0.0038 : 0.0025)
        : 1;

    const playNote = (
      freq: number,
      dur: number,
      type: OscillatorType,
      amp: number,
      attack = 0.025,
      delay = 0,
    ) => {
      if (!this.ctx || !this.programBus) return;
      const t = now + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * slightDrift, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(this.programBus);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    switch (style) {
      case 'jazz_ballad': {
        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [293.66, 349.23, 440.0, 523.25],
          [196.0, 246.94, 293.66, 349.23],
        ];
        const chord = chords[Math.floor(step / 8) % chords.length];
        if (step % 4 === 0) {
          chord.forEach((f, idx) => playNote(f, 1.35, 'triangle', 0.075, 0.05, idx * 0.02));
        }
        const bassNotes = [130.81, 146.83, 164.81, 196.0, 110.0, 130.81, 146.83, 164.81];
        if (step % 2 === 0) {
          playNote(bassNotes[step % bassNotes.length], 0.55, 'sine', 0.14, 0.015);
        }
        const melody = [523.25, 0, 493.88, 440.0, 392.0, 0, 329.63, 392.0];
        const m = melody[step % melody.length];
        if (m > 0 && step % 2 === 1) {
          playNote(m, 0.72, 'sine', 0.07, 0.04);
        }
        break;
      }

      case 'dance_band': {
        const roots = [174.61, 220.0, 233.08, 261.63];
        const r = roots[Math.floor(step / 4) % roots.length];
        if (step % 2 === 0) {
          playNote(r * 0.5, 0.34, 'triangle', 0.14, 0.01);
        }
        if (step % 4 === 1 || step % 4 === 3) {
          playNote(r * 2, 0.28, 'sawtooth', 0.032, 0.015);
          playNote(r * 2.5, 0.28, 'triangle', 0.05, 0.015);
          playNote(r * 3, 0.26, 'sine', 0.04, 0.015);
        }
        break;
      }

      case 'chamber_classical': {
        const arp = [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 329.63];
        playNote(arp[step % arp.length], 0.65, 'triangle', 0.08, 0.012);
        if (step % 8 === 0) {
          const cello = [146.83, 174.61, 130.81, 164.81][Math.floor(step / 8) % 4];
          playNote(cello, 2.4, 'sawtooth', 0.036, 0.22);
        }
        break;
      }

      case 'home_service': {
        if (step >= 26 && step <= 31) {
          const isFinalPip = step === 31;
          playNote(1000, isFinalPip ? 0.52 : 0.11, 'sine', 0.095, 0.005);
        } else {
          const pads = [
            [196.0, 246.94, 293.66],
            [164.81, 196.0, 246.94],
            [174.61, 220.0, 261.63],
            [146.83, 196.0, 246.94],
          ];
          if (step % 4 === 0) {
            const p = pads[Math.floor(step / 4) % pads.length];
            p.forEach((f) => playNote(f, 1.5, 'triangle', 0.065, 0.18));
          }
          if (step % 2 === 0) {
            const chime = [392.0, 440.0, 493.88, 587.33][step % 4];
            playNote(chime, 0.5, 'sine', 0.055, 0.02);
          }
        }
        break;
      }

      case 'skiffle_pop': {
        const riff = [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 220.0, 196.0];
        playNote(riff[step % riff.length], 0.3, 'sawtooth', 0.036, 0.01);
        playNote(riff[step % riff.length] * 2, 0.24, 'triangle', 0.048, 0.01);
        if (step % 2 === 0) {
          playNote(110.0, 0.22, 'sine', 0.13, 0.01);
        }
        break;
      }

      case 'continental_waltz': {
        const beat = step % 3;
        const bar = Math.floor(step / 3) % 4;
        const basses = [196.0, 146.83, 164.81, 130.81];
        const b = basses[bar];
        if (beat === 0) {
          playNote(b, 0.42, 'triangle', 0.12, 0.02);
        } else {
          playNote(b * 2, 0.3, 'sawtooth', 0.028, 0.02);
          playNote(b * 2.5, 0.3, 'triangle', 0.05, 0.02);
        }
        break;
      }

      case 'chanson_paris': {
        const notes = [329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 329.63];
        if (step % 2 === 0) {
          playNote(notes[(step / 2) % notes.length], 0.72, 'triangle', 0.08, 0.04);
        }
        if (step % 6 === 0) {
          playNote(164.81, 1.9, 'sawtooth', 0.025, 0.15);
          playNote(246.94, 1.9, 'triangle', 0.055, 0.15);
        }
        break;
      }

      case 'nordic_maritime': {
        const scale = [261.63, 293.66, 349.23, 392.0, 440.0, 392.0, 349.23, 293.66];
        if (step % 3 === 0) {
          playNote(scale[(step / 3) % scale.length], 1.1, 'sine', 0.085, 0.04);
        }
        if (step % 8 === 2) {
          playNote(660, 0.16, 'sine', 0.05, 0.008);
          playNote(660, 0.16, 'sine', 0.05, 0.008, 0.22);
        }
        break;
      }
    }
  }

  public dispose(): void {
    this.clearConnectTimer();
    this.destroyHls();
    if (this.programScheduler !== null) {
      window.clearInterval(this.programScheduler);
      this.programScheduler = null;
    }
    if (this.streamAudio) {
      this.streamAudio.pause();
      this.streamAudio.removeAttribute('src');
      this.streamAudio.load();
      this.streamAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
