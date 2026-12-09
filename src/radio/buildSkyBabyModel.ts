import * as THREE from 'three';
import { KnobControlId, RadioModelRig } from './buildRadioModel';
import { SkyBabyTextures } from './skyBabyTextures';

/**
 * Builds the 1960s black-and-white modernist portable transistor radio (Sky Baby)
 * modeled directly from Snellings Museum photographs (BLOSM-964-20181 through BLOSM-964-20184).
 *
 * Dimensions: W = 4.46, H = 2.46, D = 1.24, grounded flush on the studio sideboard at y = 0.
 */
export function buildSkyBabyModel(
  textures: SkyBabyTextures,
  isSoftwareGl: boolean,
): RadioModelRig {
  const root = new THREE.Group();
  root.name = 'VintageSkyBabyRoot';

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
  const ivoryPlasticMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf2eee3,
      roughness: 0.28,
      metalness: 0.02,
      clearcoat: 0.42,
      clearcoatRoughness: 0.26,
    }),
  );

  const warmGrooveShadowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26201a,
      roughness: 0.9,
      metalness: 0.04,
    }),
  );

  const blackShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34383d,
      bumpMap: textures.blackCaseBump,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.14,
    }),
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6eaed,
      roughness: 0.16,
      metalness: 0.96,
    }),
  );

  const brushedAlumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd0d4,
      roughness: 0.34,
      metalness: 0.85,
    }),
  );

  const pewterKnobMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x868b90,
      roughness: 0.42,
      metalness: 0.72,
    }),
  );

  const nameplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.nameplateAlbedo,
      roughness: 0.32,
      metalness: 0.78,
    }),
  );

  const dialPlateMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.dialStripAlbedo,
      roughness: 0.32,
      metalness: 0.06,
      emissive: new THREE.Color(0xff4c38),
      emissiveMap: textures.dialStripAlbedo,
      emissiveIntensity: 0.06,
    }),
  );

  // Crystal-clear acrylic dial window & tuning capacitor case (NO transmission!)
  const clearGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.12,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    }),
  );

  const clearPolyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7f5ec,
      transparent: true,
      opacity: 0.42,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.9,
      depthWrite: false,
    }),
  );

  const pcbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.pcbSurfaceAlbedo,
      roughness: 0.68,
      metalness: 0.08,
    }),
  );

  const ferriteRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd63c2e,
      roughness: 0.38,
      metalness: 0.05,
    }),
  );

  const nylonWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeceae2,
      roughness: 0.44,
      metalness: 0.02,
    }),
  );

  const coilPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd99e9b,
      roughness: 0.66,
      metalness: 0.14,
    }),
  );

  const coilGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x267554,
      roughness: 0.42,
      metalness: 0.34,
    }),
  );

  const phenolicBrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b4c2e,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2a862,
      roughness: 0.32,
      metalness: 0.88,
    }),
  );

  const magnetZincMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb7aa86,
      roughness: 0.38,
      metalness: 0.82,
    }),
  );

  const capBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b86c6,
      roughness: 0.34,
      metalness: 0.18,
    }),
  );

  const ceramicOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc98a4a,
      roughness: 0.48,
      metalness: 0.04,
    }),
  );

  const ceramicTealMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3f8f8c,
      roughness: 0.44,
      metalness: 0.06,
    }),
  );

  const resistorTanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd2bd94,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );

  const wireRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.42, metalness: 0.04 }),
  );
  const wireBlackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.46, metalness: 0.04 }),
  );
  const wireYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe3c241, roughness: 0.42, metalness: 0.04 }),
  );
  const wireGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c8c58, roughness: 0.44, metalness: 0.04 }),
  );
  const wireWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xedeae0, roughness: 0.44, metalness: 0.04 }),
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

  // Grounded contact shadow directly beneath the sleek rectangular transistor case
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(128, 64, 18, 128, 64, 118);
  sGrad.addColorStop(0, 'rgba(6, 3, 1, 0.74)');
  sGrad.addColorStop(0.68, 'rgba(6, 3, 1, 0.34)');
  sGrad.addColorStop(1, 'rgba(6, 3, 1, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.1, 2.0)),
    trackMat(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.004, 0);
  root.add(contactShadow);

  // --- Radio Body Group (grounded flush at y = 0) ---
  const W = 4.46;
  const H = 2.46;
  const cabinet = new THREE.Group();
  cabinet.position.set(0, H / 2, 0);
  root.add(cabinet);

  // 1. Front White Molded Polystyrene Frame & Hollow Tray (z = +0.16 to +0.58)
  // Left, right, top, bottom perimeter walls form the crisp white tray seen in BLOSM-964-20181 & 20184!
  const wallT = 0.095;
  const frontTrayDepth = 0.42;
  const trayCenterZ = 0.37;

  const topTrayWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, wallT, frontTrayDepth)),
    ivoryPlasticMat,
  );
  topTrayWall.position.set(0, H / 2 - wallT / 2, trayCenterZ);
  topTrayWall.castShadow = !isSoftwareGl;
  cabinet.add(topTrayWall);

  const botTrayWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, wallT, frontTrayDepth)),
    ivoryPlasticMat,
  );
  botTrayWall.position.set(0, -H / 2 + wallT / 2, trayCenterZ);
  botTrayWall.castShadow = !isSoftwareGl;
  cabinet.add(botTrayWall);

  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wallT, H - wallT * 2, frontTrayDepth)),
      ivoryPlasticMat,
    );
    sideWall.position.set(side * (W / 2 - wallT / 2), 0, trayCenterZ);
    sideWall.castShadow = !isSoftwareGl;
    cabinet.add(sideWall);
  });

  // Solid front inner backing plate (separates front slats from interior chassis)
  const frontInnerPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - wallT * 1.5, H - wallT * 1.5, 0.06)),
    ivoryPlasticMat,
  );
  frontInnerPlate.position.set(0, 0, 0.48);
  cabinet.add(frontInnerPlate);

  // Upper white header band framing the crimson red tuning strip (y = +0.72 to +1.23)
  const upperWhiteFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, 0.52, 0.075)),
    ivoryPlasticMat,
  );
  upperWhiteFrame.position.set(0, H / 2 - 0.26, 0.545);
  cabinet.add(upperWhiteFrame);

  // 2. Upper Crimson-Red Tuning & Control Strip (BLOSM-964-20181 & BLOSM-964-20182!)
  const stripW = 4.04;
  const stripH = 0.37;
  const stripY = H / 2 - 0.27;
  const stripZ = 0.586;

  const dialStripFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(stripW, stripH)),
    dialPlateMaterial,
  );
  dialStripFace.position.set(0, stripY, stripZ);
  cabinet.add(dialStripFace);

  // Moving Crisp White Vertical Tuning Pointer Bar inside the center crimson window!
  const pointerMinX = -0.84;
  const pointerMaxX = 0.94;
  const pointerGroup = new THREE.Group();
  pointerGroup.position.set(0, stripY + 0.02, stripZ + 0.008);
  cabinet.add(pointerGroup);

  const pointerBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.028, stripH * 0.64, 0.012)),
    nylonWhiteMat,
  );
  pointerGroup.add(pointerBar);

  // Clear glass pane covering the center dial window
  const dialGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(stripW * 0.51, stripH * 0.96)),
    clearGlassMat,
  );
  dialGlass.position.set(stripW * 0.018, stripY, stripZ + 0.022);
  cabinet.add(dialGlass);

  // Helper to build the iconic recessed ribbed ivory horizontal thumbwheels ("VOL" left, "TUNE" right)
  const buildThumbwheel = (xCenter: number): THREE.Group => {
    const grp = new THREE.Group();
    grp.position.set(xCenter, stripY, stripZ - 0.09);
    cabinet.add(grp);

    const wheelCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.165, 28)),
      ivoryPlasticMat,
    );
    grp.add(wheelCore);

    // Fine vertical serrations around the cylindrical drum so rotation is visibly tactile!
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.16, 0.022));
    const ribCount = 26;
    const ribs = new THREE.InstancedMesh(ribGeo, ivoryPlasticMat, ribCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      ribs.setMatrixAt(i, dummy.matrix);
    }
    ribs.instanceMatrix.needsUpdate = true;
    grp.add(ribs);

    return grp;
  };

  // Left slot: u ≈ 0.145 -> x = -stripW/2 + 0.145 * stripW ≈ -1.435
  const volumeWheelGroup = buildThumbwheel(-1.435);
  // Right slot: u ≈ 0.86 -> x = -stripW/2 + 0.86 * stripW ≈ +1.455
  const tuningWheelGroup = buildThumbwheel(1.455);

  // 3. Full-Width Horizontal Louvered White Speaker Grille (14 crisp raised white slats + dark grooves!)
  const grooveBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - 0.04, 1.88)),
    warmGrooveShadowMat,
  );
  grooveBackdrop.position.set(0, -0.27, 0.515);
  cabinet.add(grooveBackdrop);

  // 14 horizontal slats from y = +0.62 down to -1.14, skipping slat indices 11 & 12 where the brushed-silver nameplate sits
  const slatCount = 14;
  const slatTopY = 0.62;
  const slatStep = 0.135;
  for (let i = 0; i < slatCount; i++) {
    if (i === 11 || i === 12) continue; // Reserved for brushed-silver VINTAGE / SKY BABY nameplate bar!
    const sy = slatTopY - i * slatStep;
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(W - 0.02, 0.088, 0.105)),
      ivoryPlasticMat,
    );
    slat.position.set(0, sy, 0.568);
    slat.castShadow = !isSoftwareGl;
    slat.receiveShadow = !isSoftwareGl;
    cabinet.add(slat);
  }

  // Lower Brushed-Aluminum Nameplate Bar ("VINTAGE   SKY BABY") nestled flush between the lower slats!
  const nameplateY = slatTopY - 11.5 * slatStep; // ~ -0.932
  const nameplateBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.04, 0.235, 0.088)),
    brushedAlumMat,
  );
  nameplateBacking.position.set(0, nameplateY, 0.565);
  cabinet.add(nameplateBacking);

  const nameplateFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - 0.06, 0.23)),
    nameplateMat,
  );
  nameplateFace.position.set(0, nameplateY, 0.611);
  cabinet.add(nameplateFace);

  // 4. Signature Asymmetric Round Waveband Selector Knob on Upper-Right Grille (x = +1.42, y = +0.20, BLOSM-964-20181/20182!)
  const wavebandBaseX = 1.42;
  const wavebandBaseY = 0.2;

  // Small dark recessed indicator tab directly under 6 o'clock of the round knob (exact detail from BLOSM-964-20182!)
  const knobIndexTab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.09)),
    warmGrooveShadowMat,
  );
  knobIndexTab.position.set(wavebandBaseX, wavebandBaseY - 0.285, 0.57);
  cabinet.add(knobIndexTab);

  const wavebandGroup = new THREE.Group();
  wavebandGroup.position.set(wavebandBaseX, wavebandBaseY, 0.59);
  cabinet.add(wavebandGroup);

  // White tapered outer cylindrical barrel
  const knobOuterShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.245, 0.268, 0.21, 36)),
    ivoryPlasticMat,
  );
  knobOuterShell.rotation.x = Math.PI / 2;
  knobOuterShell.position.z = 0.08;
  knobOuterShell.castShadow = !isSoftwareGl;
  wavebandGroup.add(knobOuterShell);

  // Thin crisp pewter-chrome trim ring
  const knobRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.222, 0.015, 10, 36)),
    brushedAlumMat,
  );
  knobRim.position.z = 0.184;
  wavebandGroup.add(knobRim);

  // Matte brushed pewter-grey recessed circular face disc (signature Sky Baby detail!)
  const knobCenterDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.205, 0.205, 0.025, 32)),
    pewterKnobMat,
  );
  knobCenterDisc.rotation.x = Math.PI / 2;
  knobCenterDisc.position.z = 0.18;
  wavebandGroup.add(knobCenterDisc);

  // Subtle hover highlight ring around the round waveband knob
  const wavebandHoverRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.285, 0.014, 10, 36)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf0c975, transparent: true, opacity: 0.0 })),
  );
  wavebandHoverRing.position.z = 0.06;
  wavebandGroup.add(wavebandHoverRing);

  // Dummy tone group (Sky Baby has no physical tone knob; dock tone slider still works smoothly)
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

  addHitbox('volume', new THREE.BoxGeometry(0.62, 0.38, 0.36), cabinet, [-1.435, stripY, stripZ + 0.08]);
  addHitbox('tuning', new THREE.BoxGeometry(0.62, 0.38, 0.36), cabinet, [1.455, stripY, stripZ + 0.08]);
  addHitbox(
    'waveband',
    new THREE.CylinderGeometry(0.32, 0.32, 0.36, 20),
    wavebandGroup,
    [0, 0, 0.12],
    Math.PI / 2,
  );

  // 5. Open-Back 1960s British Transistor Chassis Interior (exact match to BLOSM-964-20184!)
  // Remember: when viewing from rear (-Z looking toward +Z), viewer's LEFT is world +X and viewer's RIGHT is world -X!
  const interiorGroup = new THREE.Group();
  cabinet.add(interiorGroup);

  // White molded inner rear tray floor (visible around the lower-left battery bay!)
  const whiteInteriorBack = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(W - wallT * 2, H - wallT * 2)),
    ivoryPlasticMat,
  );
  whiteInteriorBack.rotation.y = Math.PI;
  whiteInteriorBack.position.set(0, 0, 0.44);
  interiorGroup.add(whiteInteriorBack);

  // Full-width Crimson-Red Rear Support Rail behind the top ferrite rod aerial (cleanly above PCB top edge!)
  const redSupportRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.72, 0.22, 0.12)),
    ferriteRedMat,
  );
  redSupportRail.position.set(0.04, 0.78, 0.18);
  interiorGroup.add(redSupportRail);

  // Top Full-Width Red-Sleeved Ferrite Rod Aerial (y = +0.92, z = -0.05)
  const ferriteY = 0.94;
  const ferriteZ = -0.05;
  const ferriteRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 3.36, 24)),
    ferriteRedMat,
  );
  ferriteRod.rotation.z = Math.PI / 2;
  ferriteRod.position.set(-0.04, ferriteY, ferriteZ);
  interiorGroup.add(ferriteRod);

  // Translucent white nylon center saddle clamp with 2 slotted steel screws
  const ferriteClamp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.44, 0.28)),
    nylonWhiteMat,
  );
  ferriteClamp.position.set(-0.04, ferriteY - 0.1, ferriteZ + 0.02);
  interiorGroup.add(ferriteClamp);

  [-0.22, 0.14].forEach((sx) => {
    const screw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 16)),
      brushedAlumMat,
    );
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, ferriteY - 0.24, ferriteZ - 0.13);
    interiorGroup.add(screw);
  });

  // Left (world +X) Pink/Copper-Silk Medium Wave Coil wound around ferrite rod (BLOSM-964-20184!)
  const mwCoil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.96, 24)),
    coilPinkMat,
  );
  mwCoil.rotation.z = Math.PI / 2;
  mwCoil.position.set(1.06, ferriteY, ferriteZ);
  interiorGroup.add(mwCoil);

  // Right (world -X) Emerald-Green Enamel Long Wave Coil + brown phenolic collars
  const lwCoil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.28, 24)),
    coilGreenMat,
  );
  lwCoil.rotation.z = Math.PI / 2;
  lwCoil.position.set(-1.5, ferriteY, ferriteZ);
  interiorGroup.add(lwCoil);

  [1.56, 0.56, -0.44, -0.78, -1.34].forEach((cx) => {
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.065, 20)),
      phenolicBrownMat,
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(cx, ferriteY, ferriteZ);
    interiorGroup.add(collar);
  });

  // L-Shaped Dark-Brown Phenolic Component PCB (leaving lower-left world +X battery bay completely open!)
  const pcbZ = 0.24;
  // Upper full-width PCB section
  const pcbUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.86, 0.92, 0.06)), pcbMat);
  pcbUpper.position.set(0.06, 0.24, pcbZ);
  interiorGroup.add(pcbUpper);

  // Lower right (world -X to +0.52) PCB section
  const pcbLowerRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 0.86, 0.06)), pcbMat);
  pcbLowerRight.position.set(-0.62, -0.62, pcbZ);
  interiorGroup.add(pcbLowerRight);

  // Two top-corner silver PCB mounting screws
  [-1.88, 1.92].forEach((sx) => {
    const screw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 16)),
      brushedAlumMat,
    );
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, 0.62, pcbZ - 0.04);
    interiorGroup.add(screw);
  });

  // Center-Right Giant Cylindrical Speaker Magnet + Diagonal Brass Strap (BLOSM-964-20184!)
  const magX = -0.36;
  const magY = -0.14;
  const magnetCan = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.41, 0.43, 0.54, 32)),
    magnetZincMat,
  );
  magnetCan.rotation.x = Math.PI / 2;
  magnetCan.position.set(magX, magY, -0.02);
  interiorGroup.add(magnetCan);

  // Diagonal brushed-brass mounting strap with 2 screws connecting speaker magnet directly up-left to the rear thumbscrew boss!
  const strapGroup = new THREE.Group();
  strapGroup.position.set(magX, magY, -0.3);
  strapGroup.rotation.z = 0.74;
  interiorGroup.add(strapGroup);

  const brassStrap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 0.24, 0.035)),
    brassMat,
  );
  brassStrap.position.set(0.16, 0, 0);
  strapGroup.add(brassStrap);

  [-0.22, 0.26].forEach((bx) => {
    const s = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 16)),
      brushedAlumMat,
    );
    s.rotation.x = Math.PI / 2;
    s.position.set(bx, 0, -0.02);
    strapGroup.add(s);
  });

  // Grey plastic threaded center boss at (0, +0.22) where the rear lid's chrome thumbscrew fastens!
  const centerBoss = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.34, 0.16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x56595d, roughness: 0.58, metalness: 0.12 })),
  );
  centerBoss.position.set(0.0, 0.22, -0.36);
  interiorGroup.add(centerBoss);

  const bossHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 16)),
    warmGrooveShadowMat,
  );
  bossHole.rotation.x = Math.PI / 2;
  bossHole.position.set(0.0, 0.22, -0.365);
  interiorGroup.add(bossHole);

  // Clear-Plastic Square Variable Tuning Capacitor (viewer's upper-left: world x = +0.76, y = +0.28)
  const capBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.36)),
    clearPolyMat,
  );
  capBody.position.set(0.76, 0.28, 0.03);
  interiorGroup.add(capBody);

  // Two golden brass trimmer screws visible inside the clear square tuning capacitor!
  [0.1, -0.1].forEach((ty) => {
    const trim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 18)),
      brassMat,
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0.76, 0.28 + ty, -0.14);
    interiorGroup.add(trim);
  });

  // Left-side Brass & Steel Band-Switch / Volume Assembly (world x = +1.52, y = +0.16)
  const bandSwitchBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.42, 0.38)),
    brushedAlumMat,
  );
  bandSwitchBox.position.set(1.52, 0.16, 0.02);
  interiorGroup.add(bandSwitchBox);

  const bandSwitchStrap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.66, 0.44)),
    brassMat,
  );
  bandSwitchStrap.position.set(1.62, 0.14, 0.0);
  interiorGroup.add(bandSwitchStrap);

  // 3 Tall Silver Aluminum IF Transformer Cans (exact placement from BLOSM-964-20184!)
  const addIfCan = (x: number, y: number, w: number, h: number, holes: number[]) => {
    const can = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, 0.44)), brushedAlumMat);
    can.position.set(x, y, -0.02);
    interiorGroup.add(can);
    holes.forEach((hy) => {
      const hole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 16)),
        warmGrooveShadowMat,
      );
      hole.rotation.x = Math.PI / 2;
      hole.position.set(x, y + hy, -0.235);
      interiorGroup.add(hole);
    });
  };
  addIfCan(1.18, 0.14, 0.34, 0.38, [0.0]);
  addIfCan(0.46, -0.58, 0.32, 0.66, [0.16, -0.16]);
  addIfCan(-0.92, -0.58, 0.34, 0.68, [0.16]);

  // 5 Vivid Sky-Blue Electrolytic Capacitors on Viewer's Right Audio Stage (world x = -0.95..-1.62)
  const blueCaps: Array<[number, number, number, number]> = [
    [-0.95, -0.06, 0.125, 0.44],
    [-1.28, -0.46, 0.12, 0.42],
    [-1.56, -0.18, 0.115, 0.42],
    [-1.58, -0.78, 0.12, 0.44],
    [-0.14, 0.5, 0.08, 0.34],
  ];
  blueCaps.forEach(([cx, cy, r, len]) => {
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, len, 20)), capBlueMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(cx, cy, 0.02);
    interiorGroup.add(body);

    const top = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.025, 18)),
      brushedAlumMat,
    );
    top.rotation.x = Math.PI / 2;
    top.position.set(cx, cy, 0.02 - len / 2 - 0.006);
    interiorGroup.add(top);
  });

  // Silver Metal-Can Germanium Transistors (AF117 / OC81 style) with Yellow Insulated Tripod Legs!
  const addTransistor = (x: number, y: number, r = 0.095, h = 0.28) => {
    const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r, h, 20)), brushedAlumMat);
    can.rotation.x = Math.PI / 2;
    can.position.set(x, y, 0.04);
    interiorGroup.add(can);
    [-0.08, 0, 0.08].forEach((lx) => {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8)),
        wireYellowMat,
      );
      leg.position.set(x + lx, y - 0.11, 0.14);
      leg.rotation.z = -lx * 4.5;
      interiorGroup.add(leg);
    });
  };
  addTransistor(1.22, 0.54, 0.105, 0.3);
  addTransistor(0.02, -0.78, 0.105, 0.3);
  addTransistor(-1.18, 0.16, 0.085, 0.28);
  addTransistor(-1.52, 0.22, 0.08, 0.28);
  addTransistor(-1.55, -0.46, 0.085, 0.26);

  // Orange & Turquoise Ceramic Disc Capacitors ("ERIE" style) next to center transistor
  const addDiscCap = (x: number, y: number, mat: THREE.Material, tiltY: number) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.048, 20)), mat);
    disc.rotation.set(Math.PI / 2 + 0.25, tiltY, 0.2);
    disc.position.set(x, y, 0.04);
    interiorGroup.add(disc);
  };
  addDiscCap(0.16, -0.56, ceramicOrangeMat, 0.15);
  addDiscCap(0.18, -0.42, ceramicTealMat, -0.2);

  // Rows of Tan Color-Banded Carbon Resistors scattered across PCB (exact rhythm of BLOSM-964-20184!)
  const resistors: Array<[number, number, boolean]> = [
    [1.88, -0.04, true],
    [1.88, 0.12, true],
    [0.74, -0.02, true],
    [0.26, 0.02, false],
    [-0.58, 0.56, false],
    [-0.72, 0.56, false],
    [-0.86, 0.56, false],
    [-0.36, -0.62, true],
    [-0.36, -0.74, true],
    [-0.36, -0.86, true],
    [-1.26, -0.86, true],
  ];
  resistors.forEach(([rx, ry, horiz]) => {
    const res = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 12)),
      resistorTanMat,
    );
    if (horiz) res.rotation.z = Math.PI / 2;
    res.position.set(rx, ry, 0.15);
    interiorGroup.add(res);
  });

  // Vertical Brushed-Aluminum Twin-Socket Block on Viewer's Far Right Edge (world x = -1.90, BLOSM-964-20183 & 20184!)
  const socketBlock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 1.38, 0.48)),
    brushedAlumMat,
  );
  socketBlock.position.set(-1.9, -0.26, -0.02);
  interiorGroup.add(socketBlock);

  // Upper large coaxial socket + lower smaller earphone jack bores on the aluminum block
  const upperSocketRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 22)),
    chromeMat,
  );
  upperSocketRim.rotation.x = Math.PI / 2;
  upperSocketRim.position.set(-1.9, 0.16, -0.26);
  interiorGroup.add(upperSocketRim);

  const upperSocketHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 18)),
    warmGrooveShadowMat,
  );
  upperSocketHole.rotation.x = Math.PI / 2;
  upperSocketHole.position.set(-1.9, 0.16, -0.265);
  interiorGroup.add(upperSocketHole);

  const lowerSocketRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 20)),
    nylonWhiteMat,
  );
  lowerSocketRim.rotation.x = Math.PI / 2;
  lowerSocketRim.position.set(-1.9, -0.54, -0.26);
  interiorGroup.add(lowerSocketRim);

  const lowerSocketHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 16)),
    warmGrooveShadowMat,
  );
  lowerSocketHole.rotation.x = Math.PI / 2;
  lowerSocketHole.position.set(-1.9, -0.54, -0.265);
  interiorGroup.add(lowerSocketHole);

  // Lower-Left (world +X) White Battery Bay with Dangling Red & Black 9V PP9 Snap Connectors!
  const addWire = (pts: Array<[number, number, number]>, mat: THREE.Material, radius = 0.019) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    interiorGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 26, radius, 8, false)), mat));
  };

  // Black negative battery lead + circular PP9 terminal disc in lower-left bay
  addWire(
    [
      [0.64, -0.34, 0.2],
      [1.12, -0.44, 0.18],
      [1.36, -0.68, 0.14],
      [1.58, -0.84, 0.1],
    ],
    wireBlackMat,
    0.022,
  );
  const blackSnap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20)),
    phenolicBrownMat,
  );
  blackSnap.rotation.x = Math.PI / 2;
  blackSnap.position.set(1.62, -0.86, 0.08);
  interiorGroup.add(blackSnap);
  const blackStud = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 14)),
    brushedAlumMat,
  );
  blackStud.rotation.x = Math.PI / 2;
  blackStud.position.set(1.62, -0.86, 0.06);
  interiorGroup.add(blackStud);

  // Red positive battery lead + circular PP9 terminal disc in lower-left bay
  addWire(
    [
      [0.64, -0.28, 0.18],
      [0.98, -0.42, 0.16],
      [1.04, -0.76, 0.12],
    ],
    wireRedMat,
    0.022,
  );
  const redSnap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 20)),
    phenolicBrownMat,
  );
  redSnap.rotation.x = Math.PI / 2;
  redSnap.position.set(1.06, -0.78, 0.1);
  interiorGroup.add(redSnap);

  // Colorful 1960s internal ferrite-to-PCB hookup looms (green, yellow, white, red — exact look of BLOSM-964-20184!)
  addWire(
    [
      [1.42, 0.78, -0.02],
      [1.15, 0.74, 0.08],
      [0.45, 0.72, 0.04],
      [-0.4, 0.62, 0.02],
      [-1.12, 0.84, -0.04],
    ],
    wireGreenMat,
    0.017,
  );
  addWire(
    [
      [1.48, 0.56, 0.06],
      [1.12, 0.76, 0.04],
      [0.32, 0.74, 0.06],
      [-0.78, 0.68, 0.06],
      [-1.34, 0.86, -0.04],
    ],
    wireYellowMat,
    0.017,
  );
  addWire(
    [
      [0.54, 0.82, -0.06],
      [0.12, 0.68, 0.06],
      [-0.46, 0.78, -0.04],
    ],
    wireWhiteMat,
    0.017,
  );
  addWire(
    [
      [-1.42, 0.82, -0.06],
      [-1.68, 0.52, 0.0],
      [-1.78, 0.16, 0.04],
    ],
    wireGreenMat,
    0.016,
  );

  // 6. Removable Matte-Black Molded Rear Shell (`backplateGroup`, exact match to BLOSM-964-20181 & BLOSM-964-20183!)
  const backplateGroup = new THREE.Group();
  cabinet.add(backplateGroup);

  const shellDepth = 0.78; // inset slightly forward of rear panel (-0.62) so zero Z-fighting seams!
  const shellCenterZ = -0.185;
  const shellWallT = 0.075;

  // Main rear black panel (lower 74%)
  const rearLowerPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, H * 0.74, shellWallT)),
    blackShellMat,
  );
  rearLowerPanel.position.set(0, -H * 0.13, -0.62 + shellWallT / 2);
  rearLowerPanel.castShadow = !isSoftwareGl;
  rearLowerPanel.receiveShadow = !isSoftwareGl;
  backplateGroup.add(rearLowerPanel);

  // Stepped upper rear shoulder panel (upper 26%, slightly recessed like BLOSM-964-20183!)
  const rearUpperPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.01, H * 0.26, shellWallT)),
    blackShellMat,
  );
  rearUpperPanel.position.set(0, H * 0.37, -0.575 + shellWallT / 2);
  rearUpperPanel.castShadow = !isSoftwareGl;
  backplateGroup.add(rearUpperPanel);

  // Horizontal step ledge catching rim highlight between upper & lower rear planes
  const stepLedge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, 0.035, 0.065)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x454a50, roughness: 0.48, metalness: 0.22 })),
  );
  stepLedge.position.set(0, H * 0.24, -0.595);
  backplateGroup.add(stepLedge);

  // Black top, bottom, left, and right wrap-around sidewalls (inset 0.01 inside outer rear edges so zero seam artifacts)
  const blackTopWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.01, shellWallT, shellDepth)),
    blackShellMat,
  );
  blackTopWall.position.set(0, H / 2 - shellWallT / 2, shellCenterZ + 0.02);
  blackTopWall.castShadow = !isSoftwareGl;
  backplateGroup.add(blackTopWall);

  const blackBotWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.01, shellWallT, shellDepth)),
    blackShellMat,
  );
  blackBotWall.position.set(0, -H / 2 + shellWallT / 2, shellCenterZ);
  blackBotWall.castShadow = !isSoftwareGl;
  backplateGroup.add(blackBotWall);

  [-1, 1].forEach((side) => {
    const blackSideWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shellWallT, H - 0.01, shellDepth)),
      blackShellMat,
    );
    blackSideWall.position.set(side * (W / 2 - shellWallT / 2), 0, shellCenterZ);
    blackSideWall.castShadow = !isSoftwareGl;
    backplateGroup.add(blackSideWall);
  });

  // Flush Retractable Chrome Top Carrying Handle Bar nestled cleanly along top edge (visible in BLOSM-964-20183!)
  const chromeTopBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W * 0.84, 0.052, 0.14)),
    chromeMat,
  );
  chromeTopBar.position.set(0, H / 2 + 0.014, -0.52);
  backplateGroup.add(chromeTopBar);

  // Iconic Large Bright-Chrome Center Coin Thumbscrew on Rear Face (x = 0, y = +0.22, BLOSM-964-20183!)
  const thumbScrewGroup = new THREE.Group();
  thumbScrewGroup.position.set(0, 0.22, -0.625);
  backplateGroup.add(thumbScrewGroup);

  const screwHead = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.175, 0.185, 0.048, 28)),
    chromeMat,
  );
  screwHead.rotation.x = Math.PI / 2;
  thumbScrewGroup.add(screwHead);

  const coinSlot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.29, 0.036, 0.025)),
    warmGrooveShadowMat,
  );
  coinSlot.rotation.z = -0.78;
  coinSlot.position.z = -0.022;
  thumbScrewGroup.add(coinSlot);

  // Two Exterior Rear Socket Bezels on Viewer's Right (world x = -1.90, matching BLOSM-964-20183!)
  const rearUpperSocketRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.155, 0.155, 0.05, 24)),
    chromeMat,
  );
  rearUpperSocketRing.rotation.x = Math.PI / 2;
  rearUpperSocketRing.position.set(-1.9, 0.16, -0.625);
  backplateGroup.add(rearUpperSocketRing);

  const rearUpperSocketBore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 20)),
    warmGrooveShadowMat,
  );
  rearUpperSocketBore.rotation.x = Math.PI / 2;
  rearUpperSocketBore.position.set(-1.9, 0.16, -0.632);
  backplateGroup.add(rearUpperSocketBore);

  const rearLowerSocketRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 20)),
    brushedAlumMat,
  );
  rearLowerSocketRing.rotation.x = Math.PI / 2;
  rearLowerSocketRing.position.set(-1.9, -0.54, -0.625);
  backplateGroup.add(rearLowerSocketRing);

  const rearLowerSocketBore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 18)),
    warmGrooveShadowMat,
  );
  rearLowerSocketBore.rotation.x = Math.PI / 2;
  rearLowerSocketBore.position.set(-1.9, -0.54, -0.632);
  backplateGroup.add(rearLowerSocketBore);

  // Dummy subtle PointLights to satisfy RadioModelRig contract cleanly
  const dialBulbLeft = new THREE.PointLight(0xffb580, 0, 2.5);
  dialBulbLeft.position.set(-0.6, stripY, stripZ + 0.3);
  cabinet.add(dialBulbLeft);
  const dialBulbRight = new THREE.PointLight(0xffb580, 0, 2.5);
  dialBulbRight.position.set(0.6, stripY, stripZ + 0.3);
  cabinet.add(dialBulbRight);
  const valveLight = new THREE.PointLight(0xffb566, 0, 2.5);
  valveLight.position.set(0, 0, -0.2);
  cabinet.add(valveLight);

  // --- Visual State Applicator ---
  const applyVisualState: RadioModelRig['applyVisualState'] = (state) => {
    // Glide white vertical pointer smoothly across the center crimson dial window
    pointerGroup.position.x = THREE.MathUtils.lerp(pointerMinX, pointerMaxX, state.dialPosition);

    // Subtle crisp gleam on crimson dial strip when powered on
    dialPlateMaterial.emissiveIntensity = 0.03 + state.glowFactor * 0.08;

    // Spin left white ribbed volume thumbwheel horizontally around Y
    volumeWheelGroup.rotation.y = (state.volume - 0.5) * Math.PI * 1.5;

    // Spin right white ribbed tuning thumbwheel horizontally around Y
    tuningWheelGroup.rotation.y = state.tuningWheelAngle * 0.45;

    // Rotate signature round pewter-center waveband selector knob
    wavebandGroup.rotation.z = state.wavebandAngle;

    // Subtle hover highlight on waveband knob
    const hMat = wavebandHoverRing.material as THREE.MeshBasicMaterial;
    hMat.opacity = state.hoveredKnob === 'waveband' ? 0.72 : 0.0;

    // Smoothly slide removable matte-black rear shell away on Open Back to showcase the 1960s transistor chassis!
    const openT = state.backOpenFactor ?? 0;
    const ease = openT * openT * (3 - 2 * openT);
    backplateGroup.position.set(ease * 3.9, ease * 0.2, -ease * 1.5);
    backplateGroup.rotation.y = ease * 0.6;
    backplateGroup.visible = openT < 0.94;
  };

  return {
    root,
    knobs: {
      tuning: tuningWheelGroup,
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
