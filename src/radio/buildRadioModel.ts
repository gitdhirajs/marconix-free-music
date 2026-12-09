import * as THREE from 'three';
import { WavebandId } from './stations';
import { RadioTextures } from './textures';

export type KnobControlId = 'volume' | 'tone' | 'waveband' | 'tuning';

export interface RadioModelRig {
  root: THREE.Group;
  knobs: Record<KnobControlId, THREE.Object3D>;
  knobHitboxes: THREE.Mesh[];
  pointerGroup: THREE.Group;
  dialPlateMaterial: THREE.MeshStandardMaterial;
  dialBulbLeft: THREE.PointLight;
  dialBulbRight: THREE.PointLight;
  valveMaterials: THREE.MeshStandardMaterial[];
  valveLight: THREE.PointLight;
  /** Bounds for translating dialPosition [0..1] to pointer local X */
  pointerMinX: number;
  pointerMaxX: number;
  /** Updates visual state from power/warmup/tuning/knobs without allocating */
  applyVisualState: (state: {
    dialPosition: number;
    volume: number;
    tone: number;
    wavebandAngle: number;
    tuningWheelAngle: number;
    glowFactor: number;
    hoveredKnob: KnobControlId | null;
    signalStrength?: number;
    backOpenFactor?: number;
    activeBand?: WavebandId;
  }) => void;
  dispose: () => void;
}

/**
 * Helper to create a rounded trapezoidal 2D THREE.Shape centered at x=0, y in [-h/2, +h/2].
 */
function createRoundedTrapezoidShape(
  bottomW: number,
  topW: number,
  h: number,
  radius: number,
): THREE.Shape {
  const shape = new THREE.Shape();
  const hb = bottomW / 2;
  const ht = topW / 2;
  const hh = h / 2;
  const r = Math.min(radius, h * 0.25, topW * 0.25);

  shape.moveTo(-hb + r, -hh);
  shape.lineTo(hb - r, -hh);
  shape.quadraticCurveTo(hb, -hh, hb - r * 0.14, -hh + r);
  shape.lineTo(ht + r * 0.14, hh - r);
  shape.quadraticCurveTo(ht, hh, ht - r, hh);
  shape.lineTo(-ht + r, hh);
  shape.quadraticCurveTo(-ht, hh, -ht - r * 0.14, hh - r);
  shape.lineTo(-hb + r * 0.14, -hh + r);
  shape.quadraticCurveTo(-hb, -hh, -hb + r, -hh);
  return shape;
}

/**
 * Helper to create a hollow rounded trapezoidal frame shape (outer contour with inner hole).
 */
function createTrapezoidFrameShape(
  outerBottomW: number,
  outerTopW: number,
  outerH: number,
  outerR: number,
  inset: number,
): THREE.Shape {
  const shape = createRoundedTrapezoidShape(outerBottomW, outerTopW, outerH, outerR);
  const hole = new THREE.Path();
  const hb = outerBottomW / 2 - inset;
  const ht = outerTopW / 2 - inset;
  const hh = outerH / 2 - inset;
  const r = Math.max(0.05, outerR - inset * 0.65);

  // Clockwise hole
  hole.moveTo(-hb + r, -hh);
  hole.quadraticCurveTo(-hb, -hh, -hb + r * 0.14, -hh + r);
  hole.lineTo(-ht - r * 0.14, hh - r);
  hole.quadraticCurveTo(-ht, hh, -ht + r, hh);
  hole.lineTo(ht - r, hh);
  hole.quadraticCurveTo(ht, hh, ht + r * 0.14, hh - r);
  hole.lineTo(hb - r * 0.14, -hh + r);
  hole.quadraticCurveTo(hb, -hh, hb - r, -hh);
  hole.lineTo(-hb + r, -hh);
  shape.holes.push(hole);
  return shape;
}

/**
 * Builds the composite procedural 3D Vintage VHF/AM Bakelite Radio & walnut tabletop plinth.
 * Bottom-center pivot sits cleanly at y = 0.
 */
