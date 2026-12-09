import * as THREE from 'three';
import { A34Textures } from './a34Textures';
import { KnobControlId, RadioModelRig } from './buildRadioModel';

/**
 * Builds the authentic 1937 Type A34 (Murphy A34) 3D table radio faithfully matching
 * the Snellings Museum archival photographs (BLOSM-849-20181..20189):
 * - Continuous wrap-around chestnut-walnut slant-panel cabinet with 4 vertical veneer seam lines
 * - Unified copper-brown rounded Bakelite escutcheon framing:
 *     (left) golden diamond-quilted speaker cloth,
 *     (center) vertical copper-brown divider pillar with top recessed emerald AC/ME Magic Eye,
 *     (right) tall narrow window exposing the rotating cream calibration drum & Alphabetic Station Sheet
 * - Asymmetric 4-knob layout: 1 scalloped 6-lobe black Bakelite tuning knob up on the slanted panel,
 *   3 scalloped black Bakelite knobs along the lower vertical front apron
 * - Matte-black pebble-textured L-slotted rear backplate that slides open to reveal the exact
 *   5-valve British AC Superhet chassis, rotating cream tuning drum, pleated speaker shroud,
 *   cylindrical aluminum cans, and perforated valve cooling caps.
 */
export function buildA34Model(
  textures: A34Textures,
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

  // --- Shared PBR Materials ---
  const walnutMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.walnutAlbedo,
      roughnessMap: textures.walnutRoughness,
      bumpMap: textures.walnutBump,
      bumpScale: 0.011,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.62,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.42,
    }),
  );

  // Signature warm copper-brown / russet Bakelite escutcheon bezel (exact shade from BLOSM-849-20181/20183)
  const copperBezelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x8d4c32,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.68,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.62,
    }),
  );

  const seamInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x221208,
      roughness: 0.65,
      metalness: 0.02,
    }),
  );

  // Matte charcoal-black interior painted plywood (exact match to BLOSM-849-20185)
  const innerBlackWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b1a19,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.12,
    }),
  );

  const clothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.clothAlbedo,
      bumpMap: textures.clothBump,
      bumpScale: 0.036,
      roughnessMap: textures.clothRoughness,
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: 0.3,
    }),
  );

  const bakeliteKnobMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x141313,
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.84,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.62,
    }),
  );

  const knobHoverMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b2616,
      emissive: 0x5c3610,
      emissiveIntensity: 0.38,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.86,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.68,
    }),
  );

  const steelChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb6bcbe,
      roughnessMap: textures.steelRoughness,
      roughness: 0.44,
      metalness: 0.78,
      envMapIntensity: 0.72,
    }),
  );

  const aluminumCanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d4d6,
      roughnessMap: textures.steelRoughness,
      roughness: 0.34,
      metalness: 0.84,
      envMapIntensity: 0.8,
    }),
  );

  const metallizedValveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8c9294,
      roughness: 0.62,
      metalness: 0.48,
      envMapIntensity: 0.55,
    }),
  );

  const brownPhenolicMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a2820,
      roughness: 0.58,
      metalness: 0.06,
      envMapIntensity: 0.35,
    }),
  );

  const weatheredBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b8258,
      roughness: 0.48,
      metalness: 0.74,
      envMapIntensity: 0.65,
    }),
  );

  const shroudClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262524,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.16,
    }),
  );

  const ceramicCreamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e0ce,
      roughness: 0.5,
      metalness: 0.04,
      envMapIntensity: 0.32,
    }),
  );

  // --- Tabletop Plinth & Soft Ground Contact Shadow ---
  const tableGeo = trackGeo(new THREE.BoxGeometry(24, 0.5, 16));
  const tableMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.tabletopAlbedo,
      roughnessMap: textures.tabletopRoughness,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.4,
    }),
  );
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.set(0, -0.25, 0);
  tableMesh.receiveShadow = true;
  root.add(tableMesh);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(128, 128, 24, 128, 128, 120);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.64)');
  sGrad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.3, 3.6)), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.005, 0);
  root.add(contactShadow);

  // --- Main Radio Assembly (sits flush at y = 0 on integrated walnut side rails) ---
  const radioGroup = new THREE.Group();
  root.add(radioGroup);

  const cabW = 4.86;
  const cabH = 3.68;
  const cabD = 2.24;
  const wallT = 0.13;
  const halfW = cabW / 2; // 2.43
  const innerHalfW = halfW - wallT; // 2.30
  const innerW = innerHalfW * 2; // 4.60
  const frontZ = cabD / 2; // +1.12
  const rearZ = -cabD / 2; // -1.12
  const kneeY = 1.24; // exact crease line height (~34% of cabH)
  const topY = cabH; // 3.68
  const topShoulderY = 3.5;
  const topShoulderZ = 0.44;
  const topFlatStartZ = 0.24;

  const slantDz = frontZ - topShoulderZ; // 0.68
  const slantDy = topShoulderY - kneeY; // 2.26
  const slantAngle = Math.atan2(slantDz, slantDy); // ~16.74 deg
  const slantLen = Math.hypot(slantDz, slantDy); // ~2.36

  const normalizeExtrudeUV = (geo: THREE.BufferGeometry, scale = 0.26) => {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (!pos || !uv) return;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * scale + 0.5, pos.getY(i) * scale);
    }
    uv.needsUpdate = true;
  };

  // --- 1. Continuous Flush Walnut Side Walls with Integrated Bottom Foot Cutout (BLOSM-849-20181) ---
  const sideProfile = new THREE.Shape();
  // Local (x_local -> world Z, y_local -> world Y) after rotation.y = -Math.PI/2
  sideProfile.moveTo(rearZ, 0);
  sideProfile.lineTo(rearZ + 0.36, 0);
  sideProfile.quadraticCurveTo(rearZ + 0.46, 0.1, rearZ + 0.58, 0.1);
  sideProfile.lineTo(frontZ - 0.58, 0.1);
  sideProfile.quadraticCurveTo(frontZ - 0.46, 0.1, frontZ - 0.36, 0);
  sideProfile.lineTo(frontZ, 0);
  sideProfile.lineTo(frontZ, kneeY);
  sideProfile.lineTo(topShoulderZ, topShoulderY);
  sideProfile.quadraticCurveTo(topShoulderZ - 0.06, topY, topFlatStartZ, topY);
  sideProfile.lineTo(rearZ, topY);
  sideProfile.closePath();

  const sideWallGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideProfile, {
      depth: wallT,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  );
  normalizeExtrudeUV(sideWallGeo, 0.24);

  const leftWall = new THREE.Mesh(sideWallGeo, walnutMat);
  leftWall.rotation.y = -Math.PI / 2;
  leftWall.position.set(-innerHalfW, 0, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  radioGroup.add(leftWall);

  const rightWall = new THREE.Mesh(sideWallGeo, walnutMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(halfW, 0, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  radioGroup.add(rightWall);

  // Matte charcoal-black inner wall liners (exact match to BLOSM-849-20185 open interior!)
  const innerWallGeo = trackGeo(new THREE.BoxGeometry(0.025, cabH - 0.26, cabD - 0.72));
  const leftInnerLiner = new THREE.Mesh(innerWallGeo, innerBlackWoodMat);
  leftInnerLiner.position.set(-innerHalfW + 0.014, cabH / 2 + 0.04, rearZ + (cabD - 0.72) / 2 + 0.06);
  radioGroup.add(leftInnerLiner);

  const rightInnerLiner = new THREE.Mesh(innerWallGeo, innerBlackWoodMat);
  rightInnerLiner.position.set(innerHalfW - 0.014, cabH / 2 + 0.04, rearZ + (cabD - 0.72) / 2 + 0.06);
  radioGroup.add(rightInnerLiner);

  // Small authentic tan BVA valve-notice paper card glued on inside left wall (seen in BLOSM-849-20185/20189!)
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = 256;
  cardCanvas.height = 192;
  const cCtx = cardCanvas.getContext('2d')!;
  cCtx.fillStyle = '#c4a672';
  cCtx.fillRect(0, 0, 256, 192);
  cCtx.fillStyle = '#b4945e';
  cCtx.fillRect(14, 16, 228, 66);
  cCtx.strokeStyle = '#6e5630';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(14, 16, 228, 66);
  cCtx.fillStyle = '#2d2214';
  cCtx.font = '700 15px "DM Sans", sans-serif';
  cCtx.fillText('TYPE A34 · LICENCE', 28, 42);
  cCtx.font = '600 13px "IBM Plex Mono", monospace';
  cCtx.fillText('No. H.M. 17300', 28, 68);
  cCtx.font = '600 15px "DM Sans", sans-serif';
  cCtx.fillText('Designed for British', 24, 114);
  cCtx.fillText('BVA Valves specified', 24, 138);
  cCtx.fillText('in printed instructions.', 24, 162);
  const cardTex = new THREE.CanvasTexture(cardCanvas);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  const bvaCard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.42, 0.32)),
    trackMat(new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.85 })),
  );
  bvaCard.rotation.y = -Math.PI / 2;
  bvaCard.position.set(innerHalfW - 0.03, topY - 0.62, rearZ + 0.38);
  radioGroup.add(bvaCard);

  // --- 2. Curved Waterfall Top Roof + Lower Vertical Front Apron + Bottom Floor ---
  // Top flat + curved front-top waterfall cap extruded across full inner width
  const topCapProfile = new THREE.Shape();
  topCapProfile.moveTo(rearZ, topY - wallT);
  topCapProfile.lineTo(topFlatStartZ, topY - wallT);
  topCapProfile.quadraticCurveTo(topShoulderZ - 0.14, topY - wallT, topShoulderZ - 0.09, topShoulderY - 0.04);
  topCapProfile.lineTo(topShoulderZ + 0.01, topShoulderY);
  topCapProfile.quadraticCurveTo(topShoulderZ - 0.05, topY + 0.006, topFlatStartZ, topY + 0.006);
  topCapProfile.lineTo(rearZ, topY + 0.006);
  topCapProfile.closePath();

  const topCapGeo = trackGeo(
    new THREE.ExtrudeGeometry(topCapProfile, {
      depth: innerW + 0.02,
      bevelEnabled: false,
      curveSegments: 16,
    }),
  );
  normalizeExtrudeUV(topCapGeo, 0.24);
  const topCapMesh = new THREE.Mesh(topCapGeo, walnutMat);
  topCapMesh.rotation.y = -Math.PI / 2;
  topCapMesh.position.set(innerHalfW + 0.01, 0, 0);
  topCapMesh.castShadow = true;
  topCapMesh.receiveShadow = true;
  radioGroup.add(topCapMesh);

  // Matte black roof underside liner
  const roofUnder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW - 0.02, 0.03, topFlatStartZ - rearZ - 0.08)),
    innerBlackWoodMat,
  );
  roofUnder.position.set(0, topY - wallT - 0.012, rearZ + (topFlatStartZ - rearZ) / 2);
  radioGroup.add(roofUnder);

  // Bottom cabinet floor deck (matte charcoal inside)
  const floorDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW + 0.02, 0.12, cabD - 0.06)),
    innerBlackWoodMat,
  );
  floorDeck.position.set(0, 0.16, 0);
  radioGroup.add(floorDeck);

  // Lower vertical walnut front apron (y = 0.0 -> kneeY = 1.24, flush with side walls!)
  const apronMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW + 0.02, kneeY + 0.02, 0.14)),
    walnutMat,
  );
  apronMesh.position.set(0, kneeY / 2, frontZ - 0.07);
  apronMesh.castShadow = true;
  apronMesh.receiveShadow = true;
  radioGroup.add(apronMesh);

  // Crisp subtle walnut crease fillet along the knee fold line
  const creaseBead = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, cabW - 0.02, 12)),
    walnutMat,
  );
  creaseBead.rotation.z = Math.PI / 2;
  creaseBead.position.set(0, kneeY, frontZ - 0.01);
  radioGroup.add(creaseBead);

  // 4 Signature Vertical Veneer Seam Lines across lower apron (matching BLOSM-849-20181 & 20183!)
  const seamXs = [-1.42, -0.47, 0.47, 1.42];
  const lowerSeamGeo = trackGeo(new THREE.BoxGeometry(0.012, kneeY, 0.008));
  for (const sx of seamXs) {
    const seam = new THREE.Mesh(lowerSeamGeo, seamInlayMat);
    seam.position.set(sx, kneeY / 2, frontZ + 0.002);
    radioGroup.add(seam);
  }

  // --- 3. Slanted Upper Baffle Assembly (Swept back 16.7 deg from kneeY -> topShoulderY) ---
  const slantGroup = new THREE.Group();
  slantGroup.position.set(0, kneeY, frontZ);
  slantGroup.rotation.x = -slantAngle;
  radioGroup.add(slantGroup);

  // Unified Copper-Brown Escutcheon Window Coordinates (shifted left-of-center exactly as in BLOSM-849-20183!)
  const frameMinX = -1.8;
  const frameMaxX = 0.68;
  const frameMinY = 0.34;
  const frameMaxY = 1.98;
  const frameCX = (frameMinX + frameMaxX) / 2; // -0.56
  const frameCY = (frameMinY + frameMaxY) / 2; // 1.16

  // Main slanted walnut front panel with single large rounded aperture for the unified bezel
  const slantPanelShape = new THREE.Shape();
  slantPanelShape.moveTo(-innerHalfW - 0.01, -0.02);
  slantPanelShape.lineTo(innerHalfW + 0.01, -0.02);
  slantPanelShape.lineTo(innerHalfW + 0.01, slantLen + 0.02);
  slantPanelShape.lineTo(-innerHalfW - 0.01, slantLen + 0.02);
  slantPanelShape.closePath();

  const cutR = 0.14;
  const apertureHole = new THREE.Path();
  apertureHole.moveTo(frameMinX + cutR, frameMinY);
  apertureHole.lineTo(frameMaxX - cutR, frameMinY);
  apertureHole.quadraticCurveTo(frameMaxX, frameMinY, frameMaxX, frameMinY + cutR);
  apertureHole.lineTo(frameMaxX, frameMaxY - cutR);
  apertureHole.quadraticCurveTo(frameMaxX, frameMaxY, frameMaxX - cutR, frameMaxY);
  apertureHole.lineTo(frameMinX + cutR, frameMaxY);
  apertureHole.quadraticCurveTo(frameMinX, frameMaxY, frameMinX, frameMaxY - cutR);
  apertureHole.lineTo(frameMinX, frameMinY + cutR);
  apertureHole.quadraticCurveTo(frameMinX, frameMinY, frameMinX + cutR, frameMinY);
  slantPanelShape.holes.push(apertureHole);

  const slantPanelGeo = trackGeo(
    new THREE.ExtrudeGeometry(slantPanelShape, {
      depth: 0.11,
      bevelEnabled: false,
      curveSegments: 16,
    }),
  );
  normalizeExtrudeUV(slantPanelGeo, 0.24);
  const slantPanelMesh = new THREE.Mesh(slantPanelGeo, walnutMat);
  slantPanelMesh.position.set(0, 0, -0.11);
  slantPanelMesh.castShadow = true;
  slantPanelMesh.receiveShadow = true;
  slantGroup.add(slantPanelMesh);

  // Matte charcoal-black interior backing on the rear face of the slanted panel (matches BLOSM-849-20185!)
  const slantInnerGeo = trackGeo(
    new THREE.ExtrudeGeometry(slantPanelShape, {
      depth: 0.02,
      bevelEnabled: false,
      curveSegments: 16,
    }),
  );
  const slantInnerMesh = new THREE.Mesh(slantInnerGeo, innerBlackWoodMat);
  slantInnerMesh.position.set(0, 0, -0.132);
  slantGroup.add(slantInnerMesh);

  // Continue the 4 vertical walnut veneer seam lines cleanly up the slanted baffle (interrupted cleanly by bezel)
  const upperSeamGeoFull = trackGeo(new THREE.BoxGeometry(0.012, slantLen, 0.006));
  const upperSeamGeoBot = trackGeo(new THREE.BoxGeometry(0.012, frameMinY, 0.006));
  const upperSeamGeoTop = trackGeo(new THREE.BoxGeometry(0.012, slantLen - frameMaxY, 0.006));
  for (const sx of seamXs) {
    if (sx > frameMaxX + 0.05 || sx < frameMinX - 0.05) {
      const sFull = new THREE.Mesh(upperSeamGeoFull, seamInlayMat);
      sFull.position.set(sx, slantLen / 2, 0.002);
      slantGroup.add(sFull);
    } else {
      const sBot = new THREE.Mesh(upperSeamGeoBot, seamInlayMat);
      sBot.position.set(sx, frameMinY / 2, 0.002);
      slantGroup.add(sBot);
      const sTop = new THREE.Mesh(upperSeamGeoTop, seamInlayMat);
      sTop.position.set(sx, frameMaxY + (slantLen - frameMaxY) / 2, 0.002);
      slantGroup.add(sTop);
    }
  }

  // --- 4. Unified Molded Copper-Brown Escutcheon Bezel (Exact Match to BLOSM-849-20181 & 20183!) ---
  const bezelPad = 0.075;
  const bzMinX = frameMinX - bezelPad;
  const bzMaxX = frameMaxX + bezelPad;
  const bzMinY = frameMinY - bezelPad;
  const bzMaxY = frameMaxY + bezelPad;
  const bzR = 0.16;

  // Inner bay partitions inside the unified copper-brown bezel:
  // Left bay: diamond-quilted speaker cloth (x: -1.72 -> -0.22)
  // Center divider pillar: copper-brown vertical bridge (x: -0.22 -> +0.08) with AC/ME Magic Eye at TOP!
  // Right bay: tall narrow vertical dial window (x: +0.08 -> +0.60)
  const clothMinX = -1.72;
  const clothMaxX = -0.22;
  const pillarMinX = -0.22;
  const pillarMaxX = 0.08;
  const pillarCX = (pillarMinX + pillarMaxX) / 2; // -0.07
  const dialWinMinX = 0.08;
  const dialWinMaxX = 0.6;
  const bayMinY = frameMinY + 0.04; // 0.38
  const bayMaxY = frameMaxY - 0.04; // 1.94
  const bayH = bayMaxY - bayMinY; // 1.56
  const bayCY = (bayMinY + bayMaxY) / 2; // 1.16

  const bezelShape = new THREE.Shape();
  bezelShape.moveTo(bzMinX + bzR, bzMinY);
  bezelShape.lineTo(bzMaxX - bzR, bzMinY);
  bezelShape.quadraticCurveTo(bzMaxX, bzMinY, bzMaxX, bzMinY + bzR);
  bezelShape.lineTo(bzMaxX, bzMaxY - bzR);
  bezelShape.quadraticCurveTo(bzMaxX, bzMaxY, bzMaxX - bzR, bzMaxY);
  bezelShape.lineTo(bzMinX + bzR, bzMaxY);
  bezelShape.quadraticCurveTo(bzMinX, bzMaxY, bzMinX, bzMaxY - bzR);
  bezelShape.lineTo(bzMinX, bzMinY + bzR);
  bezelShape.quadraticCurveTo(bzMinX, bzMinY, bzMinX + bzR, bzMinY);

  // Hole 1: Left Speaker Cloth Window (rounded outer-left corners, crisp vertical right edge against pillar)
  const spkWinHole = new THREE.Path();
  const inR = 0.1;
  spkWinHole.moveTo(clothMinX + inR, bayMinY);
  spkWinHole.lineTo(clothMaxX, bayMinY);
  spkWinHole.lineTo(clothMaxX, bayMaxY);
  spkWinHole.lineTo(clothMinX + inR, bayMaxY);
  spkWinHole.quadraticCurveTo(clothMinX, bayMaxY, clothMinX, bayMaxY - inR);
  spkWinHole.lineTo(clothMinX, bayMinY + inR);
  spkWinHole.quadraticCurveTo(clothMinX, bayMinY, clothMinX + inR, bayMinY);
  bezelShape.holes.push(spkWinHole);

  // Hole 2: Right Tall Narrow Dial Window (crisp vertical left edge against pillar, rounded outer-right corners)
  const dialWinHole = new THREE.Path();
  dialWinHole.moveTo(dialWinMinX, bayMinY);
  dialWinHole.lineTo(dialWinMaxX - inR, bayMinY);
  dialWinHole.quadraticCurveTo(dialWinMaxX, bayMinY, dialWinMaxX, bayMinY + inR);
  dialWinHole.lineTo(dialWinMaxX, bayMaxY - inR);
  dialWinHole.quadraticCurveTo(dialWinMaxX, bayMaxY, dialWinMaxX - inR, bayMaxY);
  dialWinHole.lineTo(dialWinMinX, bayMaxY);
  dialWinHole.closePath();
  bezelShape.holes.push(dialWinHole);

  // Hole 3: Circular AC/ME Magic Eye Aperture at the TOP of the center copper-brown divider pillar!
  const eyeCenterX = pillarCX; // -0.07
  const eyeCenterY = bayMaxY - 0.24; // 1.70 (exact upper-pillar placement in BLOSM-849-20183!)
  const eyeHoleR = 0.105;
  const eyeHole = new THREE.Path();
  eyeHole.absarc(eyeCenterX, eyeCenterY, eyeHoleR, 0, Math.PI * 2, true);
  bezelShape.holes.push(eyeHole);

  const bezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 16,
    }),
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, copperBezelMat);
  bezelMesh.position.set(0, 0, -0.045);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  slantGroup.add(bezelMesh);

  // Subtle sculpted vertical ridge down the center copper-brown pillar (visible in BLOSM-849-20183)
  const pillarRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, bayH - 0.42, 0.024)),
    copperBezelMat,
  );
  pillarRidge.position.set(pillarCX, bayMinY + (bayH - 0.42) / 2, 0.042);
  slantGroup.add(pillarRidge);

  // --- 4A. Left Bay: Golden Diamond-Quilted Acoustic Speaker Cloth ---
  const spkClothMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(clothMaxX - clothMinX + 0.08, bayH + 0.08)),
    clothMat,
  );
  spkClothMesh.position.set((clothMinX + clothMaxX) / 2, bayCY, -0.045);
  spkClothMesh.receiveShadow = true;
  slantGroup.add(spkClothMesh);

  // --- 4B. Center Pillar Top: Recessed Glowing Green AC/ME Magic Eye Tuning Indicator ---
  const magicEyeGroup = new THREE.Group();
  magicEyeGroup.position.set(eyeCenterX, eyeCenterY, -0.025);
  slantGroup.add(magicEyeGroup);

  // Deep dark anodized inner barrel around the Magic Eye glass
  const eyeBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(eyeHoleR + 0.004, eyeHoleR + 0.004, 0.09, 24, 1, true)),
    innerBlackWoodMat,
  );
  eyeBarrel.rotation.x = Math.PI / 2;
  eyeBarrel.position.z = 0.03;
  magicEyeGroup.add(eyeBarrel);

  const eyeBaseGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x3eff72,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const eyeDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(eyeHoleR - 0.012, 28)), eyeBaseGlowMat);
  magicEyeGroup.add(eyeDisc);

  // Dual emerald-shadow closing wedges responding live to signalStrength
  const eyeShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x09240f,
      transparent: true,
      opacity: 0.94,
    }),
  );
  const wedgeGeo = trackGeo(new THREE.CircleGeometry(eyeHoleR - 0.011, 14, -Math.PI / 4, Math.PI / 2));
  const eyeBladeLeft = new THREE.Mesh(wedgeGeo, eyeShadowMat);
  eyeBladeLeft.position.z = 0.002;
  eyeBladeLeft.rotation.z = Math.PI;
  magicEyeGroup.add(eyeBladeLeft);

  const eyeBladeRight = new THREE.Mesh(wedgeGeo, eyeShadowMat);
  eyeBladeRight.position.z = 0.002;
  magicEyeGroup.add(eyeBladeRight);

  const eyeCathodeCap = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.025, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2e2c, roughness: 0.35, metalness: 0.78 })),
  );
  eyeCathodeCap.position.z = 0.004;
  magicEyeGroup.add(eyeCathodeCap);

  // Clear convex glass lens over the recessed Magic Eye
  const eyeLens = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(eyeHoleR - 0.005, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.14,
        roughness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      }),
    ),
  );
  eyeLens.rotation.x = Math.PI / 2;
  eyeLens.position.z = 0.01;
  eyeLens.renderOrder = 6;
  magicEyeGroup.add(eyeLens);

  // --- 4C. Right Bay: Rotating Cream-Ivory Calibration Drum + Backlit Alphabetic Station Sheet ---
  // Left portion of the dial window exposes the real rotating vertical cream drum cylinder (BLOSM-849-20183 & 20185!)
  const drumRadius = 0.165;
  const drumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.drumAlbedo,
      emissive: new THREE.Color(0xfff0c8),
      emissiveMap: textures.drumEmissive,
      emissiveIntensity: 0.55,
      roughness: 0.48,
      metalness: 0.02,
      envMapIntensity: 0.18,
    }),
  );
  const tuningDrumMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(drumRadius, drumRadius, bayH + 0.06, 36)),
    drumMat,
  );
  // Placed inside slantGroup so its vertical axis runs parallel to the slanted dial window AND is visible from behind!
  tuningDrumMesh.position.set(dialWinMinX + 0.105, bayCY, -0.05 - drumRadius);
  slantGroup.add(tuningDrumMesh);

  // Top & bottom metallic end caps on the vertical cream tuning drum
  const drumCapGeo = trackGeo(new THREE.CylinderGeometry(drumRadius + 0.006, drumRadius + 0.006, 0.04, 24));
  const drumCapTop = new THREE.Mesh(drumCapGeo, steelChassisMat);
  drumCapTop.position.set(dialWinMinX + 0.105, bayMaxY + 0.03, -0.05 - drumRadius);
  slantGroup.add(drumCapTop);
  const drumCapBot = new THREE.Mesh(drumCapGeo, steelChassisMat);
  drumCapBot.position.set(dialWinMinX + 0.105, bayMinY - 0.03, -0.05 - drumRadius);
  slantGroup.add(drumCapBot);

  // Right portion of the dial window: flat backlit cream-ivory Alphabetic Station Index Sheet
  const sheetW = 0.38;
  const sheetH = bayH + 0.04;
  const dialScaleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.dialAlbedo,
      emissive: new THREE.Color(0xfff0cc),
      emissiveMap: textures.dialEmissive,
      emissiveIntensity: 0.72,
      roughness: 0.36,
      metalness: 0.03,
      envMapIntensity: 0.2,
    }),
  );
  const stationSheetMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(sheetW, sheetH)),
    dialScaleMat,
  );
  stationSheetMesh.position.set(dialWinMaxX - sheetW / 2 + 0.02, bayCY, -0.048);
  slantGroup.add(stationSheetMesh);

  // Traveling Horizontal Crimson-Red Tuning Hairline Wire gliding vertically across BOTH drum & station sheet
  const pointerMinY = bayMinY + 0.14;
  const pointerMaxY = bayMaxY - 0.16;
  const pointerGroup = new THREE.Group();
  pointerGroup.position.set((dialWinMinX + dialWinMaxX) / 2, (pointerMinY + pointerMaxY) / 2, -0.028);
  slantGroup.add(pointerGroup);

  const pointerWireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc92c1c,
      emissive: 0xd93822,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  );
  const pointerWire = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dialWinMaxX - dialWinMinX + 0.02, 0.011, 0.008)),
    pointerWireMat,
  );
  pointerGroup.add(pointerWire);

  // Outer clear specular protective dial glass (NO transmission)
  const dialGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.05,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.15,
      depthWrite: false,
    }),
  );
  const dialGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(dialWinMaxX - dialWinMinX + 0.06, bayH + 0.04)),
    dialGlassMat,
  );
  dialGlass.position.set((dialWinMinX + dialWinMaxX) / 2, bayCY, 0.005);
  dialGlass.renderOrder = 6;
  slantGroup.add(dialGlass);

  // Warm concealed dial edge lamps
  const dialBulbLeft = new THREE.PointLight(0xffd284, 0.42, 1.8, 2);
  dialBulbLeft.position.set(dialWinMinX + 0.1, bayMaxY - 0.1, 0.14);
  slantGroup.add(dialBulbLeft);

  const dialBulbRight = new THREE.PointLight(0xffd284, 0.42, 1.8, 2);
  dialBulbRight.position.set(dialWinMaxX - 0.1, bayMinY + 0.1, 0.14);
  slantGroup.add(dialBulbRight);

  // --- 5. Authentic 4-Knob Asymmetric Layout (1937 Murphy 6-Lobe Scalloped Black Bakelite Knobs!) ---
  const knobHitboxes: THREE.Mesh[] = [];
  const knobHighlightMeshes: Record<KnobControlId, THREE.Mesh[]> = {
    volume: [],
    tone: [],
    waveband: [],
    tuning: [],
  };

  const registerKnobPart = (
    controlId: KnobControlId,
    mesh: THREE.Mesh,
    isHighlightable: boolean,
  ) => {
    mesh.userData.knobId = controlId;
    knobHitboxes.push(mesh);
    if (isHighlightable) {
      mesh.userData.defaultMat = mesh.material;
      knobHighlightMeshes[controlId].push(mesh);
    }
  };

  /**
   * Builds the iconic 1937 Murphy scalloped 6-lobe black Bakelite rosette knob sitting on a wide
   * glossy black flared saucer escutcheon collar (exact match to all 4 knobs in BLOSM-849-20181/20183!).
   */
  const buildMurphyScallopedKnob = (
    controlId: KnobControlId,
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    scale = 1.0,
  ): THREE.Group => {
    const outerAnchor = new THREE.Group();
    outerAnchor.position.set(x, y, z);
    parent.add(outerAnchor);

    // Wide glossy black flared saucer escutcheon collar (stationary against the walnut cabinet)
    const saucerPts = [
      new THREE.Vector2(0.11 * scale, 0.0),
      new THREE.Vector2(0.24 * scale, 0.0),
      new THREE.Vector2(0.23 * scale, 0.025 * scale),
      new THREE.Vector2(0.175 * scale, 0.055 * scale),
      new THREE.Vector2(0.12 * scale, 0.055 * scale),
    ];
    const saucerGeo = trackGeo(new THREE.LatheGeometry(saucerPts, 32));
    const saucer = new THREE.Mesh(saucerGeo, bakeliteKnobMat);
    saucer.rotation.x = Math.PI / 2;
    saucer.castShadow = true;
    outerAnchor.add(saucer);

    // Rotating 6-lobe scalloped Bakelite rosette crown
    const rotGroup = new THREE.Group();
    outerAnchor.add(rotGroup);

    const lobeShape = new THREE.Shape();
    const lobes = 6;
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const r = (0.148 + 0.026 * Math.cos(a * lobes)) * scale;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) lobeShape.moveTo(px, py);
      else lobeShape.lineTo(px, py);
    }
    lobeShape.closePath();

    const crownGeo = trackGeo(
      new THREE.ExtrudeGeometry(lobeShape, {
        depth: 0.16 * scale,
        bevelEnabled: true,
        bevelThickness: 0.022 * scale,
        bevelSize: 0.015 * scale,
        bevelSegments: 3,
      }),
    );
    const crown = new THREE.Mesh(crownGeo, bakeliteKnobMat);
    crown.position.z = 0.045 * scale;
    crown.castShadow = true;
    rotGroup.add(crown);
    registerKnobPart(controlId, crown, true);

    // Subtle matte knurled front cap inset
    const frontCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.112 * scale, 0.118 * scale, 0.018 * scale, 24)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1d1c, roughness: 0.52, metalness: 0.04 })),
    );
    frontCap.rotation.x = Math.PI / 2;
    frontCap.position.z = 0.222 * scale;
    rotGroup.add(frontCap);
    registerKnobPart(controlId, frontCap, true);

    // Generous invisible hit-proxy cylinder for crisp pointer drag & scroll wheel interaction
    const proxy = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 0.34 * scale, 14)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    proxy.rotation.x = Math.PI / 2;
    proxy.position.z = 0.14 * scale;
    outerAnchor.add(proxy);
    registerKnobPart(controlId, proxy, false);

    return rotGroup;
  };

  // Knob 1: Upper-Right Slanted Panel Main Tuning Knob (exact position from BLOSM-849-20181 & 20183!)
  const tuningKnobGroup = buildMurphyScallopedKnob('tuning', slantGroup, 1.38, 0.88, 0.006, 1.04);

  // Knobs 2, 3, 4: Three Lower Horizontal Knobs on Vertical Apron, shifted right-of-center (BLOSM-849-20183!)
  const volumeKnobGroup = buildMurphyScallopedKnob('volume', radioGroup, -0.34, 0.56, frontZ + 0.006, 1.0);
  const toneKnobGroup = buildMurphyScallopedKnob('tone', radioGroup, 0.54, 0.56, frontZ + 0.006, 1.0);
  const wavebandKnobGroup = buildMurphyScallopedKnob('waveband', radioGroup, 1.42, 0.56, frontZ + 0.006, 1.0);

  // --- 6. Authentic Open-Back 1937 5-Valve British Chassis Interior (Matches BLOSM-849-20185/20186/20187!) ---
  // Note: Viewing from rear (-Z looking toward +Z), world +X is on the LEFT, world -X is on the RIGHT!
  const chassisGroup = new THREE.Group();
  radioGroup.add(chassisGroup);

  // Vertical black wooden structural divider pillar on the right side of the rear opening (worldX = -1.26)
  const rearStrut = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, cabH - 0.34, 0.16)),
    innerBlackWoodMat,
  );
  rearStrut.position.set(-1.32, cabH / 2, rearZ + 0.24);
  chassisGroup.add(rearStrut);

  // Cadmium-silver sheet-metal chassis deck on the left/center ~72% (worldX: -1.12 to +2.16)
  const deckMinX = -1.12;
  const deckMaxX = 2.14;
  const deckW = deckMaxX - deckMinX; // 3.26
  const deckCX = (deckMinX + deckMaxX) / 2; // +0.51
  const deckH = 0.5;
  const deckBaseY = 0.22;
  const deckY = deckBaseY + deckH / 2; // 0.47
  const deckTopY = deckBaseY + deckH; // 0.72
  const deckD = 1.46;
  const deckZ = rearZ + 0.16 + deckD / 2; // -0.23
  const chassisRearZ = deckZ - deckD / 2; // -0.96

  const chassisDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(deckW, deckH, deckD)),
    steelChassisMat,
  );
  chassisDeck.position.set(deckCX, deckY, deckZ);
  chassisDeck.receiveShadow = true;
  chassisGroup.add(chassisDeck);

  // Rear Left (worldX = +1.86): Brown Noise Suppression toggle switch & Aerial/Earth socket plate
  const nsPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.34, 0.025)), brownPhenolicMat);
  nsPlate.position.set(1.86, deckY, chassisRearZ - 0.01);
  chassisGroup.add(nsPlate);

  const toggleNut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14)), weatheredBrassMat);
  toggleNut.rotation.x = Math.PI / 2;
  toggleNut.position.set(1.94, deckY, chassisRearZ - 0.03);
  chassisGroup.add(toggleNut);

  const toggleBat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.14, 12)), weatheredBrassMat);
  toggleBat.rotation.x = Math.PI / 2 + 0.35;
  toggleBat.position.set(1.94, deckY + 0.02, chassisRearZ - 0.08);
  chassisGroup.add(toggleBat);

  // Rear Right (worldX = -0.62): Brown Loud Speaker Internal/External terminal strip
  const lsPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.3, 0.025)), brownPhenolicMat);
  lsPlate.position.set(-0.62, deckY, chassisRearZ - 0.01);
  chassisGroup.add(lsPlate);

  for (const px of [-0.42, -0.56]) {
    const plug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 14)), bakeliteKnobMat);
    plug.rotation.x = Math.PI / 2;
    plug.position.set(px, deckY - 0.02, chassisRearZ - 0.05);
    chassisGroup.add(plug);
  }

  // 3 Tall Cylindrical Brushed-Aluminum Screening Cans across the chassis + 2 deeper row cans (BLOSM-849-20185/20186!)
  const canPositions: Array<[number, number, number]> = [
    [1.86, chassisRearZ + 0.3, 0.92], // front-left tall can
    [1.86, chassisRearZ + 0.82, 0.92], // deeper left can
    [0.98, chassisRearZ + 0.28, 0.92], // center-left tall can
    [0.24, chassisRearZ + 0.56, 0.9], // center-right rear can
  ];
  for (const [cx, cz, ch] of canPositions) {
    const can = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.21, 0.21, ch, 26)),
      aluminumCanMat,
    );
    can.position.set(cx, deckTopY + ch / 2, cz);
    chassisGroup.add(can);

    // Top central alignment trimmer hole (dark recess)
    const hole = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.04, 12)),
      innerBlackWoodMat,
    );
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(cx, deckTopY + ch + 0.004, cz);
    chassisGroup.add(hole);
  }

  // Angled Galvanized-Steel Variable Tuning Condenser Housing on upper-left of chassis (BLOSM-849-20185/20187!)
  const tunerBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.78, 0.46)),
    steelChassisMat,
  );
  tunerBox.position.set(1.22, deckTopY + 0.72, chassisRearZ + 0.92);
  tunerBox.rotation.z = -0.32;
  chassisGroup.add(tunerBox);

  // Authentic 1937 4-Deck + 1-Upper Mazda Valve Line-up matching BLOSM-849-20185/20186!
  const filamentMats: THREE.MeshBasicMaterial[] = [];
  const clearValveGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd8d8d4,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  );
  const anodeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.52, metalness: 0.72 }),
  );

  // Helper: Perforated aluminum cooling cap placed atop valves 1 & 3 (exact match to BLOSM-849-20186!)
  const addPerforatedCap = (parent: THREE.Group, y: number, r: number) => {
    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r * 1.06, r * 1.08, 0.24, 24)),
      aluminumCanMat,
    );
    cap.position.y = y;
    parent.add(cap);

    // Ring of tiny black ventilation holes on top of the cap
    const dotGeo = trackGeo(new THREE.CircleGeometry(0.016, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dot = new THREE.Mesh(dotGeo, innerBlackWoodMat);
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(Math.cos(a) * r * 0.65, y + 0.122, Math.sin(a) * r * 0.65);
      parent.add(dot);
    }
  };

  // Valve 1 (Left, worldX = +1.46): Grey metallized AC/TP with perforated aluminum cooling cap
  {
    const vg = new THREE.Group();
    vg.position.set(1.46, deckTopY, chassisRearZ + 0.34);
    chassisGroup.add(vg);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.165, 0.16, 20)), bakeliteKnobMat);
    base.position.y = 0.08;
    vg.add(base);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.15, 0.66, 20)), metallizedValveMat);
    body.position.y = 0.49;
    vg.add(body);
    addPerforatedCap(vg, 0.88, 0.175);
  }

  // Valve 2 (Center, worldX = +0.52): Grey metallized shouldered ACVP2 bottle with black top-cap connector
  {
    const vg = new THREE.Group();
    vg.position.set(0.52, deckTopY, chassisRearZ + 0.32);
    chassisGroup.add(vg);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.15, 0.15, 20)), bakeliteKnobMat);
    base.position.y = 0.075;
    vg.add(base);
    const bottlePts = [
      new THREE.Vector2(0.14, 0.15),
      new THREE.Vector2(0.17, 0.44),
      new THREE.Vector2(0.165, 0.56),
      new THREE.Vector2(0.11, 0.66),
      new THREE.Vector2(0.1, 0.78),
      new THREE.Vector2(0.0, 0.82),
    ];
    const bottle = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bottlePts, 20)), metallizedValveMat);
    vg.add(bottle);
    const topCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.13, 14)), bakeliteKnobMat);
    topCap.position.y = 0.86;
    vg.add(topCap);
  }

  // Valve 3 (Mid-Right, worldX = -0.18): Smoked clear glass AC2/PenDD with glowing heater & perforated aluminum cap!
  {
    const vg = new THREE.Group();
    vg.position.set(-0.18, deckTopY, chassisRearZ + 0.36);
    chassisGroup.add(vg);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.165, 0.17, 0.18, 20)), bakeliteKnobMat);
    base.position.y = 0.09;
    vg.add(base);
    const anode = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.54, 16)), anodeMat);
    anode.position.y = 0.48;
    vg.add(anode);
    const filMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff9434 }));
    filamentMats.push(filMat);
    const fil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10)), filMat);
    fil.position.y = 0.52;
    vg.add(fil);
    const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.165, 0.68, 22)), clearValveGlassMat);
    glass.position.y = 0.52;
    glass.renderOrder = 3;
    vg.add(glass);
    addPerforatedCap(vg, 0.94, 0.2);
  }

  // Valve 4 (Far Right on Chassis, worldX = -0.82): Tall Clear/Silvered UU4 Rectifier with bright warm filament
  {
    const vg = new THREE.Group();
    vg.position.set(-0.82, deckTopY, chassisRearZ + 0.38);
    chassisGroup.add(vg);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.155, 0.16, 0.16, 20)), bakeliteKnobMat);
    base.position.y = 0.08;
    vg.add(base);
    const anode = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.095, 0.52, 16)), anodeMat);
    anode.position.y = 0.46;
    vg.add(anode);
    const filMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff9a38 }));
    filamentMats.push(filMat);
    const fil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.66, 10)), filMat);
    fil.position.y = 0.52;
    vg.add(fil);
    const bulb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.16, 0.44, 8, 18)), clearValveGlassMat);
    bulb.position.y = 0.52;
    bulb.renderOrder = 3;
    vg.add(bulb);
  }

  // Upper Center: White Ceramic AC/ME Magic Eye Rear Socket Mount + Trailing Cloth Wire Harness (BLOSM-849-20185!)
  const eyeRearBracket = new THREE.Group();
  eyeRearBracket.position.set(-0.07, 2.52, 0.12);
  chassisGroup.add(eyeRearBracket);

  const eyeSocketDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 24)),
    ceramicCreamMat,
  );
  eyeSocketDisc.rotation.x = Math.PI / 2 - slantAngle;
  eyeRearBracket.add(eyeSocketDisc);

  const eyeSocketPlug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 16)),
    brownPhenolicMat,
  );
  eyeSocketPlug.rotation.x = Math.PI / 2 - slantAngle;
  eyeSocketPlug.position.z = -0.06;
  eyeRearBracket.add(eyeSocketPlug);

  // Cloth-braided wire loom curving down from the Magic Eye socket into the chassis
  const loomCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 2.48, 0.04),
    new THREE.Vector3(-0.18, 1.98, -0.14),
    new THREE.Vector3(-0.24, 1.18, -0.26),
  ]);
  const loomMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(loomCurve, 18, 0.028, 8, false)),
    brownPhenolicMat,
  );
  chassisGroup.add(loomMesh);

  // Upper Right in Rear View (worldX = -0.94): Large Loudspeaker Wrapped in Pleated Dark Cloth Dust-Shroud (BLOSM-849-20185!)
  const spkShroudGroup = new THREE.Group();
  spkShroudGroup.position.set(-0.96, 2.22, 0.28);
  chassisGroup.add(spkShroudGroup);

  // Pleated cloth dome shroud
  const shroudGeo = trackGeo(new THREE.SphereGeometry(0.86, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const shroudMesh = new THREE.Mesh(shroudGeo, shroudClothMat);
  shroudMesh.rotation.x = -Math.PI / 2;
  shroudMesh.scale.set(1, 0.65, 1);
  spkShroudGroup.add(shroudMesh);

  // Round dark cast-iron magnet pot protruding through center of the cloth shroud
  const magnetPot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.42, 24)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x353736, roughness: 0.56, metalness: 0.62 })),
  );
  magnetPot.rotation.x = Math.PI / 2;
  magnetPot.position.z = -0.44;
  spkShroudGroup.add(magnetPot);

  // Warm interior valve glow light
  const valveGlowLight = new THREE.PointLight(0xff8e2c, 1.35, 3.6, 1.8);
  valveGlowLight.position.set(-0.35, deckTopY + 0.54, chassisRearZ + 0.48);
  chassisGroup.add(valveGlowLight);

  // Authentic White/Ivory Braided Mains Power Cord curving naturally back over the rear table edge
  const cordRadius = 0.032;
  const cordCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.58, 0.34, rearZ + 0.14),
      new THREE.Vector3(-1.76, 0.18, rearZ - 0.28),
      new THREE.Vector3(-2.12, cordRadius + 0.006, rearZ - 0.72),
      new THREE.Vector3(-2.86, cordRadius, -2.95),
      new THREE.Vector3(-3.68, cordRadius, -4.65),
      new THREE.Vector3(-4.32, cordRadius, -6.4),
      new THREE.Vector3(-4.6, cordRadius * 0.85, -7.65),
      new THREE.Vector3(-4.66, 0.004, -7.97),
      new THREE.Vector3(-4.68, -0.045, -8.038),
      new THREE.Vector3(-4.69, -0.26, -8.08),
      new THREE.Vector3(-4.69, -1.15, -8.095),
      new THREE.Vector3(-4.69, -2.5, -8.095),
    ],
    false,
    'centripetal',
    0.5,
  );
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cordCurve, 64, cordRadius, 10, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdedcd5, roughness: 0.72 })),
  );
  cordMesh.castShadow = !isSoftwareGl;
  radioGroup.add(cordMesh);

  // --- 7. Removable Matte-Black L-Slotted Rear Backplate (Exact Match to BLOSM-849-20184!) ---
  const backplateGroup = new THREE.Group();
  radioGroup.add(backplateGroup);

  const backplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.backplateAlbedo,
      alphaMap: textures.backplateAlpha,
      alphaTest: 0.45,
      transparent: true,
      opacity: 1,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
      envMapIntensity: 0.18,
    }),
  );
  const backplateMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(innerW - 0.04, cabH - 0.2)),
    backplateMat,
  );
  backplateMesh.rotation.y = Math.PI;
  backplateMesh.position.set(0, cabH / 2 + 0.02, rearZ + 0.04);
  backplateGroup.add(backplateMesh);

  // 4 Authentic Weathered-Metal Slotted Retaining Clips (2 top, 2 bottom — exact placement from BLOSM-849-20184!)
  const clipGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.075, 0.028));
  for (const [fx, fy] of [
    [-1.46, topY - 0.2],
    [1.46, topY - 0.2],
    [-1.46, 0.14],
    [1.46, 0.14],
  ]) {
    const clip = new THREE.Mesh(clipGeo, weatheredBrassMat);
    clip.position.set(fx, fy, rearZ + 0.025);
    backplateGroup.add(clip);
  }

  // --- Live Visual State Synchronizer ---
  let lastHovered: KnobControlId | null = null;
  const filColorCold = new THREE.Color(0x2e170a);
  const filColorHot = new THREE.Color(0xff9c36);

  const applyVisualState: RadioModelRig['applyVisualState'] = (state) => {
    const glow = Math.max(0, Math.min(1, state.glowFactor));
    const sig = Math.max(0, Math.min(1, state.signalStrength ?? 0.5));
    const backOpen = Math.max(0, Math.min(1, state.backOpenFactor ?? 0));

    // Warm cream-ivory dial & rotating calibration drum backlight (balanced for crisp dark-ink readability)
    dialScaleMat.emissiveIntensity = 0.04 + glow * 0.44;
    drumMat.emissiveIntensity = 0.04 + glow * 0.38;
    dialBulbLeft.intensity = glow * 0.42;
    dialBulbRight.intensity = glow * 0.42;
    pointerWireMat.emissiveIntensity = 0.08 + glow * 0.95;

    // Traveling crimson tuning hairline glides vertically along the Alphabetic Scale
    // AND the real vertical cream calibration drum rotates smoothly in sync with the Tuning knob!
    const dialP = Math.max(0, Math.min(1, state.dialPosition));
    pointerGroup.position.y = THREE.MathUtils.lerp(pointerMinY, pointerMaxY, dialP);
    tuningDrumMesh.rotation.y = state.tuningWheelAngle * 0.35;

    // Working emerald-green AC/ME Magic Eye in top of center copper-brown divider pillar
    eyeBaseGlowMat.opacity = 0.08 + glow * 0.88;
    const closeFrac = sig * glow;
    const wedgeScale = THREE.MathUtils.lerp(1.0, 0.14, closeFrac);
    eyeBladeLeft.scale.set(1, wedgeScale, 1);
    eyeBladeRight.scale.set(1, wedgeScale, 1);

    // Vacuum tube warm-up filaments & rear interior glow
    valveGlowLight.intensity = glow * 1.4;
    for (const fm of filamentMats) {
      fm.color.lerpColors(filColorCold, filColorHot, glow);
    }

    // Smoothly slide & fade matte-black L-slotted rear backplate when Open Back is toggled
    backplateGroup.visible = backOpen < 0.98;
    backplateGroup.position.z = -backOpen * 1.35;
    backplateGroup.position.y = backOpen * 0.22;
    backplateMat.opacity = Math.max(0, 1 - backOpen * 1.25);

    // Knob mechanical rotations
    volumeKnobGroup.rotation.z = -(state.volume - 0.5) * Math.PI * 1.5;
    toneKnobGroup.rotation.z = -(state.tone - 0.5) * Math.PI * 1.35;
    wavebandKnobGroup.rotation.z = state.wavebandAngle;
    tuningKnobGroup.rotation.z = state.tuningWheelAngle;

    // Tactile hover highlight on active 3D knob
    if (state.hoveredKnob !== lastHovered) {
      if (lastHovered) {
        for (const m of knobHighlightMeshes[lastHovered]) {
          m.material = m.userData.defaultMat as THREE.Material;
        }
      }
      if (state.hoveredKnob) {
        for (const m of knobHighlightMeshes[state.hoveredKnob]) {
          m.material = knobHoverMat;
        }
      }
      lastHovered = state.hoveredKnob;
    }
  };

  return {
    root,
    knobs: {
      volume: volumeKnobGroup,
      tone: toneKnobGroup,
      waveband: wavebandKnobGroup,
      tuning: tuningKnobGroup,
    },
    knobHitboxes,
    pointerGroup,
    dialPlateMaterial: dialScaleMat,
    dialBulbLeft,
    dialBulbRight,
    valveMaterials: [],
    valveLight: valveGlowLight,
    pointerMinX: pointerMinY,
    pointerMaxX: pointerMaxY,
    applyVisualState,
    dispose: () => {
      shadowTex.dispose();
      cardTex.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
