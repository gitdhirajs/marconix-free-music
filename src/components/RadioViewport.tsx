import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { A34Textures, createA34Textures } from '../radio/a34Textures';
import { buildA34Model } from '../radio/buildA34Model';
import { buildCrf230Model } from '../radio/buildCrf230Model';
import { buildPt378Model } from '../radio/buildPt378Model';
import { buildRadioModel, KnobControlId, RadioModelRig } from '../radio/buildRadioModel';
import { buildRsz50Model } from '../radio/buildRsz50Model';
import { buildSkyBabyModel } from '../radio/buildSkyBabyModel';
import { createCrf230Textures, Crf230Textures } from '../radio/crf230Textures';
import { createPt378Textures, Pt378Textures } from '../radio/pt378Textures';
import { createRsz50Textures, Rsz50Textures } from '../radio/rsz50Textures';
import { createSkyBabyTextures, SkyBabyTextures } from '../radio/skyBabyTextures';
import { createRadioTextures, RadioTextures } from '../radio/textures';
import { RadioStation, WAVEBANDS, WavebandId } from '../radio/stations';

export type CameraPresetId = 'hero' | 'dial' | 'front' | 'rear';
export type RadioModelId = 'crf230' | 'skybaby' | 'pt378' | 'a34' | 'rsz50' | 'v57';

/** Authentic wavebands physically supported by each vintage radio model. */
export const MODEL_SUPPORTED_BANDS: Record<RadioModelId, WavebandId[]> = {
  crf230: ['LONG', 'MED', 'SW', 'VHF'], // Sony CRF-230 World Zone (LW / MW / SW1–19 / FM)
  skybaby: ['LONG', 'MED'],             // Ever Ready Sky Baby (2-band LW / MW portable)
  pt378: ['LONG', 'MED'],               // Ekco Vanity PT378 (2-band LW / MW portable)
  a34: ['GRAM', 'LONG', 'MED', 'SW'],   // 1937 Murphy Type A34 (GRAM / LW / MW / SHORT)
  rsz50: ['GRAM', 'LONG', 'MED', 'SW'], // 1950 Diora AGA RSZ-50 (GRAM / LW-D / MW-Ś / SW-K)
  v57: ['GRAM', 'LONG', 'MED', 'VHF'],  // 1957 Ekco U319 (GRAM / LONG / MED / VHF)
};

/** Authentic waveband button labels matching each radio's physical faceplate markings. */
export const MODEL_BAND_LABELS: Record<RadioModelId, Partial<Record<WavebandId, string>>> = {
  crf230: { LONG: 'LW', MED: 'MW', SW: 'SW', VHF: 'FM' },
  skybaby: { LONG: 'LW', MED: 'MW' },
  pt378: { LONG: 'LW', MED: 'MW' },
  a34: { GRAM: 'GRAM', LONG: 'LONG', MED: 'MED', SW: 'SHORT' },
  rsz50: { GRAM: 'GRAM', LONG: 'LW (D)', MED: 'MW (Ś)', SW: 'SW (K)' },
  v57: { GRAM: 'GRAM', LONG: 'LONG', MED: 'MED', VHF: 'VHF' },
};

interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS_BY_MODEL: Record<RadioModelId, Record<CameraPresetId, CameraPreset>> = {
  crf230: {
    // Classic 3/4 left-front communications angle showcasing black Rexine, brushed-aluminum rails, carrying handle, 3 chrome whip aerials & left-flank pull-out SW selector
    hero: { pos: [-5.35, 3.05, 11.45], target: [0.0, 1.48, 0.0] },
    // Crisp close-up of the S-Unit meter, 3 orange-line frequency drums, 6 cream band buttons & 3 giant brushed-aluminum tuning flywheels cleanly above dock
    dial: { pos: [0.0, 1.32, 6.25], target: [0.0, 1.02, 0.92] },
    // Straight-on elevation matching BLOSM-876-20182 / 20183 with clean clearance for all 3 aerials & feet above dock
    front: { pos: [0.0, 2.05, 12.15], target: [0.0, 1.52, 0.0] },
    // Centered rear inspection view matching BLOSM-876-20188 (spec plate, binding posts & hinged upper battery hatch cleanly above dock)
    rear: { pos: [0.0, 2.25, -10.85], target: [0.0, 1.28, -0.22] },
  },
  skybaby: {
    // Classic 3/4 left-front modernist angle matching BLOSM-964-20181 (black pebble shell + white louvered face + red dial strip + silver nameplate)
    hero: { pos: [-4.15, 2.15, 7.55], target: [0.0, 0.78, 0.0] },
    // Crisp close-up of the upper crimson tuning strip, VOL/TUNE thumbwheels, and round pewter-center waveband knob
    dial: { pos: [0.0, 1.82, 4.95], target: [0.0, 1.32, 0.58] },
    // Straight-on elevation matching BLOSM-964-20182 with clean clearance above bottom dock
    front: { pos: [0.0, 1.36, 8.05], target: [0.0, 0.78, 0.0] },
    // Centered rear inspection view matching BLOSM-964-20183 (black lid + chrome coin screw) & BLOSM-964-20184 (open 1960s transistor chassis!)
    rear: { pos: [0.0, 1.36, -7.85], target: [0.0, 0.78, 0.0] },
  },
  pt378: {
    // Classic 3/4 right-front angle showcasing cherry-red bezel, cream piping, giant rotary dial, arched handle & right-flank controls (BLOSM-839-20184)
    hero: { pos: [4.35, 2.38, 7.55], target: [0.0, 1.04, 0.0] },
    // Close-up framing the entire giant circular clear-acrylic & coral-red tuning wheel + 12/6 o'clock brass pins cleanly above dock
    dial: { pos: [1.06, 1.38, 4.65], target: [1.06, 0.96, 0.68] },
    // Straight-on elevation with generous headroom above handle matching BLOSM-839-20182
    front: { pos: [0.0, 1.56, 8.25], target: [0.0, 1.05, 0.0] },
    // Centered rear inspection view with generous headroom matching BLOSM-839-20183 & BLOSM-839-20185
    rear: { pos: [0.0, 1.56, -8.15], target: [0.0, 1.05, 0.0] },
  },
  a34: {
    // Authentic 1937 3/4 chestnut-walnut slant-panel angle matching BLOSM-849-20181
    hero: { pos: [-4.35, 2.88, 9.65], target: [0.0, 1.14, 0.0] },
    // Perpendicular close-up framing the copper-brown Magic Eye pillar, rotating cream drum & Alphabetic Scale
    dial: { pos: [0.16, 3.15, 4.95], target: [0.16, 2.02, 0.78] },
    // Straight-on front elevation matching BLOSM-849-20183
    front: { pos: [0.0, 2.15, 9.85], target: [0.0, 1.14, 0.0] },
    // Centered rear inspection view matching BLOSM-849-20184 & 20185
    rear: { pos: [0.0, 2.0, -9.85], target: [0.0, 1.14, -0.1] },
  },
  rsz50: {
    // Classic 3/4 walnut tabletop view showcasing curved side cheeks, slanted dial & diamond grille above dock
    hero: { pos: [-4.05, 2.75, 8.65], target: [0.0, 1.18, 0.0] },
    // Perpendicular close-up framing the entire slanted dial from left crest to glowing EM4 Magic Eye & band boxes
    dial: { pos: [0.0, 4.35, 4.65], target: [0.0, 2.52, 0.86] },
    // Straight-on elevation matching the front wooden cabinet proportion with full dock clearance
    front: { pos: [0.0, 1.88, 8.85], target: [0.0, 1.18, 0.0] },
    // Centered rear inspection view lifting rear schematic & vacuum-tube chassis cleanly above bottom dock
    rear: { pos: [0.0, 1.88, -8.75], target: [0.0, 1.18, -0.1] },
  },
  v57: {
    // Classic 3/4 hero angle with full top-edge headroom
    hero: { pos: [-4.3, 2.6, 8.1], target: [0.0, 1.12, 0.0] },
    // Precision front-on view of the illuminated tuning glass & dual concentric knobs above the dock
    dial: { pos: [0.0, 1.12, 5.25], target: [0.0, 0.68, 0.85] },
    // Balanced full-cabinet straight-on view with generous top margin
    front: { pos: [0.0, 1.88, 8.35], target: [0.0, 1.15, 0.0] },
    // Rear 3/4 inspection angle showing perforated backplate, braided cord & glowing vacuum tubes
    rear: { pos: [3.5, 2.38, -7.25], target: [0.0, 1.15, -0.18] },
  },
};

