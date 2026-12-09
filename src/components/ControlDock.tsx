import {
  ChevronDown,
  ChevronUp,
  LocateFixed,
  Power,
  Radio,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LiveStreamStatus } from '../radio/audioEngine';
import { KnobControlId } from '../radio/buildRadioModel';
import {
  getStationsForBand,
  RadioStation,
  SUPPORTED_COUNTRIES,
  TuningReception,
  WAVEBANDS,
  WavebandId,
} from '../radio/stations';
import {
  CameraPresetId,
  MODEL_BAND_LABELS,
  MODEL_SUPPORTED_BANDS,
  RadioModelId,
} from './RadioViewport';

export interface ControlDockProps {
  radioModel: RadioModelId;
  powered: boolean;
  audioUnlocked: boolean;
  band: WavebandId;
  dialPosition: number;
  volume: number;
  tone: number;
  backOpen: boolean;
  stations: RadioStation[];
  reception: TuningReception;
  streamStatus: LiveStreamStatus;
  countryCode: string;
  locationLabel: string;
  loadingStations: boolean;
  locating: boolean;
  locationError: string | null;
  cameraPreset: CameraPresetId;
  dockOpen: boolean;
  hoveredKnob: KnobControlId | null;
  onSelectRadioModel: (model: RadioModelId) => void;
  onRandomRadioModel: () => void;
  onToggleBackOpen: () => void;
  onTogglePower: () => void;
  onSelectBand: (band: WavebandId) => void;
  onSetDialPosition: (pos: number) => void;
  onSelectStation: (station: RadioStation) => void;
  onSetVolume: (vol: number) => void;
  onSetTone: (tone: number) => void;
  onSelectCountry: (code: string) => void;
  onDetectLocation: () => void;
  onSelectCamera: (preset: CameraPresetId) => void;
  onToggleDock: () => void;
  onEnableAudio: () => void;
}

const MODEL_DISPLAY_NAMES: Record<RadioModelId, string> = {
  crf230: 'Sony CRF-230 World Zone',
  skybaby: 'Ever Ready Sky Baby',
  pt378: 'Ekco Vanity PT378',
  a34: 'Murphy Type A34',
  rsz50: 'Diora AGA RSZ-50',
  v57: 'Ekco U319',
};

const RADIO_SWITCHER_OPTIONS: Array<{ id: RadioModelId; label: string }> = [
  { id: 'crf230', label: 'CRF-230' },
  { id: 'skybaby', label: 'Sky Baby' },
  { id: 'pt378', label: 'PT378' },
  { id: 'rsz50', label: 'RSZ-50' },
  { id: 'v57', label: 'U319' },
];

const CAMERA_OPTIONS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'hero', label: '3/4 Hero' },
  { id: 'dial', label: 'Dial Close-Up' },
  { id: 'front', label: 'Front' },
  { id: 'rear', label: 'Rear Interior' },
];

const KNOB_HINTS_BY_MODEL: Record<RadioModelId, Record<KnobControlId, string>> = {
  crf230: {
    tuning: 'Flywheel Tuning Knobs · Drag or scroll to glide frequency drums',
    waveband: 'Cream Band Pushbuttons / Side SW Crank · Click or drag to switch band',
    volume: 'VOLUME Rotary Knob · Drag or scroll to adjust volume',
    tone: 'TREBLE Rotary Knob · Drag or scroll for warm to bright tone',
  },
  skybaby: {
    tuning: 'Upper-Right TUNE Thumbwheel · Drag or scroll to tune',
    waveband: 'Round Pewter-Center Dial · Click or drag to switch band',
    volume: 'Upper-Left VOL Thumbwheel · Drag or scroll to adjust volume',
    tone: 'Tone Control · Adjust in control dock below',
  },
  pt378: {
    tuning: 'Circular Tuning Wheel · Drag or scroll to rotate scale',
    waveband: 'Right-Flank Slide Switch · Click or drag between bands',
    volume: 'Right-Flank Thumbwheel · Drag or scroll to adjust volume',
    tone: 'Tone Control · Adjust in control dock below',
  },
  a34: {
    tuning: 'Upper-Right Slanted Knob · Drag or scroll to spin Tuning Drum',
    waveband: 'Lower Right Scalloped Knob · Click or drag to switch band',
    volume: 'Lower Left Scalloped Knob · Drag or scroll to adjust volume',
    tone: 'Lower Center Scalloped Knob · Drag or scroll for warm to bright tone',
  },
  rsz50: {
    tuning: 'Right Spinner Knob · Drag or scroll to tune',
    waveband: 'Inner Right Lever · Click or drag to switch band',
    volume: 'Left Checkered Knob · Drag or scroll to adjust volume',
    tone: 'Inner Left Lever · Drag or scroll for warm to bright tone',
  },
  v57: {
    tuning: 'Outer Tuning Ring · Drag or scroll to tune',
    waveband: 'Inner Waveband Lever · Click or drag to switch band',
    volume: 'Inner Volume Knob · Drag or scroll to adjust volume',
    tone: 'Outer Tone Ring · Drag or scroll for warm to bright tone',
  },
};