export function buildRadioModel(
  textures: RadioTextures,
  isSoftwareGl: boolean,
): RadioModelRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Shared PBR Materials for the classic 1957 Bakelite table radio ---
  const bakeliteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2b1308,
      roughness: 0.28,
      roughnessMap: textures.bakeliteRoughness,
      metalness: 0.02,
      clearcoat: 0.52,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.28,
    }),
  );

  const creamBezelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9c996,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      envMapIntensity: 0.42,
    }),
  );

  const grilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grilleAlbedo,
      bumpMap: textures.grilleBump,
      bumpScale: 0.04,
      roughnessMap: textures.grilleRoughness,
      roughness: 0.8,
      metalness: 0.12,
      envMapIntensity: 0.55,
    }),
  );

  const brassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2973e,
      metalness: 0.86,
      roughness: 0.27,
      clearcoat: 0.28,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.95,
    }),
  );

  const knobBakeliteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b0c06,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.48,
    }),
  );

  const knobHighlightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xebc368,
      metalness: 0.9,
      roughness: 0.18,
      emissive: 0x3b2508,
      emissiveIntensity: 0.32,
      envMapIntensity: 1.0,
    }),
  );

  const darkChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16110e,
      roughness: 0.85,
      metalness: 0.25,
    }),
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191716,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  // --- 1. Studio Walnut Sideboard Plinth & Ground Contact Shadow ---
  const tableGeo = trackGeo(new THREE.BoxGeometry(11.5, 0.38, 6.2));
  const tableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodAlbedo,
      bumpMap: textures.woodBump,
      bumpScale: 0.014,
      roughness: 0.42,
      metalness: 0.04,
      envMapIntensity: 0.75,
    }),
  );
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.set(0, -0.19, 0);
  tableMesh.receiveShadow = true;
  root.add(tableMesh);

  // Soft radial contact shadow right on tabletop surface (offset Y = +0.008 to prevent Z-fighting)
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(5.6, 3.6));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.008, 0.02);
  root.add(shadowPlane);

  // --- 2. Radio Cabinet Assembly (sits on 4 rubber feet above y = 0) ---
  const radioGroup = new THREE.Group();
  const footHeight = 0.08;
  const cabH = 2.74;
  const cabBottomW = 4.24;
  const cabTopW = 3.68;
  const cabDepth = 2.02;
  radioGroup.position.set(0, footHeight + cabH / 2, 0);
  root.add(radioGroup);

  // 4 Rubber Feet (resting flush on y = 0)
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, footHeight + 0.02, 18));
  const footOffsets = [
    [-1.62, -cabH / 2 - footHeight / 2 + 0.01, 0.68],
    [1.62, -cabH / 2 - footHeight / 2 + 0.01, 0.68],
    [-1.62, -cabH / 2 - footHeight / 2 + 0.01, -0.68],
    [1.62, -cabH / 2 - footHeight / 2 + 0.01, -0.68],
  ];
  for (const [fx, fy, fz] of footOffsets) {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, fy, fz);
    foot.castShadow = true;
    radioGroup.add(foot);
  }

  // Primary Silhouette: Hollow Molded Dark Walnut Bakelite Outer Shell
  const shellWall = 0.14;
  const outerShellShape = createTrapezoidFrameShape(cabBottomW, cabTopW, cabH, 0.24, shellWall);
  const outerShellGeo = trackGeo(
    new THREE.ExtrudeGeometry(outerShellShape, {
      depth: cabDepth,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.07,
      bevelSegments: 5,
      curveSegments: 16,
    }),
  );
  outerShellGeo.translate(0, 0, -cabDepth / 2);
  const outerShellMesh = new THREE.Mesh(outerShellGeo, bakeliteMat);
  outerShellMesh.castShadow = true;
  outerShellMesh.receiveShadow = true;
  radioGroup.add(outerShellMesh);

  // Solid Inner Acoustic Enclosure (blocks light leaks behind speaker & frames rear valve bay)
  const innerBoxShape = createRoundedTrapezoidShape(
    cabBottomW - shellWall * 2.1,
    cabTopW - shellWall * 2.1,
    cabH - shellWall * 2.1,
    0.16,
  );
  const innerBaffleGeo = trackGeo(
    new THREE.ExtrudeGeometry(innerBoxShape, {
      depth: 0.12,
      bevelEnabled: false,
      curveSegments: 12,
    }),
  );
  innerBaffleGeo.translate(0, 0, 0.56);
  const innerBaffle = new THREE.Mesh(innerBaffleGeo, darkChassisMat);
  radioGroup.add(innerBaffle);

  // --- 3. Sculpted Cream / Ivory Inner Bezel ---
  const bezelInset = 0.13;
  const bezelOuterBottomW = cabBottomW - 0.18;
  const bezelOuterTopW = cabTopW - 0.18;
  const bezelOuterH = cabH - 0.18;

  const creamBezelShape = createTrapezoidFrameShape(
    bezelOuterBottomW,
    bezelOuterTopW,
    bezelOuterH,
    0.2,
    bezelInset,
  );
  const creamBezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(creamBezelShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 4,
      curveSegments: 14,
    }),
  );
  creamBezelGeo.translate(0, 0, cabDepth / 2 - 0.15);
  const creamBezelMesh = new THREE.Mesh(creamBezelGeo, creamBezelMat);
  creamBezelMesh.castShadow = true;
  creamBezelMesh.receiveShadow = true;
  radioGroup.add(creamBezelMesh);

  // Cream backing collar inside bezel lip (creates recessed shadow pocket for speaker cloth)
  const creamInnerCollarShape = createTrapezoidFrameShape(
    bezelOuterBottomW - 0.1,
    bezelOuterTopW - 0.1,
    bezelOuterH - 0.1,
    0.16,
    0.14,
  );
  const creamInnerCollarGeo = trackGeo(
    new THREE.ExtrudeGeometry(creamInnerCollarShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 12,
    }),
  );
  creamInnerCollarGeo.translate(0, 0, cabDepth / 2 - 0.3);
  const creamInnerCollar = new THREE.Mesh(creamInnerCollarGeo, creamBezelMat);
  radioGroup.add(creamInnerCollar);

  // --- 4. Upper Woven Champagne-Gold Speaker Grille ---
  const frontZ = cabDepth / 2 - 0.16;
  const innerBottomW = bezelOuterBottomW - bezelInset * 2 + 0.04;
  const innerTopW = bezelOuterTopW - bezelInset * 2 + 0.04;
  const innerH = bezelOuterH - bezelInset * 2 + 0.04;

  // Split height: Upper ~61% is woven speaker cloth, lower ~39% is dark glass dial
  const splitY = -innerH * 0.125; // slightly below center for classic cabinet proportions
  const topY = innerH / 2;
  const botY = -innerH / 2;

  const widthAtY = (y: number) => {
    const t = (y - botY) / (topY - botY);
    return THREE.MathUtils.lerp(innerBottomW, innerTopW, t);
  };

  const grilleH = topY - splitY;
  const grilleBottomW = widthAtY(splitY);
  const grilleTopW = widthAtY(topY);

  const grilleShape = createRoundedTrapezoidShape(grilleBottomW, grilleTopW, grilleH, 0.1);
  const grilleGeo = trackGeo(
    new THREE.ExtrudeGeometry(grilleShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 10,
    }),
  );
  // Normalize UVs on speaker cloth so weave pattern maps evenly without stretching
  const gPos = grilleGeo.attributes.position;
  const gUv = grilleGeo.attributes.uv;
  for (let i = 0; i < gPos.count; i++) {
    const px = gPos.getX(i);
    const py = gPos.getY(i);
    gUv.setXY(i, (px + innerBottomW / 2) / innerBottomW, (py + grilleH / 2) / grilleH);
  }
  gUv.needsUpdate = true;

  const grilleMesh = new THREE.Mesh(grilleGeo, grilleMat);
  grilleMesh.position.set(0, splitY + grilleH / 2, frontZ - 0.04);
  grilleMesh.receiveShadow = true;
  radioGroup.add(grilleMesh);

  // --- 5. Slim Polished Brass Horizontal Divider Strip ---
  const dividerW = widthAtY(splitY) - 0.02;
  const dividerGeo = trackGeo(new THREE.BoxGeometry(dividerW, 0.055, 0.12));
  const dividerMesh = new THREE.Mesh(dividerGeo, brassMat);
  dividerMesh.position.set(0, splitY - 0.01, frontZ + 0.035);
  dividerMesh.castShadow = true;
  radioGroup.add(dividerMesh);

  // --- 6. Lower Reverse-Painted Illuminated Glass Tuning Dial ---
  const dialH = splitY - botY - 0.035;
  const dialCenterY = botY + dialH / 2;
  const dialBottomW = widthAtY(botY) - 0.02;
  const dialTopW = widthAtY(splitY - 0.035) - 0.02;

  // Create exact trapezoidal planar dial plate with clean 0..1 UVs matching our 2048x768 canvas
  const dialPlateGeo = trackGeo(new THREE.PlaneGeometry(1, 1, 1, 1));
  const dPos = dialPlateGeo.attributes.position;
  // PlaneGeometry vertex order: 0: top-left, 1: top-right, 2: bottom-left, 3: bottom-right
  dPos.setXYZ(0, -dialTopW / 2, dialH / 2, 0);
  dPos.setXYZ(1, dialTopW / 2, dialH / 2, 0);
  dPos.setXYZ(2, -dialBottomW / 2, -dialH / 2, 0);
  dPos.setXYZ(3, dialBottomW / 2, -dialH / 2, 0);
  dPos.needsUpdate = true;
  dialPlateGeo.computeVertexNormals();

  const dialPlateMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.dialAlbedo,
      emissive: new THREE.Color(0xffb44c),
      emissiveMap: textures.dialEmissive,
      emissiveIntensity: 0.56,
      roughness: 0.3,
      metalness: 0.06,
    }),
  );

  const dialPlateMesh = new THREE.Mesh(dialPlateGeo, dialPlateMaterial);
  dialPlateMesh.position.set(0, dialCenterY, frontZ + 0.015);
  radioGroup.add(dialPlateMesh);

  // Physical Sliding Crimson-Red Tuning Pointer Needle riding on a thin brass rail behind the glass
  const dialTrackLeftNorm = 485 / 2048; // matches textures.ts xMin
  const dialTrackRightNorm = (2048 - 485) / 2048; // matches textures.ts xMax
  const avgDialW = (dialTopW + dialBottomW) * 0.5;
  const pointerMinX = (dialTrackLeftNorm - 0.5) * avgDialW;
  const pointerMaxX = (dialTrackRightNorm - 0.5) * avgDialW;

  const pointerGroup = new THREE.Group();
  pointerGroup.position.set(0, dialCenterY, frontZ + 0.036);
  radioGroup.add(pointerGroup);

  const needleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc92214,
      emissive: 0xd92e18,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.18,
    }),
  );
  // Slim vertical crimson needle spanning cleanly inside the cream window (LONG down to VHF)
  const needleGeo = trackGeo(new THREE.BoxGeometry(0.015, dialH * 0.68, 0.012));
  const needleMesh = new THREE.Mesh(needleGeo, needleMat);
  needleMesh.position.set(0, -dialH * 0.055, 0);
  pointerGroup.add(needleMesh);

  // Compact brass sliding carriage block right above the cream window
  const carriageGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.036, 0.02));
  const carriageMesh = new THREE.Mesh(carriageGeo, brassMat);
  carriageMesh.position.set(0, dialH * 0.3, 0.002);
  pointerGroup.add(carriageMesh);

  // Crystal-clear protective glass pane (avoids transmission milky haze over dark espresso dial on GPU)
  const glassGeo = dialPlateGeo.clone();
  geometries.push(glassGeo);
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.02,
      transparent: true,
      opacity: isSoftwareGl ? 0.06 : 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      envMapIntensity: 0.85,
    }),
  );
  const dialGlassMesh = new THREE.Mesh(glassGeo, glassMat);
  dialGlassMesh.position.set(0, dialCenterY, frontZ + 0.058);
  dialGlassMesh.renderOrder = 4;
  radioGroup.add(dialGlassMesh);

  // Warm edge-lit tungsten bulbs illuminating the front dial softly when ON
  const dialBulbLeft = new THREE.PointLight(0xffad42, 0.65, 2.2, 1.8);
  dialBulbLeft.position.set(-1.1, dialCenterY + 0.08, frontZ + 0.32);
  radioGroup.add(dialBulbLeft);

  const dialBulbRight = new THREE.PointLight(0xffad42, 0.65, 2.2, 1.8);
  dialBulbRight.position.set(1.1, dialCenterY + 0.08, frontZ + 0.32);
  radioGroup.add(dialBulbRight);

  // --- 7. Dual Concentric Rotary Knobs (Left: Volume/Tone, Right: Waveband/Tuning) ---
  const knobHitboxes: THREE.Mesh[] = [];
  const knobBrassRings: Record<KnobControlId, THREE.Mesh> = {} as Record<KnobControlId, THREE.Mesh>;

  const buildConcentricKnobAssembly = (
    xPos: number,
    outerId: KnobControlId,
    innerId: KnobControlId,
  ): { outerGroup: THREE.Group; innerGroup: THREE.Group } => {
    const mount = new THREE.Group();
    mount.position.set(xPos, dialCenterY - 0.015, frontZ + 0.068);
    radioGroup.add(mount);

    // Outer Skirt Ring (Tone on Left, Tuning Flywheel on Right)
    const outerGroup = new THREE.Group();
    mount.add(outerGroup);

    // Lathe-profiled stepped Bakelite outer skirt
    const skirtProfile = [
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.33, 0.04),
      new THREE.Vector2(0.305, 0.145),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.16, 0.16),
    ];
    const skirtGeo = trackGeo(new THREE.LatheGeometry(skirtProfile, 36));
    skirtGeo.rotateX(Math.PI / 2);
    const skirtMesh = new THREE.Mesh(skirtGeo, knobBakeliteMat);
    skirtMesh.castShadow = true;
    outerGroup.add(skirtMesh);

    // Gleaming brushed brass outer chamfer collar ring (matches reference photo's iconic gold ring)
    const outerRingGeo = trackGeo(new THREE.TorusGeometry(0.295, 0.022, 12, 36));
    const outerRingMesh = new THREE.Mesh(outerRingGeo, brassMat);
    outerRingMesh.position.z = 0.148;
    outerGroup.add(outerRingMesh);
    knobBrassRings[outerId] = outerRingMesh;

    // 18 radial Bakelite grip flutes around outer skirt
    const fluteGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.042, 0.135));
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const flute = new THREE.Mesh(fluteGeo, knobBakeliteMat);
      flute.position.set(Math.cos(ang) * 0.312, Math.sin(ang) * 0.312, 0.075);
      flute.rotation.z = ang + Math.PI / 2;
      outerGroup.add(flute);
    }

    // Small brass tactile index pip on the outer ring so rotation is clearly visible!
    const pipGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 12));
    pipGeo.rotateX(Math.PI / 2);
    const pipMesh = new THREE.Mesh(pipGeo, brassMat);
    pipMesh.position.set(0, 0.255, 0.156);
    outerGroup.add(pipMesh);

    // Invisible outer ring raycast proxy (donut hitbox slightly proud of skirt)
    const outerHitGeo = trackGeo(new THREE.TorusGeometry(0.305, 0.09, 8, 20));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const outerHitbox = new THREE.Mesh(outerHitGeo, hitMat);
    outerHitbox.position.z = 0.09;
    outerHitbox.userData.knobId = outerId;
    outerGroup.add(outerHitbox);
    knobHitboxes.push(outerHitbox);

    // Inner Pointer Knob (Volume on Left, Waveband 4-step lever on Right)
    const innerGroup = new THREE.Group();
    innerGroup.position.z = 0.15;
    mount.add(innerGroup);

    // Inner brushed gold concave dish base
    const dishGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.225, 0.04, 28));
    dishGeo.rotateX(Math.PI / 2);
    const dishMesh = new THREE.Mesh(dishGeo, brassMat);
    dishMesh.position.z = 0.02;
    innerGroup.add(dishMesh);
    knobBrassRings[innerId] = dishMesh;

    // Sculpted vintage teardrop/fin Bakelite bar handle across the gold cap
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.205, -0.026);
    finShape.lineTo(0.165, -0.048);
    finShape.quadraticCurveTo(0.215, 0, 0.165, 0.048);
    finShape.lineTo(-0.205, 0.026);
    finShape.quadraticCurveTo(-0.23, 0, -0.205, -0.026);
    const finGeo = trackGeo(
      new THREE.ExtrudeGeometry(finShape, {
        depth: 0.13,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.015,
        bevelSegments: 3,
      }),
    );
    const finMesh = new THREE.Mesh(finGeo, knobBakeliteMat);
    finMesh.position.z = 0.028;
    finMesh.castShadow = true;
    innerGroup.add(finMesh);

    // Gold tip pointer notch at the narrow end (-X points toward labels by default)
    const tipGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.018, 0.022));
    const tipMesh = new THREE.Mesh(tipGeo, brassMat);
    tipMesh.position.set(-0.155, 0, 0.172);
    innerGroup.add(tipMesh);

    // Invisible inner knob raycast proxy (cylinder centered over pointer)
    const innerHitGeo = trackGeo(new THREE.CylinderGeometry(0.215, 0.215, 0.22, 16));
    innerHitGeo.rotateX(Math.PI / 2);
    const innerHitbox = new THREE.Mesh(innerHitGeo, hitMat);
    innerHitbox.position.z = 0.11;
    innerHitbox.userData.knobId = innerId;
    innerGroup.add(innerHitbox);
    knobHitboxes.push(innerHitbox);

    return { outerGroup, innerGroup };
  };

  const knobX = dialBottomW * 0.398;
  const leftKnobs = buildConcentricKnobAssembly(-knobX, 'tone', 'volume');
  const rightKnobs = buildConcentricKnobAssembly(knobX, 'tuning', 'waveband');

  const knobs: Record<KnobControlId, THREE.Object3D> = {
    tone: leftKnobs.outerGroup,
    volume: leftKnobs.innerGroup,
    tuning: rightKnobs.outerGroup,
    waveband: rightKnobs.innerGroup,
  };

  // --- 8. Rear Vintage Fibreboard Backplate, Chassis Screws & Glowing Vacuum Tubes ---
  const rearZ = -cabDepth / 2 + 0.06;
  const backW = cabBottomW - 0.52;
  const backH = cabH - 0.42;

  // Rear perforated fibreboard panel (with slight recess inside cabinet)
  const backGeo = trackGeo(new THREE.PlaneGeometry(backW, backH));
  const backMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.rearBackplate,
      roughness: 0.86,
      metalness: 0.05,
    }),
  );
  const backMesh = new THREE.Mesh(backGeo, backMat);
  backMesh.position.set(0, 0, rearZ);
  backMesh.rotation.y = Math.PI;
  radioGroup.add(backMesh);

  // Brass retaining screws around backplate perimeter (InstancedMesh)
  const screwGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12));
  screwGeo.rotateX(Math.PI / 2);
  const screwPositions = [
    [-backW * 0.45, backH * 0.43],
    [backW * 0.45, backH * 0.43],
    [-backW * 0.45, -backH * 0.43],
    [backW * 0.45, -backH * 0.43],
    [0, backH * 0.43],
    [0, -backH * 0.43],
  ];
  const screwsMesh = new THREE.InstancedMesh(screwGeo, brassMat, screwPositions.length);
  const dummy = new THREE.Object3D();
  screwPositions.forEach(([sx, sy], i) => {
    dummy.position.set(sx, sy, rearZ - 0.014);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    screwsMesh.setMatrixAt(i, dummy.matrix);
  });
  screwsMesh.instanceMatrix.needsUpdate = true;
  screwsMesh.computeBoundingSphere();
  radioGroup.add(screwsMesh);

  // Internal chassis shelf + 3 miniature glowing Mullard-style glass vacuum valves (visible through top-rear inspection window)
  const windowFrameGeo = trackGeo(new THREE.BoxGeometry(1.72, 0.72, 0.05));
  const windowHoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x100b08,
      roughness: 0.9,
      metalness: 0.2,
    }),
  );
  const valveBayRecess = new THREE.Mesh(windowFrameGeo, windowHoleMat);
  valveBayRecess.position.set(0, -0.05, rearZ + 0.015);
  radioGroup.add(valveBayRecess);

  const valveMaterials: THREE.MeshStandardMaterial[] = [];
  const valveGlassGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.34, 8, 16));
  const filamentGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.26, 12));
  const valveBaseGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.1, 16));
  const valveGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe6cc,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );

  const valveXs = [-0.52, 0, 0.52];
  for (let i = 0; i < valveXs.length; i++) {
    const vGroup = new THREE.Group();
    vGroup.position.set(valveXs[i], -0.28, rearZ - 0.04);
    radioGroup.add(vGroup);

    const base = new THREE.Mesh(valveBaseGeo, darkChassisMat);
    vGroup.add(base);

    const filMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff8c2b,
        emissive: 0xff6e1a,
        emissiveIntensity: 2.2,
        roughness: 0.35,
        metalness: 0.2,
      }),
    );
    valveMaterials.push(filMat);

    const filament = new THREE.Mesh(filamentGeo, filMat);
    filament.position.y = 0.22;
    vGroup.add(filament);

    const glass = new THREE.Mesh(valveGlassGeo, valveGlassMat);
    glass.position.y = 0.26;
    glass.renderOrder = 3;
    vGroup.add(glass);
  }

  // Protective brass louver bars across the rear valve viewing slot
  const barGeo = trackGeo(new THREE.BoxGeometry(1.68, 0.025, 0.02));
  for (let b = 0; b < 4; b++) {
    const bar = new THREE.Mesh(barGeo, brassMat);
    bar.position.set(0, -0.3 + b * 0.18, rearZ - 0.165);
    radioGroup.add(bar);
  }

  // Warm orange glow inside the valve chamber
  const valveLight = new THREE.PointLight(0xff7d26, 0.9, 2.4, 2);
  valveLight.position.set(0, -0.02, rearZ - 0.26);
  radioGroup.add(valveLight);

  // Braided vintage mains power cord exiting bottom-rear, flowing over the back sideboard edge and hanging down
  const cordRadius = 0.032;
  const tableTopLocalY = -cabH / 2 - footHeight + cordRadius;
  const cordCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.95, -cabH / 2 + 0.28, rearZ + 0.02),
      new THREE.Vector3(-1.08, -cabH / 2 + 0.12, rearZ - 0.26),
      new THREE.Vector3(-1.38, tableTopLocalY + 0.006, rearZ - 0.62),
      new THREE.Vector3(-1.84, tableTopLocalY, -2.18),
      new THREE.Vector3(-2.02, tableTopLocalY - 0.002, -2.84),
      new THREE.Vector3(-2.05, tableTopLocalY - 0.015, -3.05),
      new THREE.Vector3(-2.06, tableTopLocalY - 0.052, -3.135),
      new THREE.Vector3(-2.06, tableTopLocalY - 0.26, -3.175),
      new THREE.Vector3(-2.06, tableTopLocalY - 1.05, -3.185),
      new THREE.Vector3(-2.06, tableTopLocalY - 2.2, -3.185),
    ],
    false,
    'centripetal',
    0.5,
  );
  const cordGeo = trackGeo(new THREE.TubeGeometry(cordCurve, 56, cordRadius, 10, false));
  const cordMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2a1e,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const cordMesh = new THREE.Mesh(cordGeo, cordMat);
  cordMesh.castShadow = !isSoftwareGl;
  radioGroup.add(cordMesh);

  // --- Dynamic Visual Update Function (zero allocations) ---
  const applyVisualState: RadioModelRig['applyVisualState'] = ({
    dialPosition,
    volume,
    tone,
    wavebandAngle,
    tuningWheelAngle,
    glowFactor,
    hoveredKnob,
  }) => {
    // 1. Sliding red tuning needle behind dial glass
    pointerGroup.position.x = THREE.MathUtils.lerp(pointerMinX, pointerMaxX, dialPosition);

    // 2. Knob rotations
    // Left Inner (Volume): rotates from -2.2 rad (off/min) to +2.2 rad (max)
    knobs.volume.rotation.z = THREE.MathUtils.lerp(2.1, -2.1, volume);
    // Left Outer (Tone): rotates from warm left (+1.9) to bright right (-1.9)
    knobs.tone.rotation.z = THREE.MathUtils.lerp(1.85, -1.85, tone);
    // Right Inner (Waveband): snaps smoothly to GRAM/LONG/MED/VHF label angles
    knobs.waveband.rotation.z = wavebandAngle;
    // Right Outer (Tuning flywheel): continuous smooth multi-turn rotation
    knobs.tuning.rotation.z = tuningWheelAngle;

    // 3. Warm incandescent dial & vacuum valve glow
    const g = THREE.MathUtils.clamp(glowFactor, 0, 1);
    dialPlateMaterial.emissiveIntensity = 0.02 + g * 0.54;
    dialBulbLeft.intensity = g * 0.42;
    dialBulbRight.intensity = g * 0.42;
    valveLight.intensity = g * 1.15;
    for (let i = 0; i < valveMaterials.length; i++) {
      valveMaterials[i].emissiveIntensity = 0.08 + g * 2.1;
    }

    // 4. Subtle brass gleam highlight when hovering an interactive 3D knob
    const ids: KnobControlId[] = ['volume', 'tone', 'waveband', 'tuning'];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      knobBrassRings[id].material = hoveredKnob === id ? knobHighlightMat : brassMat;
    }
  };

  return {
    root,
    knobs,
    knobHitboxes,
    pointerGroup,
    dialPlateMaterial,
    dialBulbLeft,
    dialBulbRight,
    valveMaterials,
    valveLight,
    pointerMinX,
    pointerMaxX,
    applyVisualState,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
