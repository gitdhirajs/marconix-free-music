import * as THREE from 'three';
import { KnobControlId, RadioModelRig } from './buildRadioModel';
import { Rsz50Textures } from './rsz50Textures';

/**
 * Clips a 2D line segment (p0 -> p1) against an axis-aligned rectangle [minX, maxX] x [minY, maxY]
 * using Liang-Barsky so diagonal lattice bars terminate cleanly inside the wooden speaker frame.
 */
function clipSegmentToRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): [number, number, number, number] | null {
  let t0 = 0;
  let t1 = 1;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const checks: Array<[number, number]> = [
    [-dx, x0 - minX],
    [dx, maxX - x0],
    [-dy, y0 - minY],
    [dy, maxY - y0],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}

/**
 * Builds the composite procedural 3D wooden 1950s table radio (RSZ-50):
 * - Curved walnut veneer side cheeks with waterfall top-front arch
 * - Slanted reverse-painted dark slate dial glass with glowing green EM4 Magic Eye
 * - Pale oatmeal woven cloth behind a 3D diagonal diamond wood lattice grille
 * - Swooping walnut control valance with 4 dark Bakelite knobs (including tuning finger-dimple)
 * - Authentic perforated kraft-tan rear backplate that slides open to reveal the full
 *   vacuum-tube chassis (5 valves, 2 aluminum IF cans, power transformer, speaker basket & flywheel)
 */
export function buildRsz50Model(
  textures: Rsz50Textures,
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
      bumpScale: 0.012,
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.46,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.36,
    }),
  );

  const innerWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c542e,
      roughness: 0.84,
      metalness: 0.02,
      envMapIntensity: 0.22,
    }),
  );

  const darkWoodTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a2414,
      roughness: 0.52,
      metalness: 0.04,
      envMapIntensity: 0.35,
    }),
  );

  const clothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.clothAlbedo,
      bumpMap: textures.clothBump,
      bumpScale: 0.032,
      roughnessMap: textures.clothRoughness,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.32,
    }),
  );

  const knobBakeliteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b120c,
      roughness: 0.26,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.55,
    }),
  );

  const knobCheckeredMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x221710,
      bumpMap: textures.knobCheckeredBump,
      bumpScale: 0.018,
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.5,
    }),
  );

  const knobHoverMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b2616,
      emissive: 0x5c3610,
      emissiveIntensity: 0.35,
      roughness: 0.24,
      metalness: 0.08,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.65,
    }),
  );

  const steelChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa4acb0,
      roughnessMap: textures.steelRoughness,
      roughness: 0.46,
      metalness: 0.78,
      envMapIntensity: 0.75,
    }),
  );

  const aluminumCanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcfd4d6,
      roughnessMap: textures.steelRoughness,
      roughness: 0.32,
      metalness: 0.88,
      envMapIntensity: 0.85,
    }),
  );

  const speakerBasketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d8d78,
      roughness: 0.58,
      metalness: 0.52,
      envMapIntensity: 0.5,
    }),
  );

  const copperCoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7d4522,
      roughness: 0.48,
      metalness: 0.64,
      envMapIntensity: 0.6,
    }),
  );

  const transformerIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d2926,
      roughness: 0.62,
      metalness: 0.55,
      envMapIntensity: 0.45,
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
  const sGrad = sCtx.createRadialGradient(128, 128, 22, 128, 128, 120);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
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
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.0, 3.6)), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.005, 0);
  root.add(contactShadow);

  // --- Main Radio Assembly (bottom rests flush at y = 0) ---
  const radioGroup = new THREE.Group();
  root.add(radioGroup);

  const cabW = 4.62;
  const cabH = 3.16;
  const cabD = 2.26;
  const footH = 0.07;
  const cheekW = 0.44;
  const innerHalfW = cabW / 2 - cheekW; // 1.87
  const innerW = innerHalfW * 2; // 3.74
  const bottomY = footH; // 0.07
  const topY = footH + cabH; // 3.23
  const frontZ = cabD / 2; // +1.13
  const rearZ = -cabD / 2; // -1.13

  // 4 Low Dark-Wood Cabinet Feet
  const footGeo = trackGeo(new THREE.BoxGeometry(0.46, footH, 0.34));
  const footPositions: Array<[number, number]> = [
    [-cabW / 2 + 0.32, frontZ - 0.3],
    [cabW / 2 - 0.32, frontZ - 0.3],
    [-cabW / 2 + 0.32, rearZ + 0.3],
    [cabW / 2 - 0.32, rearZ + 0.3],
  ];
  for (const [fx, fz] of footPositions) {
    const foot = new THREE.Mesh(footGeo, darkWoodTrimMat);
    foot.position.set(fx, footH / 2, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    radioGroup.add(foot);
  }

  // --- 1. Curved Walnut Side Cheeks / Pillars (Waterfall Front-Top Arch) ---
  const archR = 0.62;
  const cheekProfile = new THREE.Shape();
  // Local (x_local -> world Z, y_local -> world Y) after rotation.y = -Math.PI/2
  cheekProfile.moveTo(rearZ, bottomY);
  cheekProfile.lineTo(frontZ, bottomY);
  cheekProfile.lineTo(frontZ, topY - archR);
  cheekProfile.quadraticCurveTo(frontZ, topY, frontZ - archR, topY);
  cheekProfile.lineTo(rearZ, topY);
  cheekProfile.closePath();

  const cheekGeo = trackGeo(
    new THREE.ExtrudeGeometry(cheekProfile, {
      depth: cheekW - 0.04,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 24,
    }),
  );

  // Normalize UVs on extruded wood so walnut grain flows cleanly without stretching
  const normalizeExtrudeUV = (geo: THREE.BufferGeometry, scale = 0.28) => {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    if (!pos || !uv) return;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, pos.getX(i) * scale + 0.5, pos.getY(i) * scale);
    }
    uv.needsUpdate = true;
  };
  normalizeExtrudeUV(cheekGeo, 0.26);

  const leftCheek = new THREE.Mesh(cheekGeo, walnutMat);
  leftCheek.rotation.y = -Math.PI / 2;
  leftCheek.position.set(-innerHalfW - 0.02, 0, 0);
  leftCheek.castShadow = true;
  leftCheek.receiveShadow = true;
  radioGroup.add(leftCheek);

  const rightCheek = new THREE.Mesh(cheekGeo, walnutMat);
  rightCheek.rotation.y = -Math.PI / 2;
  rightCheek.position.set(cabW / 2 - 0.02, 0, 0);
  rightCheek.castShadow = true;
  rightCheek.receiveShadow = true;
  radioGroup.add(rightCheek);

  // Matte unfinished interior plywood cheek & roof liners (prevents clearcoat specular glare inside open back)
  const innerPlywoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6e4a28,
      map: textures.walnutAlbedo,
      roughness: 0.9,
      metalness: 0.01,
      envMapIntensity: 0.14,
    }),
  );
  const innerWallGeo = trackGeo(new THREE.BoxGeometry(0.03, cabH - 0.24, cabD - 0.62));
  const leftInnerWall = new THREE.Mesh(innerWallGeo, innerPlywoodMat);
  leftInnerWall.position.set(-innerHalfW + 0.012, bottomY + cabH / 2, rearZ + (cabD - 0.62) / 2 + 0.04);
  leftInnerWall.receiveShadow = true;
  radioGroup.add(leftInnerWall);

  const rightInnerWall = new THREE.Mesh(innerWallGeo, innerPlywoodMat);
  rightInnerWall.position.set(innerHalfW - 0.012, bottomY + cabH / 2, rearZ + (cabD - 0.62) / 2 + 0.04);
  rightInnerWall.receiveShadow = true;
  radioGroup.add(rightInnerWall);

  // --- 2. Top Roof Panel, Rounded Brow Bar, Lower Bolster Lip, and Bottom Wood Floor ---
  // Top roof panel spanning between cheeks behind the curved front arch
  const topRoofGeo = trackGeo(new THREE.BoxGeometry(innerW + 0.02, 0.14, cabD - archR + 0.06));
  const topRoof = new THREE.Mesh(topRoofGeo, walnutMat);
  topRoof.position.set(0, topY - 0.07, rearZ + (cabD - archR + 0.06) / 2);
  topRoof.castShadow = true;
  topRoof.receiveShadow = true;
  radioGroup.add(topRoof);

  // Matte roof underside liner visible when viewing the open chassis from behind
  const roofUnderLiner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW - 0.02, 0.025, cabD - archR - 0.04)),
    innerPlywoodMat,
  );
  roofUnderLiner.position.set(0, topY - 0.15, rearZ + (cabD - archR) / 2 + 0.02);
  radioGroup.add(roofUnderLiner);

  // Upper wooden brow rail above the slanted dial glass (follows top-front arch)
  const browProfile = new THREE.Shape();
  browProfile.moveTo(frontZ - archR - 0.06, topY);
  browProfile.quadraticCurveTo(frontZ - 0.28, topY, frontZ - 0.32, topY - 0.26);
  browProfile.lineTo(frontZ - 0.44, topY - 0.28);
  browProfile.lineTo(frontZ - archR - 0.06, topY - 0.14);
  browProfile.closePath();

  const browGeo = trackGeo(
    new THREE.ExtrudeGeometry(browProfile, {
      depth: innerW,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  normalizeExtrudeUV(browGeo, 0.32);
  const browMesh = new THREE.Mesh(browGeo, walnutMat);
  browMesh.rotation.y = -Math.PI / 2;
  browMesh.position.set(innerHalfW, 0, 0);
  browMesh.castShadow = true;
  browMesh.receiveShadow = true;
  radioGroup.add(browMesh);

  // Lower horizontal rounded wooden dial bolster lip (separates slanted dial from diamond grille)
  const bolsterGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, innerW + 0.02, 24));
  const bolsterMesh = new THREE.Mesh(bolsterGeo, walnutMat);
  bolsterMesh.rotation.z = Math.PI / 2;
  bolsterMesh.position.set(0, 2.34, frontZ - 0.1);
  bolsterMesh.castShadow = true;
  bolsterMesh.receiveShadow = true;
  radioGroup.add(bolsterMesh);

  // Backing wooden bridge directly behind the bolster so no light leaks into speaker bay
  const bolsterBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW + 0.02, 0.22, 0.26)),
    innerWoodMat,
  );
  bolsterBack.position.set(0, 2.34, frontZ - 0.24);
  radioGroup.add(bolsterBack);

  // Bottom horizontal wooden cabinet floor (visible in open rear photo 3)
  const floorMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW + 0.04, 0.14, cabD)),
    innerWoodMat,
  );
  floorMesh.position.set(0, bottomY + 0.07, 0);
  floorMesh.receiveShadow = true;
  radioGroup.add(floorMesh);

  // Interior vertical wood speaker baffle board (behind speaker cloth, visible from open rear)
  const baffleMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW, 2.02, 0.08)),
    innerWoodMat,
  );
  baffleMesh.position.set(0, 1.24, frontZ - 0.3);
  radioGroup.add(baffleMesh);

  // --- 3. Slanted Reverse-Painted Glass Dial + Vertical Needle + EM4 Magic Eye ---
  const dialW = innerW - 0.04; // 3.70
  const dialH = 0.68;
  const dialTilt = -0.56; // ~32 deg backward slant matching photo 1

  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 2.68, frontZ - 0.27);
  dialGroup.rotation.x = dialTilt;
  radioGroup.add(dialGroup);

  // Dark recessed metal trim bezel framing the slanted glass
  const dialFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dialW + 0.04, dialH + 0.05, 0.06)),
    darkWoodTrimMat,
  );
  dialFrame.position.z = -0.036;
  dialGroup.add(dialFrame);

  // Reverse-painted dial plate (dark smoked slate + warm backlit typography)
  const dialPlateMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.dialAlbedo,
      emissive: 0xffd28c,
      emissiveMap: textures.dialEmissive,
      emissiveIntensity: 0.72,
      roughness: 0.34,
      metalness: 0.04,
      envMapIntensity: 0.35,
    }),
  );
  const dialPlateMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(dialW, dialH)),
    dialPlateMaterial,
  );
  dialGroup.add(dialPlateMesh);

  // Sliding vertical silver-white needle gliding across the slanted scale
  // Canvas xMin=355, xMax=1643 on W=2048 mapped cleanly to dialW=3.70
  const pointerMinX = (355 / 2048 - 0.5) * dialW;
  const pointerMaxX = (1643 / 2048 - 0.5) * dialW;

  const pointerGroup = new THREE.Group();
  pointerGroup.position.set(0, 0, 0.012);
  dialGroup.add(pointerGroup);

  const needleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f0e4,
      emissive: 0xffe4b0,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.4,
    }),
  );
  const needleShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, dialH - 0.08, 0.01)), needleMat);
  pointerGroup.add(needleShaft);

  // Small brass slider carriage clip at top edge of needle
  const needleClip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.045, 0.02)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2a15a,
        roughness: 0.35,
        metalness: 0.75,
      }),
    ),
  );
  needleClip.position.y = dialH / 2 - 0.04;
  pointerGroup.add(needleClip);

  // --- Working Glowing Green EM4 Magic Eye Tuning Indicator ---
  // Exact pixel alignment with the circular bezel drawn on the dial canvas (eyeX=1786, eyeY=286.7)
  const magicEyeX = (1786 / 2048 - 0.5) * dialW;
  const magicEyeY = (0.5 - 286.7 / 512) * dialH;

  const magicEyeGroup = new THREE.Group();
  magicEyeGroup.position.set(magicEyeX, magicEyeY, 0.008);
  dialGroup.add(magicEyeGroup);

  const magicEyePhosphorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e5c2c,
      emissive: 0x2cff66,
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.05,
    }),
  );
  const magicEyeDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.052, 24)),
    magicEyePhosphorMat,
  );
  magicEyeGroup.add(magicEyeDisc);

  // Dark cathode center button inside the EM4 green eye
  const magicEyeCenter = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.017, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.45, metalness: 0.35 })),
  );
  magicEyeCenter.position.z = 0.003;
  magicEyeGroup.add(magicEyeCenter);

  // Dynamic dark shadow leaves (left & right wedge shutters that narrow tightly on station lock)
  const shadowLeafMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0b1f10,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const shadowLeafGeo = trackGeo(new THREE.PlaneGeometry(0.05, 0.045));
  const leftShadowLeaf = new THREE.Mesh(shadowLeafGeo, shadowLeafMat);
  leftShadowLeaf.position.set(-0.025, 0, 0.002);
  magicEyeGroup.add(leftShadowLeaf);

  const rightShadowLeaf = new THREE.Mesh(shadowLeafGeo, shadowLeafMat);
  rightShadowLeaf.position.set(0.025, 0, 0.002);
  magicEyeGroup.add(rightShadowLeaf);

  // Clear outer specular glass pane (zero transmission -> crystal clear across all GPUs)
  const coverGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.02,
      transparent: true,
      opacity: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      envMapIntensity: 0.85,
    }),
  );
  const coverGlassMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(dialW, dialH)),
    coverGlassMat,
  );
  coverGlassMesh.position.z = 0.024;
  coverGlassMesh.renderOrder = 4;
  dialGroup.add(coverGlassMesh);

  // Warm edge-mounted incandescent dial pilot lights
  const dialBulbLeft = new THREE.PointLight(0xffbe68, 0.35, 3.0, 2);
  dialBulbLeft.position.set(-1.35, 2.75, frontZ - 0.14);
  radioGroup.add(dialBulbLeft);

  const dialBulbRight = new THREE.PointLight(0xffbe68, 0.35, 3.0, 2);
  dialBulbRight.position.set(1.35, 2.75, frontZ - 0.14);
  radioGroup.add(dialBulbRight);

  // --- 4. Woven Oatmeal Speaker Cloth + 3D Diagonal Diamond Wood Lattice Grille ---
  const grilleMinX = -innerHalfW + 0.02;
  const grilleMaxX = innerHalfW - 0.02;
  const grilleMinY = 0.32;
  const grilleMaxY = 2.24;
  const grilleW = grilleMaxX - grilleMinX;
  const grilleH = grilleMaxY - grilleMinY;
  const grilleCenterY = (grilleMinY + grilleMaxY) / 2;

  const clothMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(grilleW, grilleH)),
    clothMat,
  );
  clothMesh.position.set(0, grilleCenterY, frontZ - 0.19);
  clothMesh.receiveShadow = true;
  radioGroup.add(clothMesh);

  // 3D Diagonal Crisscross Diamond Lattice Bars (45 deg & -45 deg clipped cleanly to frame)
  const latticeGroup = new THREE.Group();
  latticeGroup.position.z = frontZ - 0.165;
  radioGroup.add(latticeGroup);

  const latticeSpacing = 0.34;
  const barThickness = 0.022;
  const barDepth = 0.028;

  for (const slope of [1, -1]) {
    // Line y = slope * x + c
    for (let c = -3.8; c <= 5.4; c += latticeSpacing) {
      const xStart = -4.0;
      const yStart = slope * xStart + c;
      const xEnd = 4.0;
      const yEnd = slope * xEnd + c;
      const clipped = clipSegmentToRect(
        xStart,
        yStart,
        xEnd,
        yEnd,
        grilleMinX,
        grilleMaxX,
        grilleMinY,
        grilleMaxY,
      );
      if (!clipped) continue;
      const [ax, ay, bx, by] = clipped;
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 0.06) continue;

      const barGeo = trackGeo(new THREE.BoxGeometry(len, barThickness, barDepth));
      const bar = new THREE.Mesh(barGeo, darkWoodTrimMat);
      bar.position.set((ax + bx) / 2, (ay + by) / 2, 0);
      bar.rotation.z = Math.atan2(by - ay, bx - ax);
      bar.castShadow = !isSoftwareGl;
      bar.receiveShadow = true;
      latticeGroup.add(bar);
    }
  }

  // Thin dark wooden perimeter inner bead framing the diamond cloth opening
  const frameTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(grilleW + 0.02, 0.035, 0.04)),
    darkWoodTrimMat,
  );
  frameTop.position.set(0, grilleMaxY, frontZ - 0.16);
  radioGroup.add(frameTop);

  // --- 5. Sculpted Swooping Lower Walnut Valance / Control Apron ---
  // Exact iconic U-dip silhouette from photo 1: rises on left & right shoulders, dips in center
  const valanceShape = new THREE.Shape();
  valanceShape.moveTo(-innerHalfW - 0.02, bottomY);
  valanceShape.lineTo(innerHalfW + 0.02, bottomY);
  valanceShape.lineTo(innerHalfW + 0.02, 0.88);
  valanceShape.bezierCurveTo(1.22, 0.86, 0.98, 0.72, 0.68, 0.44);
  valanceShape.bezierCurveTo(0.46, 0.34, 0.2, 0.40, 0.0, 0.41);
  valanceShape.bezierCurveTo(-0.2, 0.40, -0.46, 0.34, -0.68, 0.44);
  valanceShape.bezierCurveTo(-0.98, 0.72, -1.22, 0.86, -innerHalfW - 0.02, 0.88);
  valanceShape.closePath();

  const valanceGeo = trackGeo(
    new THREE.ExtrudeGeometry(valanceShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 4,
      curveSegments: 24,
    }),
  );
  normalizeExtrudeUV(valanceGeo, 0.3);

  const valanceMesh = new THREE.Mesh(valanceGeo, walnutMat);
  valanceMesh.position.set(0, 0, frontZ - 0.16);
  valanceMesh.castShadow = true;
  valanceMesh.receiveShadow = true;
  radioGroup.add(valanceMesh);

  // Dark accent inlay edging along the swooping top contour of the valance
  const contourPts = valanceShape.getSpacedPoints(72).filter((p) => p.y > bottomY + 0.05);
  if (contourPts.length > 4) {
    const curve3 = new THREE.CatmullRomCurve3(
      contourPts.map((p) => new THREE.Vector3(p.x, p.y, frontZ - 0.015)),
    );
    const inlayGeo = trackGeo(new THREE.TubeGeometry(curve3, 56, 0.014, 6, false));
    const inlayMesh = new THREE.Mesh(inlayGeo, darkWoodTrimMat);
    radioGroup.add(inlayMesh);
  }

  // --- 6. Four Authentic Dark Bakelite Knobs along the Bottom Valance ---
  const knobs = {} as Record<KnobControlId, THREE.Object3D>;
  const knobHitboxes: THREE.Mesh[] = [];
  const knobHighlightTargets: Record<KnobControlId, { mesh: THREE.Mesh; baseMat: THREE.Material }> =
    {} as Record<KnobControlId, { mesh: THREE.Mesh; baseMat: THREE.Material }>;

  const hitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      visible: false,
    }),
  );

  // Large checkered round Bakelite dish knob builder (Far Left Volume & Far Right Tuning)
  const buildLargeCheckeredKnob = (
    id: KnobControlId,
    posX: number,
    posY: number,
    withSpinnerDimple: boolean,
  ) => {
    const group = new THREE.Group();
    group.position.set(posX, posY, frontZ + 0.01);
    radioGroup.add(group);

    // Subtle dark bezel ring flush against the walnut valance
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.25, 0.26, 0.04, 32)),
      knobBakeliteMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.015;
    group.add(collar);

    // Rotating checkered Bakelite body
    const rotor = new THREE.Group();
    rotor.position.z = 0.02;
    group.add(rotor);

    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.225, 0.24, 0.14, 36)),
      knobCheckeredMat,
    );
    drum.rotation.x = Math.PI / 2;
    drum.position.z = 0.07;
    drum.castShadow = true;
    rotor.add(drum);

    // Slightly domed checkered front cap
    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.215, 0.225, 0.025, 36)),
      knobCheckeredMat,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.145;
    rotor.add(cap);

    // Glossy outer bevel ring on front face
    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.215, 0.014, 12, 36)),
      knobBakeliteMat,
    );
    rim.position.z = 0.152;
    rotor.add(rim);

    if (withSpinnerDimple) {
      // Iconic AGA recessed eccentric finger-spinner dimple on the right tuning knob!
      const dimpleRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.068, 0.012, 10, 24)),
        knobBakeliteMat,
      );
      dimpleRim.position.set(0.075, -0.075, 0.156);
      rotor.add(dimpleRim);

      const dimpleCup = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.064, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        knobBakeliteMat,
      );
      dimpleCup.rotation.x = -Math.PI / 2;
      dimpleCup.position.set(0.075, -0.075, 0.165);
      rotor.add(dimpleCup);
    } else {
      // Subtle engraved dot marker on the volume knob so rotation reads clearly
      const dot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.45 })),
      );
      dot.rotation.x = Math.PI / 2;
      dot.position.set(0, 0.14, 0.156);
      rotor.add(dot);
    }

    // Generous raycast hitbox for effortless dragging & wheel scrolling
    const hitbox = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.29, 0.29, 0.28, 20)),
      hitboxMat,
    );
    hitbox.rotation.x = Math.PI / 2;
    hitbox.position.z = 0.1;
    hitbox.userData.knobId = id;
    group.add(hitbox);

    knobs[id] = rotor;
    knobHitboxes.push(hitbox);
    knobHighlightTargets[id] = { mesh: rim, baseMat: knobBakeliteMat };
  };

  // Smaller sculpted dark Bakelite teardrop/fin lever knob builder (Inner Left Tone & Inner Right Band)
  const buildSmallLeverKnob = (id: KnobControlId, posX: number, posY: number) => {
    const group = new THREE.Group();
    group.position.set(posX, posY, frontZ + 0.01);
    radioGroup.add(group);

    const rotor = new THREE.Group();
    rotor.position.z = 0.02;
    group.add(rotor);

    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.125, 0.145, 0.12, 28)),
      knobBakeliteMat,
    );
    base.rotation.x = Math.PI / 2;
    base.position.z = 0.06;
    base.castShadow = true;
    rotor.add(base);

    // Sculpted teardrop Bakelite grip fin (matching the two inner knobs in photo 1)
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.04, -0.105);
    finShape.quadraticCurveTo(0, -0.13, 0.04, -0.105);
    finShape.lineTo(0.026, 0.135);
    finShape.quadraticCurveTo(0, 0.165, -0.026, 0.135);
    finShape.closePath();

    const finGeo = trackGeo(
      new THREE.ExtrudeGeometry(finShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.014,
        bevelSegments: 3,
      }),
    );
    const finMesh = new THREE.Mesh(finGeo, knobBakeliteMat);
    finMesh.position.z = 0.08;
    finMesh.castShadow = true;
    rotor.add(finMesh);

    const hitbox = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.28, 18)),
      hitboxMat,
    );
    hitbox.rotation.x = Math.PI / 2;
    hitbox.position.z = 0.1;
    hitbox.userData.knobId = id;
    group.add(hitbox);

    knobs[id] = rotor;
    knobHitboxes.push(hitbox);
    knobHighlightTargets[id] = { mesh: finMesh, baseMat: knobBakeliteMat };
  };

  buildLargeCheckeredKnob('volume', -1.64, 0.54, false);
  buildSmallLeverKnob('tone', -1.06, 0.53);
  buildSmallLeverKnob('waveband', 1.06, 0.53);
  buildLargeCheckeredKnob('tuning', 1.64, 0.54, true);

  // --- 7. Full Museum-Grade Open-Chassis Interior (Matches Photo 3!) ---
  const chassisGroup = new THREE.Group();
  radioGroup.add(chassisGroup);

  // Brushed galvanized steel chassis deck along the bottom interior
  const deckH = 0.44;
  const deckD = 1.48;
  const deckY = bottomY + 0.14 + deckH / 2; // 0.43
  const deckZ = rearZ + 0.16 + deckD / 2; // -0.23
  const deckMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(innerW - 0.08, deckH, deckD)),
    steelChassisMat,
  );
  deckMesh.position.set(0, deckY, deckZ);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  chassisGroup.add(deckMesh);

  // Rear chassis socket plates (Antenna/Earth on right from front = left from rear, Phono, Ext Speaker, Mains block)
  const rearDeckFaceZ = deckZ - deckD / 2 - 0.01;
  const addSocketPlate = (x: number, y: number, w: number, h: number, holes: number) => {
    const plate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, h, 0.025)),
      darkWoodTrimMat,
    );
    plate.position.set(x, y, rearDeckFaceZ);
    chassisGroup.add(plate);
    const holeGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.032, 12));
    for (let i = 0; i < holes; i++) {
      const hx = holes === 1 ? 0 : (i - (holes - 1) / 2) * (w * 0.46);
      const socket = new THREE.Mesh(holeGeo, knobBakeliteMat);
      socket.rotation.x = Math.PI / 2;
      socket.position.set(x + hx, y, rearDeckFaceZ - 0.008);
      chassisGroup.add(socket);
    }
  };
  // Note: viewing from the rear (+X is left of rear photo, -X is right of rear photo)
  addSocketPlate(1.42, deckY + 0.07, 0.16, 0.14, 1); // ANT
  addSocketPlate(1.42, deckY - 0.08, 0.16, 0.14, 1); // GND
  addSocketPlate(0.66, deckY - 0.02, 0.34, 0.13, 2); // PHONO
  addSocketPlate(-0.62, deckY - 0.02, 0.34, 0.13, 2); // EXT SPK

  // Brown Bakelite vertical mains fuse/voltage selector block on rear-right (-X)
  const mainsBlock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.62, 0.18)),
    darkWoodTrimMat,
  );
  mainsBlock.position.set(-1.05, deckY + 0.22, rearDeckFaceZ + 0.04);
  chassisGroup.add(mainsBlock);

  // Large Circular Olive-Grey Stamped Steel Speaker Basket & Magnet (Center of interior, photo 3)
  const speakerGroup = new THREE.Group();
  speakerGroup.position.set(-0.08, 1.48, frontZ - 0.36);
  chassisGroup.add(speakerGroup);

  const basketRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.76, 0.048, 12, 36)),
    speakerBasketMat,
  );
  speakerGroup.add(basketRim);

  const basketCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.75, 0.28, 0.42, 32, 1, true)),
    speakerBasketMat,
  );
  basketCone.rotation.x = Math.PI / 2;
  basketCone.position.z = -0.21;
  speakerGroup.add(basketCone);

  const magnetHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.25, 0.27, 0.28, 24)),
    copperCoilMat,
  );
  magnetHousing.rotation.x = Math.PI / 2;
  magnetHousing.position.z = -0.46;
  speakerGroup.add(magnetHousing);

  // Large White/Silver Tuning Capacitor Flywheel Pulley (left side of rear photo = +X in world)
  // Rotates dynamically when tuning!
  const tuningPulley = new THREE.Group();
  tuningPulley.position.set(1.12, 1.62, frontZ - 0.56);
  chassisGroup.add(tuningPulley);

  const pulleyDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.045, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd9ddd8,
        roughness: 0.42,
        metalness: 0.35,
      }),
    ),
  );
  pulleyDisc.rotation.x = Math.PI / 2;
  tuningPulley.add(pulleyDisc);

  // Pulley spoke slots so its rotation is visibly readable in Rear Valves open-back view
  const spokeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3d3c, roughness: 0.6 }));
  for (let s = 0; s < 3; s++) {
    const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.36, 0.055)), spokeMat);
    spoke.rotation.z = (s * Math.PI * 2) / 3;
    tuningPulley.add(spoke);
  }

  // Two Tall Brushed-Aluminum Rectangular IF Transformer Cans (exact iconic feature of photo 3!)
  const deckTopY = bottomY + 0.14 + deckH; // 0.65
  const addIfCan = (x: number, z: number, w: number, h: number, d: number) => {
    const can = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), aluminumCanMat);
    can.position.set(x, deckTopY + h / 2, z);
    can.castShadow = true;
    chassisGroup.add(can);
    // Small alignment trimmer holes on rear face
    for (let k = 0; k < 2; k++) {
      const hole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 12)),
        knobBakeliteMat,
      );
      hole.rotation.x = Math.PI / 2;
      hole.position.set(x, deckTopY + h * (0.35 + k * 0.3), z - d / 2 - 0.005);
      chassisGroup.add(hole);
    }
  };
  addIfCan(0.95, deckZ - 0.25, 0.42, 0.92, 0.40);
  addIfCan(0.18, deckZ - 0.26, 0.30, 0.88, 0.32);

  // Heavy Laminated Steel & Copper Power Transformer (right side of rear photo = -X in world)
  const pwrTrans = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.62)),
    transformerIronMat,
  );
  pwrTrans.position.set(-1.32, deckTopY + 0.36, deckZ + 0.12);
  pwrTrans.castShadow = true;
  chassisGroup.add(pwrTrans);

  const pwrCoil = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.68)),
    copperCoilMat,
  );
  pwrCoil.position.set(-1.32, deckTopY + 0.36, deckZ + 0.12);
  chassisGroup.add(pwrCoil);

  // Five Glowing Glass Vacuum Tubes (ECH21 / EBL21 / AZ1) + 1 Mounted EM4 Tube behind Dial
  const valveMaterials: THREE.MeshStandardMaterial[] = [];
  const valveGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe8c8,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.32,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  );
  const valveBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x261d17,
      roughness: 0.55,
      metalness: 0.3,
    }),
  );
  const anodePlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x45494d,
      roughness: 0.55,
      metalness: 0.72,
    }),
  );

  const valveSpecs: Array<{ x: number; y: number; z: number; r: number; h: number }> = [
    { x: 1.48, y: deckTopY, z: deckZ + 0.14, r: 0.11, h: 0.54 }, // RF/Osc
    { x: 0.56, y: deckTopY, z: deckZ - 0.12, r: 0.12, h: 0.60 }, // ECH21
    { x: -0.05, y: deckTopY, z: deckZ + 0.04, r: 0.12, h: 0.64 }, // ECH21 #2
    { x: -0.36, y: deckTopY, z: deckZ - 0.14, r: 0.12, h: 0.56 }, // EBL21
    { x: -0.78, y: deckTopY, z: deckZ - 0.02, r: 0.17, h: 0.86 }, // Tall AZ1 Rectifier (photo 3!)
  ];

  for (const vs of valveSpecs) {
    const vGroup = new THREE.Group();
    vGroup.position.set(vs.x, vs.y, vs.z);
    chassisGroup.add(vGroup);

    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(vs.r * 1.04, vs.r * 1.08, 0.13, 18)),
      valveBaseMat,
    );
    base.position.y = 0.065;
    vGroup.add(base);

    const anode = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(vs.r * 0.55, vs.r * 0.55, vs.h * 0.52, 12)),
      anodePlateMat,
    );
    anode.position.y = 0.13 + vs.h * 0.34;
    vGroup.add(anode);

    const filMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffaa44,
        emissive: 0xff6b14,
        emissiveIntensity: 2.0,
        roughness: 0.3,
      }),
    );
    valveMaterials.push(filMat);

    const filament = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(vs.r * 0.24, vs.r * 0.3, vs.h * 0.68, 10)),
      filMat,
    );
    filament.position.y = 0.13 + vs.h * 0.38;
    vGroup.add(filament);

    const glass = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(vs.r, vs.h * 0.56, 8, 18)),
      valveGlassMat,
    );
    glass.position.y = 0.13 + vs.h * 0.44;
    glass.renderOrder = 3;
    vGroup.add(glass);
  }

  // EM4 Magic Eye rear glass tube mounted on top-left bracket (seen top-left in photo 3!)
  const em4RearTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.42, 16)),
    valveGlassMat,
  );
  em4RearTube.rotation.x = Math.PI / 2 - 0.56;
  em4RearTube.position.set(1.32, 2.38, frontZ - 0.64);
  chassisGroup.add(em4RearTube);

  // Horizontal dial rail & twisted cloth dial-lamp wiring across top interior (photo 3)
  const dialRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, innerW - 0.2, 10)),
    steelChassisMat,
  );
  dialRail.rotation.z = Math.PI / 2;
  dialRail.position.set(0, 2.52, frontZ - 0.62);
  chassisGroup.add(dialRail);

  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.32, 2.32, frontZ - 0.68),
    new THREE.Vector3(0.65, 2.74, frontZ - 0.72),
    new THREE.Vector3(-0.35, 2.74, frontZ - 0.72),
    new THREE.Vector3(-1.18, 1.35, deckZ + 0.12),
  ]);
  const wireMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(wireCurve, 24, 0.018, 6, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x8b7b63, roughness: 0.9 })),
  );
  chassisGroup.add(wireMesh);

  // Warm orange glow inside the vacuum tube chassis
  const valveLight = new THREE.PointLight(0xff7d26, 1.15, 3.2, 2);
  valveLight.position.set(0.05, 1.15, deckZ - 0.18);
  chassisGroup.add(valveLight);

  // --- 8. Removable Perforated Tan Hardboard Rear Backplate (Matches Photo 2!) ---
  const backplateGroup = new THREE.Group();
  backplateGroup.position.set(0, bottomY + cabH / 2 - 0.02, rearZ + 0.045);
  radioGroup.add(backplateGroup);

  const backplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.backplateAlbedo,
      alphaMap: textures.backplateAlpha,
      alphaTest: 0.45,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
      envMapIntensity: 0.24,
    }),
  );

  const backplateMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(innerW + 0.06, cabH - 0.18)),
    backplateMat,
  );
  backplateMesh.rotation.y = Math.PI; // Faces rear (-Z)
  backplateMesh.receiveShadow = true;
  backplateGroup.add(backplateMesh);

  // Two authentic steel swivel turn-clips holding bottom of rear hardboard panel
  const clipGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.025));
  for (const cx of [-0.95, 0.95]) {
    const clip = new THREE.Mesh(clipGeo, steelChassisMat);
    clip.position.set(cx, -(cabH - 0.18) / 2 + 0.09, -0.02);
    clip.rotation.z = cx < 0 ? 0.35 : -0.35;
    backplateGroup.add(clip);
  }

  // Rubber strain-relief grommet + braided vintage mains power cord curving back over the rear table edge
  const grommetGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.076, 0.09, 12));
  grommetGeo.rotateX(Math.PI / 2);
  const grommetMesh = new THREE.Mesh(grommetGeo, knobBakeliteMat);
  grommetMesh.position.set(-1.45, bottomY + 0.38, rearZ + 0.01);
  radioGroup.add(grommetMesh);

  const cordRadius = 0.03;
  const cordCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.45, bottomY + 0.38, rearZ + 0.04),
      new THREE.Vector3(-1.62, bottomY + 0.2, rearZ - 0.28),
      new THREE.Vector3(-1.98, cordRadius + 0.006, rearZ - 0.68),
      new THREE.Vector3(-2.72, cordRadius, -2.85),
      new THREE.Vector3(-3.55, cordRadius, -4.55),
      new THREE.Vector3(-4.22, cordRadius, -6.35),
      new THREE.Vector3(-4.52, cordRadius * 0.85, -7.65),
      new THREE.Vector3(-4.58, 0.004, -7.97),
      new THREE.Vector3(-4.6, -0.045, -8.035),
      new THREE.Vector3(-4.61, -0.26, -8.075),
      new THREE.Vector3(-4.61, -1.15, -8.09),
      new THREE.Vector3(-4.61, -2.5, -8.09),
    ],
    false,
    'centripetal',
    0.5,
  );
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cordCurve, 64, cordRadius, 10, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.88, metalness: 0.04 })),
  );
  cordMesh.castShadow = !isSoftwareGl;
  radioGroup.add(cordMesh);

  // --- Dynamic Visual Update Function (zero allocations inside render loop) ---
  const applyVisualState: RadioModelRig['applyVisualState'] = ({
    dialPosition,
    volume,
    tone,
    wavebandAngle,
    tuningWheelAngle,
    glowFactor,
    hoveredKnob,
    signalStrength = 0.85,
    backOpenFactor = 0,
  }) => {
    // 1. Sliding vertical white needle across slanted dial glass + spinning interior tuning pulley
    pointerGroup.position.x = THREE.MathUtils.lerp(pointerMinX, pointerMaxX, dialPosition);
    tuningPulley.rotation.z = tuningWheelAngle * 0.45;

    // 2. Knob rotations
    knobs.volume.rotation.z = THREE.MathUtils.lerp(2.1, -2.1, volume);
    knobs.tone.rotation.z = THREE.MathUtils.lerp(1.5, -1.5, tone);
    knobs.waveband.rotation.z = wavebandAngle;
    knobs.tuning.rotation.z = tuningWheelAngle;

    // 3. Incandescent dial lamps, glowing green EM4 Magic Eye & vacuum tubes
    const g = THREE.MathUtils.clamp(glowFactor, 0, 1);
    const sig = THREE.MathUtils.clamp(signalStrength, 0, 1);

    dialPlateMaterial.emissiveIntensity = 0.03 + g * 0.74;
    dialBulbLeft.intensity = g * 0.36;
    dialBulbRight.intensity = g * 0.36;
    valveLight.intensity = g * 1.25;

    // EM4 Magic Eye narrows dark shadow shutters tightly when locked on a station!
    magicEyePhosphorMat.emissiveIntensity = g * (1.2 + sig * 1.1);
    const shadowScaleY = g > 0.05 ? THREE.MathUtils.lerp(1.05, 0.14, sig) : 1.1;
    leftShadowLeaf.scale.y = shadowScaleY;
    rightShadowLeaf.scale.y = shadowScaleY;

    for (let i = 0; i < valveMaterials.length; i++) {
      valveMaterials[i].emissiveIntensity = 0.06 + g * 2.25;
    }

    // 4. Smoothly slide/fade open the perforated rear hardboard panel when inspecting chassis
    const open = THREE.MathUtils.clamp(backOpenFactor, 0, 1);
    backplateGroup.position.x = open * 2.45;
    backplateGroup.position.z = rearZ + 0.045 - open * 0.55;
    backplateMat.opacity = Math.max(0, 1 - open * 1.25);
    backplateGroup.visible = open < 0.92;

    // 5. Subtle warm highlight when hovering an interactive 3D knob
    const ids: KnobControlId[] = ['volume', 'tone', 'waveband', 'tuning'];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const target = knobHighlightTargets[id];
      target.mesh.material = hoveredKnob === id ? knobHoverMat : target.baseMat;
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
      shadowTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