export interface RadioViewportProps {
  radioModel: RadioModelId;
  powered: boolean;
  warmupLevel: number;
  band: WavebandId;
  dialPosition: number;
  signalStrength: number;
  volume: number;
  tone: number;
  backOpen: boolean;
  stations: RadioStation[];
  cameraPreset: CameraPresetId;
  cameraPresetTrigger: number;
  onTuneDelta: (delta: number) => void;
  onVolumeDelta: (delta: number) => void;
  onToneDelta: (delta: number) => void;
  onSelectBand?: (band: WavebandId) => void;
  onStepWaveband: (delta: 1 | -1) => void;
  onHoverKnobChange: (knob: KnobControlId | null) => void;
  onUserInteract: () => void;
}

// Module-scope reusable scratch objects (zero GC inside render loop)
const _pointerNdc = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function RadioViewport(props: RadioViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Store live props & callbacks in refs so WebGL mounts once and never tears down on UI updates
  const propsRef = useRef(props);
  propsRef.current = props;

  const sceneApiRef = useRef<{
    requestRender: () => void;
    triggerCameraPreset: (preset: CameraPresetId) => void;
    updateDialContent: (stations: RadioStation[], band: WavebandId, dialPosition: number) => void;
    updateCrfReadout: (stations: RadioStation[], band: WavebandId, dialPosition: number) => void;
    switchRadioModel: (modelId: RadioModelId) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'radio-3d-canvas');
    container.appendChild(renderer.domElement);

    // Scene & warm-dark studio atmosphere with horizon-matched FogExp2
    const scene = new THREE.Scene();
    const bgHex = 0x16110e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.036);

    // Mandatory studio environment map via RoomEnvironment on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.58;
    pmremGenerator.dispose();

    // Responsive FOV: preserves horizontal radio framing on portrait mobile screens
    const computeResponsiveFov = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      if (aspect >= 1.0) return 34;
      const baseTan = Math.tan(THREE.MathUtils.degToRad(34 / 2));
      const portraitTan = baseTan / Math.max(0.54, aspect);
      return Math.min(62, THREE.MathUtils.radToDeg(2 * Math.atan(portraitTan)));
    };

    const camera = new THREE.PerspectiveCamera(computeResponsiveFov(width, height), width / height, 0.1, 60);
    const initPreset =
      CAMERA_PRESETS_BY_MODEL[propsRef.current.radioModel][propsRef.current.cameraPreset];
    camera.position.set(...initPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 0.7;
    controls.minDistance = 2.8;
    controls.maxDistance = 13.0;
    controls.maxPolarAngle = Math.PI * 0.495; // Keep camera above the walnut sideboard
    controls.minPolarAngle = 0.05; // Allow full top-down inspection of the top Bakelite shell
    controls.update();

    // Warm/Cool 3-Point Studio Lighting Rig (same intensities on GPU & Software WebGL)
    const hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x452d1d, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c4, 2.15);
    keyLight.position.set(4.6, 6.8, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Cool subtle studio rim light behind cabinet to sculpt the glossy Bakelite silhouette
    const rimLight = new THREE.DirectionalLight(0xb9d2f5, 0.95);
    rimLight.position.set(-5.2, 4.2, -4.8);
    scene.add(rimLight);

    // Subtle warm tabletop bounce fill on left front flank
    const fillLight = new THREE.DirectionalLight(0xffd2a1, 0.55);
    fillLight.position.set(-4.8, 2.2, 3.6);
    scene.add(fillLight);

    // Studio softbox specular reflections on GPU only (skipped on software WebGL)
    let softboxLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      softboxLight = new THREE.RectAreaLight(0xfff1dc, 1.4, 4.5, 2.2);
      softboxLight.position.set(-2.2, 4.4, 3.8);
      softboxLight.lookAt(0, 1.3, 0);
      scene.add(softboxLight);
    }

    // Build active procedural textures & composite 3D radio model (hot-swappable without WebGL teardown)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let activeModelId: RadioModelId = propsRef.current.radioModel;
    let activeTextures!:
      | RadioTextures
      | Rsz50Textures
      | A34Textures
      | Pt378Textures
      | SkyBabyTextures
      | Crf230Textures;
    let radioRig!: RadioModelRig;

    const mountModel = (modelId: RadioModelId) => {
      activeModelId = modelId;
      if (modelId === 'crf230') {
        const tex = createCrf230Textures(
          maxAniso,
          propsRef.current.stations,
          propsRef.current.band,
          propsRef.current.dialPosition,
        );
        activeTextures = tex;
        radioRig = buildCrf230Model(tex, isSoftwareGl);
      } else if (modelId === 'skybaby') {
        const tex = createSkyBabyTextures(maxAniso, propsRef.current.stations, propsRef.current.band);
        activeTextures = tex;
        radioRig = buildSkyBabyModel(tex, isSoftwareGl);
      } else if (modelId === 'pt378') {
        const tex = createPt378Textures(maxAniso, propsRef.current.stations, propsRef.current.band);
        activeTextures = tex;
        radioRig = buildPt378Model(tex, isSoftwareGl);
      } else if (modelId === 'a34') {
        const tex = createA34Textures(maxAniso, propsRef.current.stations, propsRef.current.band);
        activeTextures = tex;
        radioRig = buildA34Model(tex, isSoftwareGl);
      } else if (modelId === 'rsz50') {
        const tex = createRsz50Textures(maxAniso, propsRef.current.stations, propsRef.current.band);
        activeTextures = tex;
        radioRig = buildRsz50Model(tex, isSoftwareGl);
      } else {
        const tex = createRadioTextures(maxAniso, propsRef.current.stations, propsRef.current.band);
        activeTextures = tex;
        radioRig = buildRadioModel(tex, isSoftwareGl);
      }
      scene.add(radioRig.root);
    };

    mountModel(propsRef.current.radioModel);

    // Pre-warm shaders on GPU (skip on software WebGL)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // --- Smooth Kinematics & On-Demand Render Scheduler ---
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let pendingResize: { w: number; h: number } | null = null;
    let lastTimestamp = performance.now();

    // Animated mechanical state (smoothly damped toward React state targets)
    let lastBand: WavebandId = propsRef.current.band;
    const animState = {
      dialPosition: propsRef.current.dialPosition,
      volume: propsRef.current.volume,
      tone: propsRef.current.tone,
      wavebandAngle: WAVEBANDS[propsRef.current.band].knobAngle,
      tuningWheelAngle: -propsRef.current.dialPosition * Math.PI * 6,
      glowFactor: propsRef.current.powered ? propsRef.current.warmupLevel : 0,
      signalStrength: propsRef.current.signalStrength,
      backOpenFactor: propsRef.current.backOpen ? 1 : 0,
      hoveredKnob: null as KnobControlId | null,
      activeBand: propsRef.current.band as WavebandId,
      camTransitionActive: false,
    };

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const maxDt = isSoftwareGl ? 0.35 : 0.05;
        const dt = Math.min(maxDt, Math.max(0.001, (now - lastTimestamp) / 1000));
        lastTimestamp = now;

        const p = propsRef.current;
        const targetWaveAngle = WAVEBANDS[p.band].knobAngle;
        const targetTuningAngle = -p.dialPosition * Math.PI * 6;
        const targetGlow = p.powered ? p.warmupLevel : 0;
        const targetBackOpen = p.backOpen ? 1 : 0;

        // When switching waveband, immediately snap dial & tuning wheel to the new band's saved position
        // so the previous band's position never bleeds onto or spins the newly selected band's drum/flywheel.
        if (p.band !== lastBand) {
          lastBand = p.band;
          animState.activeBand = p.band;
          animState.dialPosition = p.dialPosition;
          animState.tuningWheelAngle = targetTuningAngle;
        }

        // Exponential damping for weighted analog radio feel (snappy convergence on software WebGL)
        const dampLambda = isSoftwareGl ? 42 : 11;
        animState.dialPosition = THREE.MathUtils.damp(animState.dialPosition, p.dialPosition, dampLambda, dt);
        animState.volume = THREE.MathUtils.damp(animState.volume, p.volume, dampLambda, dt);
        animState.tone = THREE.MathUtils.damp(animState.tone, p.tone, dampLambda, dt);
        animState.wavebandAngle = THREE.MathUtils.damp(animState.wavebandAngle, targetWaveAngle, dampLambda + 4, dt);
        animState.tuningWheelAngle = THREE.MathUtils.damp(animState.tuningWheelAngle, targetTuningAngle, dampLambda, dt);
        animState.glowFactor = THREE.MathUtils.damp(animState.glowFactor, targetGlow, isSoftwareGl ? 24 : 7, dt);
        animState.signalStrength = THREE.MathUtils.damp(animState.signalStrength, p.signalStrength, isSoftwareGl ? 36 : 12, dt);
        animState.backOpenFactor = THREE.MathUtils.damp(animState.backOpenFactor, targetBackOpen, isSoftwareGl ? 36 : 8, dt);

        // Smooth camera preset transition
        let stillMoving = false;
        if (animState.camTransitionActive) {
          const camLambda = isSoftwareGl ? 36 : 6.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, camLambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, camLambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, camLambda, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, camLambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, camLambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, camLambda, dt);

          if (
            camera.position.distanceToSquared(_targetCamPos) < 0.002 &&
            controls.target.distanceToSquared(_targetLookAt) < 0.002
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            animState.camTransitionActive = false;
          } else {
            stillMoving = true;
          }
        }

        // Snap residual epsilon so idle stops promptly
        if (Math.abs(animState.dialPosition - p.dialPosition) <= 0.001) animState.dialPosition = p.dialPosition;
        if (Math.abs(animState.volume - p.volume) <= 0.002) animState.volume = p.volume;
        if (Math.abs(animState.tone - p.tone) <= 0.002) animState.tone = p.tone;
        if (Math.abs(animState.wavebandAngle - targetWaveAngle) <= 0.003) animState.wavebandAngle = targetWaveAngle;
        if (Math.abs(animState.tuningWheelAngle - targetTuningAngle) <= 0.006) animState.tuningWheelAngle = targetTuningAngle;
        if (Math.abs(animState.glowFactor - targetGlow) <= 0.006) animState.glowFactor = targetGlow;
        if (Math.abs(animState.signalStrength - p.signalStrength) <= 0.005) animState.signalStrength = p.signalStrength;
        if (Math.abs(animState.backOpenFactor - targetBackOpen) <= 0.005) animState.backOpenFactor = targetBackOpen;

        if (
          animState.dialPosition !== p.dialPosition ||
          animState.volume !== p.volume ||
          animState.tone !== p.tone ||
          animState.wavebandAngle !== targetWaveAngle ||
          animState.tuningWheelAngle !== targetTuningAngle ||
          animState.glowFactor !== targetGlow ||
          animState.signalStrength !== p.signalStrength ||
          animState.backOpenFactor !== targetBackOpen
        ) {
          stillMoving = true;
        }

        if (pendingResize) {
          const { w, h } = pendingResize;
          pendingResize = null;
          camera.fov = computeResponsiveFov(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }

        radioRig.applyVisualState(animState);
        controls.update();
        renderer.domElement.dataset.cameraDist = camera.position.distanceTo(controls.target).toFixed(3);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const triggerCameraPreset = (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS_BY_MODEL[activeModelId][presetId];
      _targetCamPos.set(...preset.pos);
      _targetLookAt.set(...preset.target);
      animState.camTransitionActive = true;
      lastTimestamp = performance.now();
      requestRender();
    };

    const updateDialContent = (stations: RadioStation[], band: WavebandId, dialPosition: number) => {
      if (activeModelId === 'crf230' && 'updateDial' in activeTextures) {
        (activeTextures as Crf230Textures).updateDial(stations, band, dialPosition);
      } else if (
        (activeModelId === 'skybaby' ||
          activeModelId === 'pt378' ||
          activeModelId === 'rsz50' ||
          activeModelId === 'a34') &&
        'updateDial' in activeTextures
      ) {
        activeTextures.updateDial(stations, band);
      } else if ('updateDialStations' in activeTextures) {
        activeTextures.updateDialStations(stations, band);
      }
      requestRender();
    };

    const updateCrfReadout = (stations: RadioStation[], band: WavebandId, dialPosition: number) => {
      if (activeModelId === 'crf230' && 'updateDial' in activeTextures) {
        (activeTextures as Crf230Textures).updateDial(stations, band, dialPosition);
        requestRender();
      }
    };

    const switchRadioModel = (nextModelId: RadioModelId) => {
      if (nextModelId === activeModelId) return;
      scene.remove(radioRig.root);
      radioRig.dispose();
      activeTextures.dispose();
      mountModel(nextModelId);
      // Sync mechanical knobs immediately to the newly mounted radio's own independent state
      const p = propsRef.current;
      lastBand = p.band;
      animState.activeBand = p.band;
      animState.dialPosition = p.dialPosition;
      animState.tuningWheelAngle = -p.dialPosition * Math.PI * 6;
      animState.volume = p.volume;
      animState.tone = p.tone;
      animState.wavebandAngle = WAVEBANDS[p.band].knobAngle;
      animState.glowFactor = p.powered ? p.warmupLevel : 0;
      animState.hoveredKnob = null;
      propsRef.current.onHoverKnobChange(null);
      const preset = CAMERA_PRESETS_BY_MODEL[nextModelId][propsRef.current.cameraPreset];
      _targetCamPos.set(...preset.pos);
      _targetLookAt.set(...preset.target);
      animState.camTransitionActive = true;
      lastTimestamp = performance.now();
      requestRender();
    };

    sceneApiRef.current = {
      requestRender,
      triggerCameraPreset,
      updateDialContent,
      updateCrfReadout,
      switchRadioModel,
    };

    // Cancel scripted camera transition immediately when user manually orbits
    const onControlsStart = () => {
      animState.camTransitionActive = false;
      propsRef.current.onUserInteract();
    };
    const onControlsChange = () => {
      // Keep panned target gently bounded around the radio so the cabinet never drifts off-screen
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -2.2, 2.2);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.35);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -1.6, 1.6);
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // --- Direct 3D Raycasted Tactile Knob Interaction ---
    const raycaster = new THREE.Raycaster();
    let draggingKnob: KnobControlId | null = null;
    let dragLastX = 0;
    let dragLastY = 0;
    let dragWavebandAccum = 0;
    let dragMoved = false;
    let lastHoverCheck = 0;
    let knobWheelCooldownUntil = 0;

    const hitTestKnob = (
      clientX: number,
      clientY: number,
    ): { knobId: KnobControlId; targetBandGroup?: 'sw' | 'am' | 'fm' } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(radioRig.knobHitboxes, false);
      if (hits.length === 0) return null;
      const obj = hits[0].object;
      const knobId = obj.userData.knobId as KnobControlId | undefined;
      if (!knobId) return null;
      return {
        knobId,
        targetBandGroup: obj.userData.targetBandGroup as 'sw' | 'am' | 'fm' | undefined,
      };
    };

    const syncFlywheelBand = (group?: 'sw' | 'am' | 'fm') => {
      if (!group || !propsRef.current.onSelectBand) return;
      const curBand = propsRef.current.band;
      if (group === 'sw' && curBand !== 'SW') {
        propsRef.current.onSelectBand('SW');
      } else if (group === 'fm' && curBand !== 'VHF') {
        propsRef.current.onSelectBand('VHF');
      } else if (group === 'am' && curBand !== 'MED' && curBand !== 'LONG') {
        propsRef.current.onSelectBand('MED');
      }
    };

    const setHoveredKnob = (knob: KnobControlId | null) => {
      // Keep the 3D radio completely steady whenever the pointer is on a knob
      controls.enableZoom = !knob && !draggingKnob;
      if (animState.hoveredKnob !== knob) {
        animState.hoveredKnob = knob;
        renderer.domElement.style.cursor = draggingKnob ? 'grabbing' : knob ? 'grab' : 'default';
        propsRef.current.onHoverKnobChange(knob);
        requestRender();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      propsRef.current.onUserInteract();
      const hit = hitTestKnob(e.clientX, e.clientY);
      if (!hit) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      syncFlywheelBand(hit.targetBandGroup);
      draggingKnob = hit.knobId;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
      dragWavebandAccum = 0;
      dragMoved = false;
      controls.enabled = false;
      controls.enableZoom = false;
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture errors
      }
      setHoveredKnob(hit.knobId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggingKnob) {
        const dx = e.clientX - dragLastX;
        const dy = e.clientY - dragLastY;
        dragLastX = e.clientX;
        dragLastY = e.clientY;

        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          dragMoved = true;
        }

        const combined = dx - dy * 0.65;
        if (draggingKnob === 'tuning') {
          propsRef.current.onTuneDelta(combined * 0.0022);
        } else if (draggingKnob === 'volume') {
          propsRef.current.onVolumeDelta(combined * 0.0045);
        } else if (draggingKnob === 'tone') {
          propsRef.current.onToneDelta(combined * 0.0045);
        } else if (draggingKnob === 'waveband') {
          dragWavebandAccum += combined;
          if (Math.abs(dragWavebandAccum) >= 34) {
            propsRef.current.onStepWaveband(dragWavebandAccum > 0 ? 1 : -1);
            dragWavebandAccum = 0;
          }
        }
        return;
      }

      // Throttled hover raycast (<= 20Hz) so pointermove never stalls rendering
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      const hit = hitTestKnob(e.clientX, e.clientY);
      setHoveredKnob(hit?.knobId ?? null);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!draggingKnob) return;
      const released = draggingKnob;
      draggingKnob = null;
      controls.enabled = true;
      controls.enableZoom = !animState.hoveredKnob;
      renderer.domElement.style.cursor = animState.hoveredKnob ? 'grab' : 'default';
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      // Single click on inner waveband lever advances/cycles smoothly within the active radio's bands
      if (released === 'waveband' && !dragMoved) {
        const supported = MODEL_SUPPORTED_BANDS[activeModelId];
        const currentIdx = supported.indexOf(propsRef.current.band);
        propsRef.current.onStepWaveband(currentIdx >= supported.length - 1 ? -1 : 1);
      }
    };

    const onWheel = (e: WheelEvent) => {
      const hitInfo = draggingKnob
        ? { knobId: draggingKnob, targetBandGroup: undefined }
        : hitTestKnob(e.clientX, e.clientY);
      const hit = hitInfo?.knobId ?? null;
      const now = performance.now();
      if (!hit) {
        // Brief cooldown prevents trackpad momentum from zooming right after leaving a knob
        if (now < knobWheelCooldownUntil) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      knobWheelCooldownUntil = now + 220;
      controls.enableZoom = false;
      syncFlywheelBand(hitInfo?.targetBandGroup);
      setHoveredKnob(hit);
      propsRef.current.onUserInteract();

      const dir = e.deltaY > 0 ? -1 : 1;
      if (hit === 'tuning') {
        propsRef.current.onTuneDelta(dir * 0.015);
      } else if (hit === 'volume') {
        propsRef.current.onVolumeDelta(dir * 0.05);
      } else if (hit === 'tone') {
        propsRef.current.onToneDelta(dir * 0.06);
      } else if (hit === 'waveband') {
        propsRef.current.onStepWaveband(dir > 0 ? 1 : -1);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D viewport paused due to WebGL context loss.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      pendingResize = { w, h };
      requestRender();
    };

    const domEl = renderer.domElement;
    // Capture phase ensures knob interactions intercept BEFORE OrbitControls can orbit or zoom
    domEl.addEventListener('pointerdown', onPointerDown, { capture: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false, capture: true });
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('resize', onResize);

    // Draw first frame immediately so first paint is never blank
    radioRig.applyVisualState(animState);
    controls.update();
    renderer.render(scene, camera);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      sceneApiRef.current = null;

      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();

      domEl.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel, { capture: true });
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);

      if (softboxLight) scene.remove(softboxLight);
      radioRig.dispose();
      activeTextures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  // Trigger coalesced render whenever visual radio state changes
  useEffect(() => {
    sceneApiRef.current?.requestRender();
  }, [
    props.powered,
    props.warmupLevel,
    props.band,
    props.dialPosition,
    props.signalStrength,
    props.volume,
    props.tone,
    props.backOpen,
  ]);

  // Swap active 3D radio model smoothly without tearing down WebGL
  useEffect(() => {
    sceneApiRef.current?.switchRadioModel(props.radioModel);
  }, [props.radioModel]);

  // Redraw 3D dial glass whenever live location stations or active waveband update
  useEffect(() => {
    sceneApiRef.current?.updateDialContent(props.stations, props.band, props.dialPosition);
  }, [props.stations, props.band]);

  // Keep Sony CRF-230 live digital frequency & station readout synced on every tuning change
  useEffect(() => {
    sceneApiRef.current?.updateCrfReadout(props.stations, props.band, props.dialPosition);
  }, [props.dialPosition, props.radioModel]);

  // Trigger smooth damped camera transition when user picks a preset
  useEffect(() => {
    if (props.cameraPresetTrigger > 0) {
      sceneApiRef.current?.triggerCameraPreset(props.cameraPreset);
    }
  }, [props.cameraPreset, props.cameraPresetTrigger]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        className="w-full h-full select-none touch-none"
        aria-label="Interactive 3D Vintage VHF/AM Radio"
      />
      {webglError && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-[#181310] text-[#f3eadc] p-6"
        >
          <div className="max-w-md text-center space-y-2">
            <h2 className="font-display text-xl text-[#e8c67a]">3D Viewport Unavailable</h2>
            <p className="text-sm text-[#c7b9a5]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