/** Compact VintageRadio tri-bar wordmark motif inspired by the brand reference */
function TriBarSignalMark() {
  return (
    <span className="inline-flex flex-col gap-[1.5px] shrink-0" aria-hidden="true">
      <span className="block w-2 h-[2px] rounded-[0.5px] bg-[#E31E24]" />
      <span className="block w-2 h-[2px] rounded-[0.5px] bg-[#1FA83D]" />
      <span className="block w-2 h-[2px] rounded-[0.5px] bg-[#1A6FD1]" />
    </span>
  );
}

export function ControlDock({
  radioModel,
  powered,
  audioUnlocked,
  band,
  dialPosition,
  volume,
  tone,
  backOpen,
  stations,
  reception,
  streamStatus,
  countryCode,
  locationLabel,
  loadingStations,
  locating,
  locationError,
  cameraPreset,
  dockOpen,
  hoveredKnob,
  onSelectRadioModel,
  onRandomRadioModel,
  onToggleBackOpen,
  onTogglePower,
  onSelectBand,
  onSetDialPosition,
  onSelectStation,
  onSetVolume,
  onSetTone,
  onSelectCountry,
  onDetectLocation,
  onSelectCamera,
  onToggleDock,
  onEnableAudio,
}: ControlDockProps) {
  const bandStations = getStationsForBand(band, stations);
  const signalPct = powered ? Math.round(reception.signalStrength * 100) : 0;

  const streamLabel = !powered
    ? 'Standby'
    : !audioUnlocked
      ? 'Click Enable Sound to listen'
      : band === 'GRAM'
        ? 'Phono Vinyl'
        : reception.isLocked && reception.lockedStation?.streamUrl
          ? streamStatus === 'playing'
            ? 'Live Broadcast'
            : streamStatus === 'loading'
              ? 'Connecting stream...'
              : 'Analog Fallback'
          : 'Inter-station static';

  const activeStationLabel = !powered
    ? 'Standby · Press Power On or pick a station'
    : loadingStations
      ? 'Scanning stations...'
      : reception.isLocked && reception.lockedStation
        ? `${reception.lockedStation.name} · ${streamLabel}`
        : `${WAVEBANDS[band].label} · ${streamLabel}`;

  return (
    <>
      {/* Collapsible Unified Bottom Control Dock styled in the VintageRadio SONGS warm-ivory & RGB palette */}
      <div className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2 w-[min(980px,95vw)] flex flex-col items-center pointer-events-none font-display">
        {/* Contextual hover whisper positioned at bottom center only when hovering a 3D knob */}
        {hoveredKnob && (
          <div className="mb-1.5 text-center text-xs font-medium text-[#1D1D1F] bg-[#FAF8F3]/95 border border-[#DDD7C9] shadow-md px-3 py-1 rounded-md">
            {KNOB_HINTS_BY_MODEL[radioModel][hoveredKnob]}
          </div>
        )}

        {/* Collapse / Expand Handle */}
        <div className="pointer-events-auto mb-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleDock}
            aria-expanded={dockOpen}
            aria-label={dockOpen ? 'Hide Controls' : 'Show Controls'}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium text-[#1D1D1F] bg-[#FAF8F3]/96 hover:bg-[#FFFFFF] border border-[#DDD7C9] shadow-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1A6FD1]"
          >
            <TriBarSignalMark />
            <span className="tracking-tight font-medium">VintageRadio</span>
            <span aria-hidden="true" className="text-[#C4BDB0]">·</span>
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-[#5C5852]" aria-hidden="true" />
                <span className="text-[#5C5852]">Hide Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#5C5852]" aria-hidden="true" />
                <span className="text-[#5C5852]">Show Controls</span>
              </>
            )}
          </button>
        </div>

        {/* Main Warm-Ivory Control Dock */}
        <section
          aria-label="Radio Controls"
          className={`pointer-events-auto w-full rounded-xl bg-[#FAF8F3]/96 backdrop-blur-md border border-[#DFD9CC] shadow-[0_14px_38px_rgba(0,0,0,0.36)] transition-all duration-200 ease-out overflow-hidden ${
            dockOpen
              ? 'opacity-100 translate-y-0 max-h-[390px] p-3.5 sm:p-4'
              : 'opacity-0 translate-y-6 max-h-0 p-0 border-0 pointer-events-none'
          }`}
        >
          <div className="space-y-3">
            {/* Row 1: Power + Sound + Waveband Selector + Precision Tuning Slider */}
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onTogglePower}
                  aria-pressed={powered}
                  aria-label={powered ? 'Turn Radio Off' : 'Turn Radio On'}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                    powered
                      ? 'bg-[#E31E24] text-white border-[#C8181D] hover:bg-[#CF1A20]'
                      : 'bg-[#F1EDE4] text-[#3B3834] border-[#DDD7C9] hover:bg-[#E8E3D8]'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{powered ? 'Power On' : 'Power Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={onEnableAudio}
                  aria-label={audioUnlocked ? 'Sound Active' : 'Enable Sound'}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                    audioUnlocked
                      ? 'bg-[#FFFFFF] text-[#1D1D1F] border-[#1FA83D]/55 hover:bg-[#F5FBF6]'
                      : 'bg-[#F1EDE4] text-[#1D1D1F] border-[#1A6FD1]/50 hover:bg-[#FFFFFF]'
                  }`}
                >
                  {audioUnlocked ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#1FA83D]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-[#E31E24]" aria-hidden="true" />
                  )}
                  <span>{audioUnlocked ? 'Sound On' : 'Enable Sound'}</span>
                </button>
              </div>

              {/* Waveband Segmented Control (authentic to the active radio) */}
              <div
                role="group"
                aria-label="Waveband Selector"
                className="flex items-center gap-1 p-1 rounded-lg bg-[#EFEBE2] border border-[#E0DACD] shrink-0"
              >
                {MODEL_SUPPORTED_BANDS[radioModel].map((bId) => {
                  const active = band === bId;
                  const label = MODEL_BAND_LABELS[radioModel][bId] ?? bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      onClick={() => onSelectBand(bId)}
                      aria-pressed={active}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                        active
                          ? 'bg-[#1A6FD1] text-white shadow-xs'
                          : 'text-[#54504A] hover:text-[#1D1D1F] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Tuning Dial Slider + Live Station Readout + Signal Meter */}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#625E57] min-w-0">
                  <label
                    htmlFor="tuning-dial-slider"
                    className="font-medium text-[#1D1D1F] truncate min-w-0"
                    title={`${activeStationLabel} (${locationLabel})`}
                  >
                    {locationError ? locationError : activeStationLabel}
                  </label>
                  <div className="flex items-center gap-2 font-mono-tabular shrink-0">
                    <span className="font-semibold text-[#1A6FD1]">
                      {reception.formattedFrequency}
                    </span>
                    <span aria-hidden="true" className="text-[#C4BDB0]">·</span>
                    <span className="text-[#5C5852]">Signal {signalPct}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    id="tuning-dial-slider"
                    type="range"
                    min={0}
                    max={1000}
                    value={Math.round(dialPosition * 1000)}
                    disabled={band === 'GRAM'}
                    onChange={(e) => onSetDialPosition(Number(e.target.value) / 1000)}
                    aria-label="Tuning Dial Frequency"
                    className="vintage-slider flex-1 disabled:opacity-40"
                  />
                  <div
                    className="w-14 h-2 rounded-full bg-[#E8E3D8] border border-[#DBD4C6] overflow-hidden shrink-0"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-[#1FA83D] transition-all duration-100"
                      style={{ width: `${signalPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="h-px bg-[#E6E0D4]" />

            {/* Row 2: Location Selector + Local Available Stations for Current Band */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              {/* Region & Geolocation Selector */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onDetectLocation}
                  disabled={locating}
                  aria-label="Use My Location"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#FFFFFF] text-[#1D1D1F] border border-[#DDD7C9] hover:border-[#1A6FD1]/60 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1]"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-[#1A6FD1]" aria-hidden="true" />
                  <span>{locating ? 'Locating...' : 'My Location'}</span>
                </button>

                <select
                  aria-label="Broadcast Region"
                  value={countryCode}
                  onChange={(e) => onSelectCountry(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#FFFFFF] text-[#1D1D1F] border border-[#DDD7C9] hover:border-[#BDB6A6] focus-visible:outline-2 focus-visible:outline-[#1A6FD1]"
                >
                  {SUPPORTED_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-[#FAF8F3] text-[#1D1D1F]">
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Available Local Stations on Active Band */}
              <div className="station-strip-scroll flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0.5 flex-1 min-w-0">
                <Radio className="w-3.5 h-3.5 text-[#E31E24] shrink-0" aria-hidden="true" />
                {bandStations.map((st) => {
                  const isCurrent =
                    powered &&
                    reception.isLocked &&
                    reception.lockedStation?.id === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStation(st)}
                      title={`${st.name} · ${st.location}`}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                        isCurrent
                          ? 'bg-[#EAF3FD] text-[#1255A6] border-[#1A6FD1]/60'
                          : 'bg-[#FFFFFF] text-[#47433E] border-[#E0DACD] hover:text-[#1D1D1F] hover:border-[#BDB6A6]'
                      }`}
                    >
                      {st.dialLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[#E6E0D4]" />

            {/* Row 3: Volume, Tone, Radio Switcher (Bottom Center Slot) & Camera Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 w-20 sm:w-22">
                  <label
                    htmlFor="volume-slider"
                    className="text-[11px] font-medium text-[#5C5852] whitespace-nowrap shrink-0"
                  >
                    Vol
                  </label>
                  <input
                    id="volume-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(volume * 100)}
                    onChange={(e) => onSetVolume(Number(e.target.value) / 100)}
                    aria-label="Volume"
                    className="vintage-slider flex-1 min-w-0"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-20 sm:w-22">
                  <label
                    htmlFor="tone-slider"
                    className="text-[11px] font-medium text-[#5C5852] whitespace-nowrap shrink-0"
                  >
                    Tone
                  </label>
                  <input
                    id="tone-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(tone * 100)}
                    onChange={(e) => onSetTone(Number(e.target.value) / 100)}
                    aria-label="Tone"
                    className="vintage-slider flex-1 min-w-0"
                  />
                </div>
              </div>

              {/* Bottom Radio Model Switcher + Random Shuffle (fills bottom center row cleanly) */}
              <div
                role="group"
                aria-label="Radio Model Switcher"
                className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EFEBE2] border border-[#E0DACD]"
              >
                {RADIO_SWITCHER_OPTIONS.map((opt) => {
                  const active = radioModel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectRadioModel(opt.id)}
                      aria-pressed={active}
                      title={MODEL_DISPLAY_NAMES[opt.id]}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                        active
                          ? 'bg-[#1D1D1F] text-[#FAF8F3] shadow-xs'
                          : 'text-[#5C5852] hover:text-[#1D1D1F] hover:bg-[#FAF8F3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onRandomRadioModel}
                  aria-label={`Switch to random radio (currently ${MODEL_DISPLAY_NAMES[radioModel]})`}
                  title={`Random Radio · Now: ${MODEL_DISPLAY_NAMES[radioModel]}`}
                  data-testid="random-radio-button"
                  className="inline-flex items-center justify-center w-6 h-6 ml-0.5 rounded-md text-[#1A6FD1] bg-[#FFFFFF] hover:bg-[#EAF3FD] border border-[#DDD7C9] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1]"
                >
                  <Shuffle className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>

              {/* Rear Cover Toggle & Camera Presets */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(radioModel === 'crf230' ||
                  radioModel === 'skybaby' ||
                  radioModel === 'pt378' ||
                  radioModel === 'a34' ||
                  radioModel === 'rsz50') && (
                  <button
                    type="button"
                    onClick={onToggleBackOpen}
                    aria-pressed={backOpen}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                      backOpen
                        ? 'bg-[#1FA83D] text-white border-[#199134]'
                        : 'bg-[#FFFFFF] text-[#47433E] border-[#DDD7C9] hover:text-[#1D1D1F] hover:border-[#BDB6A6]'
                    }`}
                  >
                    {backOpen ? 'Close Back' : 'Open Back'}
                  </button>
                )}

                <div
                  role="group"
                  aria-label="Camera Views"
                  className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EFEBE2] border border-[#E0DACD]"
                >
                  {CAMERA_OPTIONS.map((cam) => {
                    const active = cameraPreset === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => onSelectCamera(cam.id)}
                        aria-pressed={active}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1A6FD1] ${
                          active
                            ? 'bg-[#FFFFFF] text-[#1D1D1F] shadow-xs'
                            : 'text-[#5C5852] hover:text-[#1D1D1F]'
                        }`}
                      >
                        {cam.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
