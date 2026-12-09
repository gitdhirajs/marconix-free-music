import * as THREE from 'three';
import { KnobControlId, RadioModelRig } from './buildRadioModel';
import { Pt378Textures } from './pt378Textures';

/**
 * Creates the iconic 1961 PT378 gently bowed cushioned pillow-rectangle 2D contour
 * centered at (0, 0).
 */
function createPillowShape(
  w: number,
  h: number,
  cornerR: number,
  bowX: number,
  bowY: number,
): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(cornerR, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.quadraticCurveTo(0, -hh - bowY, hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.quadraticCurveTo(hw + bowX, 0, hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.quadraticCurveTo(0, hh + bowY, -hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.quadraticCurveTo(-hw - bowX, 0, -hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

/**
 * Helper to create a matching THREE.Path hole for hollow ExtrudeGeometry shells.
 */
function createPillowPath(
  w: number,
  h: number,
  cornerR: number,
  bowX: number,
  bowY: number,
): THREE.Path {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(cornerR, hw * 0.45, hh * 0.45);
  const path = new THREE.Path();

  path.moveTo(-hw + r, -hh);
  path.quadraticCurveTo(0, -hh - bowY, hw - r, -hh);
  path.quadraticCurveTo(hw, -hh, hw, -hh + r);
  path.quadraticCurveTo(hw + bowX, 0, hw, hh - r);
  path.quadraticCurveTo(hw, hh, hw - r, hh);
  path.quadraticCurveTo(0, hh + bowY, -hw + r, hh);
  path.quadraticCurveTo(-hw, hh, -hw, hh - r);
  path.quadraticCurveTo(-hw - bowX, 0, -hw, -hh + r);
  path.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return path;
}

/**
 * Normalizes ShapeGeometry UVs from [-w/2, w/2] x [-h/2, h/2] to [0, 1] x [0, 1]
 * so repeating textures (like perforated speaker grille) map cleanly.
 */
function normalizeShapeUVs(geo: THREE.BufferGeometry, w: number, h: number): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + w / 2) / w, (y + h / 2) / h);
  }
  uv.needsUpdate = true;
}

/**
 * Builds the 1961 red-and-cream Rexine portable transistor radio (PT378) modeled directly from
 * Snellings Museum photographs (BLOSM-839-20181 through BLOSM-839-20186).
 *
 * Dimensions: W = 4.30, H = 2.48 (+ arched carrying strap to y ≈ 3.08), D = 1.44.
 * Grounded cleanly on the dark studio sideboard at y = 0.
 */
export function buildPt378Model(
  textures: Pt378Textures,
  isSoftwareGl: boolean,
): RadioModelRig {
  const root = new THREE.Group();
  root.name = 'VintagePt378Root';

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
  const redRexineMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.redRexineAlbedo,
      bumpMap: textures.redRexineBump,
      bumpScale: 0.016,
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42,
    }),
  );

  const creamRexineMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: textures.creamRexineAlbedo,
      bumpMap: textures.creamRexineBump,
      bumpScale: 0.014,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.16,
      clearcoatRoughness: 0.48,
    }),
  );

  const creamPipingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.42,
      metalness: 0.02,
    }),
  );

  const grilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grilleAlbedo,
      bumpMap: textures.grilleBump,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.22,
    }),
  );

  const weatheredBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b844e,
      roughness: 0.36,
      metalness: 0.86,
    }),
  );

  const darkBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6e5c34,
      roughness: 0.48,
      metalness: 0.82,
    }),
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcfd3d6,
      roughness: 0.34,
      metalness: 0.84,
    }),
  );

  const blackPlasticMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x161514,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.38,
      clearcoatRoughness: 0.32,
    }),
  );

  // Crystal-clear acrylic (NO transmission so zero milky washout on GPU & SwiftShader)
  const clearAcrylicMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.11,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    }),
  );

  const acrylicEdgeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8f5ee,
      transparent: true,
      opacity: 0.42,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      depthWrite: false,
    }),
  );

  const coralRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd45b61,
      roughness: 0.36,
      metalness: 0.06,
    }),
  );

  const plywoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb99466,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const darkCavityMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191410,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );

  const phenolicBrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f3e24,
      roughness: 0.62,
      metalness: 0.06,
    }),
  );

  const pcbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pcbAlbedo,
      metalnessMap: textures.pcbMetalness,
      roughnessMap: textures.pcbRoughness,
      metalness: 0.95,
      roughness: 0.62,
    }),
  );

  const foamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x998061,
      roughness: 0.98,
      metalness: 0.0,
    }),
  );

  const wireRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc93f3b, roughness: 0.42, metalness: 0.04 }),
  );
  const wireBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1a19, roughness: 0.46, metalness: 0.04 }),
  );
  const wireYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9b842, roughness: 0.44, metalness: 0.04 }),
  );

  // Dial plate material returned on RadioModelRig (kept low-emissive so coral/black dial stays crisp)
  const dialPlateMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dialAlbedo,
      roughness: 0.34,
      metalness: 0.04,
      emissive: new THREE.Color(0xfff1dc),
      emissiveMap: textures.dialAlbedo,
      emissiveIntensity: 0.08,
    }),
  );

  // --- Studio Sideboard Surface (y = 0) ---
  const tabletopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tabletopAlbedo,
      roughnessMap: textures.tabletopRoughness,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const tabletop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 24)), tabletopMat);
  tabletop.rotation.x = -Math.PI / 2;
  tabletop.position.y = 0;
  tabletop.receiveShadow = !isSoftwareGl;
  root.add(tabletop);

  // Soft grounded contact shadow directly beneath the portable case
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(5.1, 2.2));
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(128, 64, 16, 128, 64, 118);
  sGrad.addColorStop(0, 'rgba(6, 3, 1, 0.72)');
  sGrad.addColorStop(0.65, 'rgba(6, 3, 1, 0.32)');
  sGrad.addColorStop(1, 'rgba(6, 3, 1, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.004, 0);
  root.add(contactShadow);

  // --- Radio Body Group (centered vertically at y = centerY so bottom rests flush at y = 0) ---
  const W = 4.3;
  const H = 2.48;
  const cornerR = 0.28;
  const bowX = 0.055;
  const bowY = 0.068;
  // Bottom bow reaches -H/2 - bowY = -1.308, plus tiny feet/piping -> centerY = 1.32
  const centerY = H / 2 + bowY + 0.015;

  const cabinet = new THREE.Group();
  cabinet.position.set(0, centerY, 0);
  root.add(cabinet);

  // 1. Center Cream Rexine Hollow Shell (z from -0.50 to +0.50)
  const creamShellShape = createPillowShape(W, H, cornerR, bowX, bowY);
  const innerWallThickness = 0.12;
  creamShellShape.holes.push(
    createPillowPath(
      W - innerWallThickness * 2,
      H - innerWallThickness * 2,
      cornerR - 0.06,
      bowX * 0.85,
      bowY * 0.85,
    ),
  );
  const creamShellGeo = trackGeo(
    new THREE.ExtrudeGeometry(creamShellShape, {
      depth: 1.0,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 24,
    }),
  );
  creamShellGeo.translate(0, 0, -0.5);
  const creamShell = new THREE.Mesh(creamShellGeo, creamRexineMat);
  creamShell.castShadow = !isSoftwareGl;
  creamShell.receiveShadow = !isSoftwareGl;
  cabinet.add(creamShell);

  // Inner pale birch wood lining visible around the cavity rim when rear lid is open (BLOSM-839-20185)
  const woodLinerShape = createPillowShape(
    W - innerWallThickness * 2 + 0.02,
    H - innerWallThickness * 2 + 0.02,
    cornerR - 0.06,
    bowX * 0.85,
    bowY * 0.85,
  );
  woodLinerShape.holes.push(
    createPillowPath(
      W - innerWallThickness * 2 - 0.09,
      H - innerWallThickness * 2 - 0.09,
      cornerR - 0.09,
      bowX * 0.78,
      bowY * 0.78,
    ),
  );
  const woodLinerGeo = trackGeo(
    new THREE.ExtrudeGeometry(woodLinerShape, {
      depth: 0.94,
      bevelEnabled: false,
      curveSegments: 20,
    }),
  );
  woodLinerGeo.translate(0, 0, -0.49);
  const woodLiner = new THREE.Mesh(woodLinerGeo, plywoodMat);
  cabinet.add(woodLiner);

  // 2. Front & Rear Raised Ivory-Cream Piping Welts (z = ±0.505)
  const pipingOutline = createPillowShape(W + 0.015, H + 0.015, cornerR, bowX, bowY);
  const pipingPts2D = pipingOutline.getSpacedPoints(96);
  const buildPipingRing = (zPos: number) => {
    const pts3D = pipingPts2D.map((p) => new THREE.Vector3(p.x, p.y, zPos));
    // Remove duplicate endpoint for closed CatmullRomCurve3
    pts3D.pop();
    const curve = new THREE.CatmullRomCurve3(pts3D, true);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 96, 0.044, 10, true));
    const mesh = new THREE.Mesh(tubeGeo, creamPipingMat);
    mesh.castShadow = !isSoftwareGl;
    return mesh;
  };
  cabinet.add(buildPipingRing(0.505));
  cabinet.add(buildPipingRing(-0.505));

  // 3. Front Cherry-Red Rexine Cushion Bezel (z = +0.52 to +0.68, open inner window for cream grille)
  const frontBezelShape = createPillowShape(W - 0.03, H - 0.03, cornerR, bowX, bowY);
  const bezelMarginX = 0.25;
  const bezelMarginY = 0.23;
  frontBezelShape.holes.push(
    createPillowPath(
      W - bezelMarginX * 2,
      H - bezelMarginY * 2,
      cornerR - 0.1,
      bowX * 0.75,
      bowY * 0.75,
    ),
  );
  const frontBezelGeo = trackGeo(
    new THREE.ExtrudeGeometry(frontBezelShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.036,
      bevelSegments: 4,
      curveSegments: 24,
    }),
  );
  frontBezelGeo.translate(0, 0, 0.52);
  const frontBezel = new THREE.Mesh(frontBezelGeo, redRexineMat);
  frontBezel.castShadow = !isSoftwareGl;
  frontBezel.receiveShadow = !isSoftwareGl;
  cabinet.add(frontBezel);

  // 4. Recessed Cream Perforated Metal Speaker Grille + Dark Acoustic Backing
  const grilleShape = createPillowShape(
    W - bezelMarginX * 2 + 0.14,
    H - bezelMarginY * 2 + 0.14,
    cornerR - 0.08,
    bowX * 0.78,
    bowY * 0.78,
  );
  const grilleGeo = trackGeo(new THREE.ShapeGeometry(grilleShape, 24));
  normalizeShapeUVs(grilleGeo, W - bezelMarginX * 2 + 0.14, H - bezelMarginY * 2 + 0.14);
  const grilleMesh = new THREE.Mesh(grilleGeo, grilleMat);
  grilleMesh.position.z = 0.615;
  grilleMesh.receiveShadow = !isSoftwareGl;
  cabinet.add(grilleMesh);

  // Solid interior front acoustic baffle behind the grille (separates front grille from rear cavity)
  const baffleShape = createPillowShape(
    W - innerWallThickness * 2 - 0.02,
    H - innerWallThickness * 2 - 0.02,
    cornerR - 0.08,
    bowX * 0.8,
    bowY * 0.8,
  );
  const baffleMesh = new THREE.Mesh(
    trackGeo(new THREE.ShapeGeometry(baffleShape, 20)),
    darkCavityMat,
  );
  baffleMesh.position.z = 0.44;
  cabinet.add(baffleMesh);

  // Inner birch wood front baffle backing visible inside the open battery bay (right side in rear view)
  const innerWoodBack = new THREE.Mesh(
    trackGeo(new THREE.ShapeGeometry(baffleShape, 20)),
    plywoodMat,
  );
  innerWoodBack.rotation.y = Math.PI;
  innerWoodBack.position.z = 0.42;
  cabinet.add(innerWoodBack);

  // 5. Top Arched Cherry-Red Rexine Carrying Handle & Two Weathered-Brass Drum Mounts (BLOSM-839-20181/20184)
  const handleGroup = new THREE.Group();
  const topSurfaceY = H / 2 + bowY; // ~1.308 relative to cabinet center
  cabinet.add(handleGroup);

  const drumOffsetsX = [-1.02, 1.02];
  const drumCenterY = topSurfaceY + 0.14;
  const drumRadius = 0.145;
  const drumDepth = 0.36;

  drumOffsetsX.forEach((dx) => {
    // Low rectangular brass anchor foot recessed into top cream wrap
    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.1, drumDepth * 0.84)),
      darkBrassMat,
    );
    foot.position.set(dx, topSurfaceY + 0.02, 0);
    handleGroup.add(foot);

    // Horizontal cylindrical brass drum facing front/back (exact look in BLOSM-839-20181 & 20184!)
    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(drumRadius, drumRadius, drumDepth, 28)),
      weatheredBrassMat,
    );
    drum.rotation.x = Math.PI / 2;
    drum.position.set(dx, drumCenterY, 0);
    drum.castShadow = !isSoftwareGl;
    handleGroup.add(drum);

    // Subtle concentric bevel caps on front & rear faces of each brass drum
    [-1, 1].forEach((side) => {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(drumRadius * 0.86, drumRadius * 0.94, 0.03, 24)),
        weatheredBrassMat,
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.set(dx, drumCenterY, side * (drumDepth / 2 + 0.01));
      handleGroup.add(cap);
    });
  });

  // Curved padded red Rexine handle strap wrapping smoothly over both brass drums
  const strapOuter = new THREE.Shape();
  const strapCenterPts = [
    new THREE.Vector2(-1.175, drumCenterY - 0.02),
    new THREE.Vector2(-1.14, drumCenterY + 0.12),
    new THREE.Vector2(-0.98, drumCenterY + 0.21),
    new THREE.Vector2(-0.52, drumCenterY + 0.36),
    new THREE.Vector2(0.0, drumCenterY + 0.42),
    new THREE.Vector2(0.52, drumCenterY + 0.36),
    new THREE.Vector2(0.98, drumCenterY + 0.21),
    new THREE.Vector2(1.14, drumCenterY + 0.12),
    new THREE.Vector2(1.175, drumCenterY - 0.02),
  ];
  const strapSpline = new THREE.SplineCurve(strapCenterPts);
  const strapSamples = 44;
  const halfThick = 0.036;
  const upperPts: THREE.Vector2[] = [];
  const lowerPts: THREE.Vector2[] = [];
  for (let i = 0; i <= strapSamples; i++) {
    const t = i / strapSamples;
    const p = strapSpline.getPoint(t);
    const tan = strapSpline.getTangent(t).normalize();
    // Outward normal (up/out) for left-to-right curve is (-tan.y, tan.x)
    const nx = -tan.y;
    const ny = tan.x;
    upperPts.push(new THREE.Vector2(p.x + nx * halfThick, p.y + ny * halfThick));
    lowerPts.push(new THREE.Vector2(p.x - nx * halfThick, p.y - ny * halfThick));
  }
  strapOuter.moveTo(upperPts[0].x, upperPts[0].y);
  for (let i = 1; i < upperPts.length; i++) strapOuter.lineTo(upperPts[i].x, upperPts[i].y);
  for (let i = lowerPts.length - 1; i >= 0; i--) strapOuter.lineTo(lowerPts[i].x, lowerPts[i].y);
  strapOuter.closePath();

  const strapGeo = trackGeo(
    new THREE.ExtrudeGeometry(strapOuter, {
      depth: 0.30,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 3,
    }),
  );
  strapGeo.translate(0, 0, -0.15);
  const strapMesh = new THREE.Mesh(strapGeo, redRexineMat);
  strapMesh.castShadow = !isSoftwareGl;
  handleGroup.add(strapMesh);

  // 6. Giant Circular Clear-Acrylic & Coral-Red Rotating Tuning Dial (Right Front: x = +1.08, y = 0.0, z = +0.625)
  const dialX = 1.06;
  const dialY = 0.0;
  const dialBaseZ = 0.625;
  const dialOuterR = 0.74;

  // Fixed 12 o'clock & 6 o'clock brushed-brass tuning index pins mounted directly on the grille!
  [1, -1].forEach((dirY) => {
    const pinCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.045, 18)),
      darkBrassMat,
    );
    pinCollar.rotation.x = Math.PI / 2;
    pinCollar.position.set(dialX, dialY + dirY * (dialOuterR + 0.095), dialBaseZ + 0.015);
    cabinet.add(pinCollar);

    const pinHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.055, 16)),
      weatheredBrassMat,
    );
    pinHead.rotation.x = Math.PI / 2;
    pinHead.position.set(dialX, dialY + dirY * (dialOuterR + 0.095), dialBaseZ + 0.038);
    cabinet.add(pinHead);
  });

  // Recessed shadow backing ring right behind the rotating circular dial
  const dialShadowBacking = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(dialOuterR * 0.99, dialOuterR * 1.01, 0.02, 48)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3128, roughness: 0.85, metalness: 0.05 })),
  );
  dialShadowBacking.rotation.x = Math.PI / 2;
  dialShadowBacking.position.set(dialX, dialY, dialBaseZ);
  cabinet.add(dialShadowBacking);

  // Rotating Tuning Dial Wheel Assembly (knobId = 'tuning')
  const tuningDialGroup = new THREE.Group();
  tuningDialGroup.position.set(dialX, dialY, dialBaseZ + 0.02);
  cabinet.add(tuningDialGroup);

  // Printed circular coral-red & ivory dial scale disc
  const dialFace = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(dialOuterR * 0.94, 56)),
    dialPlateMaterial,
  );
  dialFace.position.z = 0.065;
  tuningDialGroup.add(dialFace);

  // Clear acrylic outer cylindrical lens shell (NO transmission!)
  const acrylicDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(dialOuterR, dialOuterR, 0.135, 56)),
    clearAcrylicMat,
  );
  acrylicDisc.rotation.x = Math.PI / 2;
  acrylicDisc.position.z = 0.075;
  tuningDialGroup.add(acrylicDisc);

  // Crisp clear-acrylic front bevel rim ring catching studio specular highlights
  const acrylicFrontRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(dialOuterR - 0.018, 0.022, 12, 56)),
    acrylicEdgeMat,
  );
  acrylicFrontRing.position.z = 0.142;
  tuningDialGroup.add(acrylicFrontRing);

  // Tactile finger-grip clear acrylic flutes around the perimeter of the giant wheel
  const fluteCount = 48;
  const fluteGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.024, 0.12));
  const fluteInstanced = new THREE.InstancedMesh(fluteGeo, acrylicEdgeMat, fluteCount);
  const fluteDummy = new THREE.Object3D();
  for (let i = 0; i < fluteCount; i++) {
    const a = (i / fluteCount) * Math.PI * 2;
    fluteDummy.position.set(Math.cos(a) * (dialOuterR - 0.005), Math.sin(a) * (dialOuterR - 0.005), 0.075);
    fluteDummy.rotation.set(0, 0, a);
    fluteDummy.updateMatrix();
    fluteInstanced.setMatrixAt(i, fluteDummy.matrix);
  }
  fluteInstanced.instanceMatrix.needsUpdate = true;
  tuningDialGroup.add(fluteInstanced);

  // Raised central coral-red & acrylic hub boss capped with brushed brass medallion (exact look of BLOSM-839-20181/20184!)
  const hubClearSleeve = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.205, 0.22, 0.12, 32)),
    acrylicEdgeMat,
  );
  hubClearSleeve.rotation.x = Math.PI / 2;
  hubClearSleeve.position.z = 0.165;
  tuningDialGroup.add(hubClearSleeve);

  const hubCoralCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.165, 0.178, 0.11, 32)),
    coralRingMat,
  );
  hubCoralCollar.rotation.x = Math.PI / 2;
  hubCoralCollar.position.z = 0.172;
  tuningDialGroup.add(hubCoralCollar);

  const hubBrassCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.142, 0.148, 0.045, 32)),
    weatheredBrassMat,
  );
  hubBrassCap.rotation.x = Math.PI / 2;
  hubBrassCap.position.z = 0.22;
  tuningDialGroup.add(hubBrassCap);

  // Subtle brass hover ring on tuning dial
  const tuningHoverRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(dialOuterR + 0.025, 0.012, 10, 56)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf0c975,
        transparent: true,
        opacity: 0.0,
      }),
    ),
  );
  tuningHoverRing.position.z = 0.06;
  tuningDialGroup.add(tuningHoverRing);

  // 7. Right Cream Flank Controls (x = +W/2 + bowX, facing +X, exact match to BLOSM-839-20184!)
  const rightFlankX = W / 2 + bowX + 0.01;
  const sideControlGroup = new THREE.Group();
  sideControlGroup.position.set(rightFlankX, -0.02, 0);
  cabinet.add(sideControlGroup);

  // Brushed aluminum control escutcheon plate ("vol / off" and "L / M")
  const sidePlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidePlateAlbedo,
      roughness: 0.34,
      metalness: 0.72,
    }),
  );
  const sidePlateBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 1.06, 0.56)),
    brushedSteelMat,
  );
  sidePlateBacking.position.set(0.0, 0.14, 0.0);
  sideControlGroup.add(sidePlateBacking);

  const sidePlateFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 1.06)), sidePlateMat);
  sidePlateFace.rotation.y = Math.PI / 2;
  sidePlateFace.position.set(0.014, 0.14, 0.0);
  sideControlGroup.add(sidePlateFace);

  // Two tiny slotted steel mounting screws on top & bottom center of side plate
  [0.57, -0.29].forEach((sy) => {
    const screw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 14)),
      brushedSteelMat,
    );
    screw.rotation.z = Math.PI / 2;
    screw.position.set(0.018, sy, 0.0);
    sideControlGroup.add(screw);
  });

  // Black Serrated Vertical Volume Thumbwheel (front slot: z = +0.125, rolls up/down around Z)
  const volumeWheelGroup = new THREE.Group();
  volumeWheelGroup.position.set(-0.08, 0.14, 0.125);
  sideControlGroup.add(volumeWheelGroup);

  const volWheelCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.095, 28)),
    blackPlasticMat,
  );
  volWheelCore.rotation.x = Math.PI / 2;
  volumeWheelGroup.add(volWheelCore);

  // Serrated edge teeth on the thumbwheel
  const toothGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.022, 0.092));
  const toothCount = 24;
  const toothMesh = new THREE.InstancedMesh(toothGeo, blackPlasticMat, toothCount);
  const toothDummy = new THREE.Object3D();
  for (let i = 0; i < toothCount; i++) {
    const a = (i / toothCount) * Math.PI * 2;
    toothDummy.position.set(Math.cos(a) * 0.212, Math.sin(a) * 0.212, 0);
    toothDummy.rotation.set(0, 0, a);
    toothDummy.updateMatrix();
    toothMesh.setMatrixAt(i, toothDummy.matrix);
  }
  toothMesh.instanceMatrix.needsUpdate = true;
  volumeWheelGroup.add(toothMesh);

  // Black Ridged Waveband Slide Switch ("L / M", rear slot: z = -0.125, slides vertically along Y)
  const wavebandGroup = new THREE.Group();
  wavebandGroup.position.set(0.04, 0.14, -0.125);
  sideControlGroup.add(wavebandGroup);

  const rockerBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.34, 0.105)),
    blackPlasticMat,
  );
  wavebandGroup.add(rockerBody);

  // Sculpted upper & lower concave finger-grip ridges on waveband slider (BLOSM-839-20184)
  for (let i = -3; i <= 3; i++) {
    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.026, 0.022, 0.102)),
      blackPlasticMat,
    );
    const bulge = Math.abs(i) >= 2 ? 0.018 : 0.004;
    ridge.position.set(0.056 + bulge, i * 0.044, 0);
    wavebandGroup.add(ridge);
  }

  // Recessed Brushed-Brass 3.5mm Earphone / Car Aerial Socket below the aluminum plate (BLOSM-839-20184!)
  const socketGroup = new THREE.Group();
  socketGroup.position.set(0.004, -0.68, 0.0);
  sideControlGroup.add(socketGroup);

  const socketOuterBrass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.145, 0.155, 0.036, 24)),
    weatheredBrassMat,
  );
  socketOuterBrass.rotation.z = Math.PI / 2;
  socketGroup.add(socketOuterBrass);

  const socketInnerRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.022, 10, 24)),
    darkBrassMat,
  );
  socketInnerRim.rotation.y = Math.PI / 2;
  socketInnerRim.position.x = 0.015;
  socketGroup.add(socketInnerRim);

  const socketBore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 20)),
    darkCavityMat,
  );
  socketBore.rotation.z = Math.PI / 2;
  socketBore.position.x = 0.005;
  socketGroup.add(socketBore);

  // Hidden dummy Tone group (PT378 has no physical tone knob; dock tone slider still works smoothly)
  const dummyToneGroup = new THREE.Group();
  cabinet.add(dummyToneGroup);

  // --- Interactive Raycast Hitboxes (using exact userData.knobId contract) ---
  const hitboxMat = trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false }),
  );
  const knobHitboxes: THREE.Mesh[] = [];
  const addHitbox = (
    knobId: KnobControlId,
    geo: THREE.BufferGeometry,
    parent: THREE.Object3D,
    pos: [number, number, number],
    rotX = 0,
  ) => {
    const hb = new THREE.Mesh(trackGeo(geo), hitboxMat);
    hb.position.set(...pos);
    hb.rotation.x = rotX;
    hb.userData.knobId = knobId;
    parent.add(hb);
    knobHitboxes.push(hb);
  };

  addHitbox(
    'tuning',
    new THREE.CylinderGeometry(dialOuterR + 0.05, dialOuterR + 0.05, 0.34, 24),
    tuningDialGroup,
    [0, 0, 0.12],
    Math.PI / 2,
  );
  addHitbox('volume', new THREE.BoxGeometry(0.26, 0.56, 0.24), sideControlGroup, [0.06, 0.14, 0.125]);
  addHitbox('waveband', new THREE.BoxGeometry(0.28, 0.62, 0.24), sideControlGroup, [0.06, 0.14, -0.125]);

  // 8. Open-Back 1961 Transistor PCB & Battery Bay Interior (exact match to BLOSM-839-20185!)
  // Remember: when viewing from rear (-Z looking toward +Z), viewer's LEFT is world +X and viewer's RIGHT is world -X!
  const interiorGroup = new THREE.Group();
  cabinet.add(interiorGroup);

  // Left-to-Center (world x = -0.78 to +1.58): 1961 Tan Phenolic Soldered PCB facing -Z
  const pcbW = 2.42;
  const pcbH = 1.94;
  const pcbCenterX = 0.42;
  const pcbCenterY = -0.02;
  const pcbZ = -0.26;

  const pcbSubstrate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(pcbW, pcbH, 0.065)),
    phenolicBrownMat,
  );
  pcbSubstrate.position.set(pcbCenterX, pcbCenterY, pcbZ + 0.035);
  interiorGroup.add(pcbSubstrate);

  const pcbSolderFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(pcbW, pcbH)), pcbMat);
  pcbSolderFace.rotation.y = Math.PI;
  pcbSolderFace.position.set(pcbCenterX, pcbCenterY, pcbZ);
  interiorGroup.add(pcbSolderFace);

  // Brass & steel trimmer pots and slotted chassis screws on the PCB solder side (BLOSM-839-20185)
  const trimmerOffsets: Array<[number, number, number]> = [
    [1.18, -0.08, 0.11], // Left large hex brass trimmer pot
    [0.02, -0.04, 0.085], // Center brass slotted trimmer right next to SER. NO. 57 919
  ];
  trimmerOffsets.forEach(([tx, ty, r]) => {
    const potBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r * 1.08, 0.06, 18)),
      weatheredBrassMat,
    );
    potBase.rotation.x = Math.PI / 2;
    potBase.position.set(tx, ty, pcbZ - 0.03);
    interiorGroup.add(potBase);

    const potSlot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(r * 1.1, 0.018, 0.02)),
      darkCavityMat,
    );
    potSlot.position.set(tx, ty, pcbZ - 0.056);
    interiorGroup.add(potSlot);
  });

  // Slotted PCB mounting screws & black insulated P-clip cable clamp
  [
    [1.56, 0.72],
    [1.56, -0.45],
    [1.08, 0.16],
    [1.08, -0.34],
  ].forEach(([sx, sy]) => {
    const sHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 16)),
      brushedSteelMat,
    );
    sHead.rotation.x = Math.PI / 2;
    sHead.position.set(sx, sy, pcbZ - 0.018);
    interiorGroup.add(sHead);
  });

  // Exposed brown phenolic waveband slide-switch wafer bank on viewer's far left (world x = +1.76, behind right-flank controls)
  const waferGroup = new THREE.Group();
  waferGroup.position.set(1.76, -0.02, -0.14);
  interiorGroup.add(waferGroup);

  const waferBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.92, 0.18)),
    phenolicBrownMat,
  );
  waferGroup.add(waferBacking);

  for (let i = 0; i < 6; i++) {
    const lug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.3, 0.045, 0.06)),
      brushedSteelMat,
    );
    lug.position.set(0.02, -0.34 + i * 0.135, -0.09);
    waferGroup.add(lug);
  }

  // Two silver upper-corner lid fastener L-brackets (viewer's top-left & top-right, BLOSM-839-20185!)
  [-1.82, 1.82].forEach((bx) => {
    const bracket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.08)),
      brushedSteelMat,
    );
    bracket.position.set(bx, 0.74, -0.36);
    interiorGroup.add(bracket);

    const hole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.09, 14)),
      darkCavityMat,
    );
    hole.rotation.x = Math.PI / 2;
    hole.position.set(bx, 0.74, -0.365);
    interiorGroup.add(hole);
  });

  // Right-side wooden battery compartment (world x = -1.94 to -0.82)
  // Wooden vertical divider wall between PCB & battery compartment
  const batteryDivider = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.07, 1.98, 0.62)),
    plywoodMat,
  );
  batteryDivider.position.set(-0.82, -0.02, 0.08);
  interiorGroup.add(batteryDivider);

  // Iconic weathered cut tan foam battery cushion wedge in bottom-right corner (world x = -1.56, y = -0.78, matching BLOSM-839-20185!)
  const foamShape = new THREE.Shape();
  foamShape.moveTo(-0.34, -0.3);
  foamShape.lineTo(0.28, -0.28);
  foamShape.quadraticCurveTo(0.32, -0.1, 0.16, 0.12);
  foamShape.lineTo(-0.18, 0.34);
  foamShape.quadraticCurveTo(-0.36, 0.22, -0.34, -0.3);
  const foamGeo = trackGeo(
    new THREE.ExtrudeGeometry(foamShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    }),
  );
  foamGeo.translate(0, 0, -0.21);
  const foamWedge = new THREE.Mesh(foamGeo, foamMat);
  foamWedge.position.set(-1.54, -0.72, 0.04);
  interiorGroup.add(foamWedge);

  // Two circular 9V PP9 snap battery terminal connectors hanging in upper-right battery bay (world x ≈ -1.62, y ≈ +0.42)
  const makeSnapConnector = (x: number, y: number, z: number, rotX: number) => {
    const snap = new THREE.Group();
    snap.position.set(x, y, z);
    snap.rotation.x = rotX;
    const disc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.045, 22)),
      phenolicBrownMat,
    );
    disc.rotation.x = Math.PI / 2;
    snap.add(disc);
    const stud = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 16)),
      brushedSteelMat,
    );
    stud.rotation.x = Math.PI / 2;
    stud.position.z = -0.025;
    snap.add(stud);
    return snap;
  };
  interiorGroup.add(makeSnapConnector(-1.66, 0.48, -0.18, 0.12));
  interiorGroup.add(makeSnapConnector(-1.54, 0.16, -0.14, -0.95));

  // Authentic 3D PVC Hookup Wires arcing across the 1961 PCB solder side to the battery bay & waveband switch!
  const addWire = (pts: Array<[number, number, number]>, mat: THREE.Material, radius = 0.021) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const mesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 32, radius, 8, false)), mat);
    interiorGroup.add(mesh);
  };

  // Main long red battery lead sweeping from top-left PCB pad across to right PP9 battery snap
  addWire(
    [
      [1.36, 0.62, pcbZ - 0.02],
      [0.65, 0.34, pcbZ - 0.07],
      [-0.28, -0.14, pcbZ - 0.08],
      [-0.86, -0.18, pcbZ - 0.06],
      [-1.22, 0.12, -0.18],
      [-1.54, 0.16, -0.14],
    ],
    wireRedMat,
    0.024,
  );
  // Black negative battery lead looping from upper-center PCB pad through P-clip to upper PP9 snap
  addWire(
    [
      [0.05, 0.44, pcbZ - 0.02],
      [0.02, 0.06, pcbZ - 0.07],
      [-0.36, -0.22, pcbZ - 0.08],
      [-0.92, -0.14, pcbZ - 0.06],
      [-1.26, 0.36, -0.18],
      [-1.66, 0.48, -0.18],
    ],
    wireBlackMat,
    0.024,
  );
  // Yellow top-edge aerial/speaker hookup looms running along top of PCB
  addWire(
    [
      [1.72, 0.42, pcbZ - 0.02],
      [1.56, 0.92, pcbZ + 0.04],
      [0.45, 0.96, pcbZ + 0.02],
      [-0.48, 0.94, pcbZ + 0.04],
      [-1.18, 0.88, -0.16],
      [-1.42, 0.56, -0.18],
    ],
    wireYellowMat,
    0.02,
  );
  addWire(
    [
      [1.32, 0.58, pcbZ - 0.03],
      [0.64, 0.48, pcbZ - 0.06],
      [-0.12, 0.42, pcbZ - 0.06],
      [-0.56, 0.62, pcbZ - 0.03],
    ],
    wireYellowMat,
    0.019,
  );
  // Black cable retention clip holding red & black leads together at lower-right PCB
  const cableClip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16)),
    blackPlasticMat,
  );
  cableClip.rotation.x = Math.PI / 2;
  cableClip.position.set(-0.34, -0.18, pcbZ - 0.06);
  interiorGroup.add(cableClip);

  // 9. Removable Rear Cherry-Red Rexine Lid (`backplateGroup`, matches BLOSM-839-20183 & 20186!)
  const backplateGroup = new THREE.Group();
  cabinet.add(backplateGroup);

  const rearLidShape = createPillowShape(W - 0.04, H - 0.04, cornerR, bowX, bowY);
  const rearLidGeo = trackGeo(
    new THREE.ExtrudeGeometry(rearLidShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.036,
      bevelSegments: 4,
      curveSegments: 24,
    }),
  );
  rearLidGeo.translate(0, 0, -0.66);
  const rearLid = new THREE.Mesh(rearLidGeo, redRexineMat);
  rearLid.castShadow = !isSoftwareGl;
  rearLid.receiveShadow = !isSoftwareGl;
  backplateGroup.add(rearLid);

  // Two signature upper-corner weathered-brass slotted coin turnbuckle screws on the rear lid (BLOSM-839-20183!)
  [-1.72, 1.72].forEach((sx) => {
    const screwRecess = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.03, 22)),
      darkBrassMat,
    );
    screwRecess.rotation.x = Math.PI / 2;
    screwRecess.position.set(sx, 0.78, -0.705);
    backplateGroup.add(screwRecess);

    const screwHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.042, 22)),
      weatheredBrassMat,
    );
    screwHead.rotation.x = Math.PI / 2;
    screwHead.position.set(sx, 0.78, -0.715);
    backplateGroup.add(screwHead);

    const coinSlot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.022, 0.02)),
      darkCavityMat,
    );
    coinSlot.rotation.z = sx < 0 ? 0.35 : -0.45;
    coinSlot.position.set(sx, 0.78, -0.732);
    backplateGroup.add(coinSlot);
  });

  // Inner fibrous hardboard + tilted white NOTE battery-saving card on the inside (+Z) face of the lid (BLOSM-839-20186!)
  const innerNoteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.backInnerNoteAlbedo,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const innerNotePlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - 0.45, H - 0.42)),
    innerNoteMat,
  );
  innerNotePlane.position.set(0, 0, -0.515);
  backplateGroup.add(innerNotePlane);

  // Subtle unlit dummy lights & pointerGroup to satisfy RadioModelRig contract cleanly
  const pointerGroup = new THREE.Group();
  cabinet.add(pointerGroup);
  const dialBulbLeft = new THREE.PointLight(0xffd39a, 0, 2.5);
  dialBulbLeft.position.set(dialX, dialY, dialBaseZ + 0.3);
  cabinet.add(dialBulbLeft);
  const dialBulbRight = new THREE.PointLight(0xffd39a, 0, 2.5);
  dialBulbRight.position.set(dialX, dialY, dialBaseZ + 0.3);
  cabinet.add(dialBulbRight);
  const valveLight = new THREE.PointLight(0xffb566, 0, 2.5);
  valveLight.position.set(0, 0, -0.2);
  cabinet.add(valveLight);

  // --- Visual State Applicator ---
  const applyVisualState: RadioModelRig['applyVisualState'] = (state) => {
    const isLongWave = state.activeBand ? state.activeBand === 'LONG' : state.wavebandAngle < -0.1;
    // Rotate giant circular tuning wheel so the tuned station aligns directly under the 12 o'clock brass pin!
    // Left semicircle (M.W.) rotates clockwise -(16° + pos*148°); Right semicircle (L.W.) rotates counter-clockwise +(16° + pos*148°)!
    tuningDialGroup.rotation.z = isLongWave
      ? THREE.MathUtils.degToRad(16 + state.dialPosition * 148)
      : -THREE.MathUtils.degToRad(16 + state.dialPosition * 148);

    // Subtle warm gleam on dial face when powered on (kept low so coral/black printing stays crisp!)
    dialPlateMaterial.emissiveIntensity = 0.04 + state.glowFactor * 0.07;

    // Spin right-flank serrated volume thumbwheel around Z as volume changes
    volumeWheelGroup.rotation.z = (state.volume - 0.5) * Math.PI * 1.4;

    // Slide right-flank ridged waveband switch vertically ("L" upper vs "M" lower)
    wavebandGroup.position.y = isLongWave ? 0.28 : 0.02;

    // Subtle hover highlight on giant circular tuning wheel
    const hoverMat = tuningHoverRing.material as THREE.MeshBasicMaterial;
    hoverMat.opacity = state.hoveredKnob === 'tuning' ? 0.65 : 0.0;

    // Smooth removable rear Rexine lid animation (slides cleanly away so 1961 PCB & battery bay are unobstructed!)
    const openT = state.backOpenFactor ?? 0;
    const ease = openT * openT * (3 - 2 * openT);
    backplateGroup.position.set(ease * 3.8, ease * 0.25, -ease * 1.4);
    backplateGroup.rotation.y = ease * 0.65;
    backplateGroup.visible = openT < 0.94;
  };

  return {
    root,
    knobs: {
      tuning: tuningDialGroup,
      volume: volumeWheelGroup,
      waveband: wavebandGroup,
      tone: dummyToneGroup,
    },
    knobHitboxes,
    pointerGroup,
    dialPlateMaterial,
    dialBulbLeft,
    dialBulbRight,
    valveMaterials: [],
    valveLight,
    pointerMinX: -0.7,
    pointerMaxX: 0.7,
    applyVisualState,
    dispose: () => {
      shadowTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
