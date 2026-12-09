import * as THREE from 'three';
import { KnobControlId, RadioModelRig } from './buildRadioModel';
import { Crf230Textures } from './crf230Textures';

/**
 * Builds the 3D Sony CRF-230 World Zone 23-Band Receiver modeled directly from the
 * Snellings Museum artefact photographs (BLOSM-876-20181 through 201815).
 * Features black Rexine cabinet with brushed-aluminum vertical extrusions, 3 telescoping
 * chrome whip aerials, upper black louvered speaker grille with SONY WORLD ZONE badge,
 * S-Unit/Battery analog needle meter, 3 scrolling illuminated frequency drums behind
 * glowing orange-red hairlines, 6 cream band pushbuttons, 3 giant brushed-aluminum
 * tuning flywheels, left-flank pull-out SW selector handle, and a hinged rear hatch
 * opening downward to expose the AC cord bay & twin white Sony 6×D battery tubes.
 */
export function buildCrf230Model(
  textures: Crf230Textures,
  isSoftwareGl: boolean,
): RadioModelRig {
  const root = new THREE.Group();
  root.name = 'SonyCrf230Root';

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

  // --- Physical Materials ---
  const blackRexineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.blackRexineAlbedo,
      bumpMap: textures.blackRexineBump,
      bumpScale: 0.014,
      roughness: 0.64,
      metalness: 0.06,
    }),
  );

  const brushedAlumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9dfe4,
      roughness: 0.28,
      metalness: 0.86,
    }),
  );

  const spunSilverCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6ebf0,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0f4f8,
      roughness: 0.14,
      metalness: 0.96,
    }),
  );

  const gunmetalSurroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x676c72,
      roughness: 0.44,
      metalness: 0.36,
    }),
  );

  const darkCharcoalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26292e,
      roughness: 0.56,
      metalness: 0.22,
    }),
  );

  const deepCavityMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181c,
      roughness: 0.72,
      metalness: 0.12,
    }),
  );

  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181a1d,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );

  const creamButtonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xefe9d5,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.4,
      clearcoatRoughness: 0.22,
    }),
  );

  const brassContactMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9a354,
      roughness: 0.32,
      metalness: 0.84,
    }),
  );

  const orangeHairlineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5222,
      emissive: new THREE.Color(0xff4a18),
      emissiveIntensity: 1.05,
      roughness: 0.28,
      metalness: 0.05,
    }),
  );

  const acPilotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: new THREE.Color(0xff8c1a),
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.05,
    }),
  );

  const clearAcrylicMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.18,
      depthWrite: false,
    }),
  );

  // Tabletop walnut surface & contact grounding shadow
  const tabletopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tabletopAlbedo,
      roughnessMap: textures.tabletopRoughness,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );
  const tabletop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 24)), tabletopMat);
  tabletop.rotation.x = -Math.PI / 2;
  tabletop.position.y = 0;
  tabletop.receiveShadow = !isSoftwareGl;
  root.add(tabletop);

  // Contact shadow grounding plane
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const sg = sctx.createRadialGradient(128, 128, 16, 128, 128, 122);
    sg.addColorStop(0, 'rgba(0,0,0,0.58)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 256, 256);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    }),
  );
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.6, 3.6)),
    contactShadowMat,
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.002;
  root.add(contactShadow);

  // --- Cabinet Geometry Dimensions ---
  // Grounded on 2 rubber feet (h = 0.14) so bottom of case sits at y = 0.14, top at y = 3.46
  const W = 4.66;
  const H = 3.32;
  const D = 1.84;
  const footH = 0.14;
  const yBot = footH;
  const yTop = yBot + H; // 3.46
  const yMid = yBot + H * 0.5; // 1.80
  const zFront = D * 0.5; // +0.92
  const zRear = -D * 0.5; // -0.92

  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'Crf230Cabinet';
  root.add(cabinetGroup);

  // 2 Short cylindrical rubber feet matching crf_9.jpg
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.145, footH, 20));
  [-1.44, 1.44].forEach((fx) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, footH * 0.5, 0.0);
    foot.castShadow = !isSoftwareGl;
    cabinetGroup.add(foot);
  });

  // Hollow black Rexine cabinet walls so upper rear battery compartment has genuine physical depth
  const wallT = 0.11;
  // Top deck slab
  const topWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, wallT, D)), blackRexineMat);
  topWall.position.set(0, yTop - wallT * 0.5, 0);
  topWall.castShadow = !isSoftwareGl;
  topWall.receiveShadow = !isSoftwareGl;
  cabinetGroup.add(topWall);

  // Bottom slab
  const botWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, wallT, D)), blackRexineMat);
  botWall.position.set(0, yBot + wallT * 0.5, 0);
  botWall.castShadow = !isSoftwareGl;
  cabinetGroup.add(botWall);

  // Left & Right black Rexine side walls
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(wallT, H, D));
  [-W * 0.5 + wallT * 0.5, W * 0.5 - wallT * 0.5].forEach((sx) => {
    const wall = new THREE.Mesh(sideWallGeo, blackRexineMat);
    wall.position.set(sx, yMid, 0);
    wall.castShadow = !isSoftwareGl;
    wall.receiveShadow = !isSoftwareGl;
    cabinetGroup.add(wall);
  });

  // Solid front-half core + lower-rear core (leaves upper rear y = 1.60..3.34, z = -0.90..-0.08 hollow!)
  const frontCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - wallT * 2 + 0.02, H - wallT * 2 + 0.02, 1.02)),
    deepCavityMat,
  );
  frontCore.position.set(0, yMid, 0.39);
  cabinetGroup.add(frontCore);

  const lowerRearCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - wallT * 2 + 0.02, 1.46, 0.80)),
    deepCavityMat,
  );
  lowerRearCore.position.set(0, yBot + 0.74, -0.50);
  cabinetGroup.add(lowerRearCore);

  // --- Brushed-Aluminum Vertical Side Extrusions & Top/Bottom Face Bars (crf_9.jpg) ---
  const sideExtrusionGeo = trackGeo(new THREE.BoxGeometry(0.115, H + 0.01, 0.14));
  [-W * 0.5 + 0.105, W * 0.5 - 0.105].forEach((ex) => {
    const bar = new THREE.Mesh(sideExtrusionGeo, brushedAlumMat);
    bar.position.set(ex, yMid, zFront - 0.03);
    bar.castShadow = !isSoftwareGl;
    cabinetGroup.add(bar);
  });

  // Top & Bottom horizontal front aluminum rails
  const topFrontBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.22, 0.155, 0.08)),
    brushedAlumMat,
  );
  topFrontBar.position.set(0, yTop - 0.078, zFront - 0.015);
  cabinetGroup.add(topFrontBar);

  const botFrontBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.22, 0.125, 0.08)),
    brushedAlumMat,
  );
  botFrontBar.position.set(0, yBot + 0.062, zFront - 0.015);
  cabinetGroup.add(botFrontBar);

  // Subtle thin silver piping bead along top-rear & side-rear perimeter (crf_10.jpg & crf_14.jpg)
  const rearTopBead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W - 0.08, 0.055, 0.06)),
    brushedAlumMat,
  );
  rearTopBead.position.set(0, yTop - 0.03, zRear + 0.02);
  cabinetGroup.add(rearTopBead);

  const rearSideBeadGeo = trackGeo(new THREE.BoxGeometry(0.035, H - 0.06, 0.04));
  [-W * 0.5 + 0.02, W * 0.5 - 0.02].forEach((bx) => {
    const bead = new THREE.Mesh(rearSideBeadGeo, brushedAlumMat);
    bead.position.set(bx, yMid, zRear + 0.02);
    cabinetGroup.add(bead);
  });

  // --- Top Carrying Handle, Clasp Latches & 3 Telescoping Chrome Whip Aerials (crf_8.jpg & crf_14.jpg) ---
  const handleTray = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.70, 0.035, 0.44)),
    darkCharcoalMat,
  );
  handleTray.position.set(0, yTop + 0.012, 0.04);
  cabinetGroup.add(handleTray);

  const handleTrayRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.74, 0.022, 0.48)),
    brushedAlumMat,
  );
  handleTrayRim.position.set(0, yTop + 0.006, 0.04);
  cabinetGroup.add(handleTrayRim);

  // Sculpted curved black carrying handle (local to yTop so scaling keeps arch cleanly above top deck)
  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, yTop + 0.02, 0.04);
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.01, 0),
    new THREE.Vector3(-0.42, 0.21, 0),
    new THREE.Vector3(0.0, 0.29, 0),
    new THREE.Vector3(0.42, 0.21, 0),
    new THREE.Vector3(0.62, 0.01, 0),
  ]);
  const handleStrap = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(handleCurve, 28, 0.046, 12, false)),
    rubberMat,
  );
  handleStrap.scale.set(1, 0.92, 1.45);
  handleStrap.castShadow = !isSoftwareGl;
  handleGroup.add(handleStrap);
  cabinetGroup.add(handleGroup);

  // Chrome handle end mounts & top front cover clasps
  const handleBracketGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.22));
  [-0.64, 0.64].forEach((hx) => {
    const br = new THREE.Mesh(handleBracketGeo, chromeMat);
    br.position.set(hx, yTop + 0.04, 0.04);
    cabinetGroup.add(br);
  });

  const claspGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.045, 0.16));
  [-1.36, 1.36].forEach((cx) => {
    const clasp = new THREE.Mesh(claspGeo, chromeMat);
    clasp.position.set(cx, yTop + 0.022, 0.72);
    cabinetGroup.add(clasp);
  });

  // 3 Iconic Telescoping Chrome Whip Aerials (1 left-rear, 2 right-rear matching crf_8.jpg!)
  const aerialSpecs = [
    { x: -1.78, z: -0.68, height: 1.18 },
    { x: 1.34, z: -0.68, height: 1.38 },
    { x: 1.78, z: -0.68, height: 1.56 },
  ];
  aerialSpecs.forEach(({ x, z, height }) => {
    const aerialGroup = new THREE.Group();
    aerialGroup.position.set(x, yTop, z);

    // Recessed bezel collar on top deck
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.074, 0.03, 18)),
      chromeMat,
    );
    collar.position.y = 0.015;
    aerialGroup.add(collar);

    // 4 stepped telescoping chrome stages
    const stages = 4;
    let curY = 0.02;
    const segH = height / stages;
    for (let s = 0; s < stages; s++) {
      const r = 0.029 - s * 0.0052;
      const seg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 0.94, r, segH + 0.01, 14)),
        chromeMat,
      );
      seg.position.y = curY + segH * 0.5;
      seg.castShadow = !isSoftwareGl;
      aerialGroup.add(seg);
      curY += segH;
    }

    // Signature cylindrical knurled chrome antenna tip cap (crf_8.jpg)
    const tip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.055, 16)),
      chromeMat,
    );
    tip.position.y = height + 0.035;
    aerialGroup.add(tip);

    cabinetGroup.add(aerialGroup);
  });

  // --- Front Communications Faceplate Assembly (z = +0.92, matching crf_9.jpg) ---

  // 1. Upper Full-Width Black Perforated Aluminum Speaker Grille (y = 2.34..3.28)
  const grilleW = 4.24;
  const grilleH = 0.94;
  const grilleY = 2.81;

  const speakerGrilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.speakerGrilleAlbedo,
      bumpMap: textures.speakerGrilleBump,
      bumpScale: 0.018,
      roughness: 0.42,
      metalness: 0.52,
    }),
  );
  const grilleMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(grilleW, grilleH)),
    speakerGrilleMat,
  );
  grilleMesh.position.set(0, grilleY, zFront + 0.008);
  cabinetGroup.add(grilleMesh);

  // Crisp brushed-aluminum rectangular picture frame around speaker grille
  const gFrameT = 0.042;
  const gFrameD = 0.035;
  const gFrameTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(grilleW + gFrameT * 2, gFrameT, gFrameD)),
    brushedAlumMat,
  );
  gFrameTop.position.set(0, grilleY + grilleH * 0.5 + gFrameT * 0.5, zFront + 0.012);
  cabinetGroup.add(gFrameTop);

  const gFrameBot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(grilleW + gFrameT * 2, gFrameT, gFrameD)),
    brushedAlumMat,
  );
  gFrameBot.position.set(0, grilleY - grilleH * 0.5 - gFrameT * 0.5, zFront + 0.012);
  cabinetGroup.add(gFrameBot);

  const gFrameSideGeo = trackGeo(new THREE.BoxGeometry(gFrameT, grilleH, gFrameD));
  [-grilleW * 0.5 - gFrameT * 0.5, grilleW * 0.5 + gFrameT * 0.5].forEach((gx) => {
    const side = new THREE.Mesh(gFrameSideGeo, brushedAlumMat);
    side.position.set(gx, grilleY, zFront + 0.012);
    cabinetGroup.add(side);
  });

  // Iconic SONY WORLD ZONE Rectangular Badge (upper-right corner of speaker grille, crf_9.jpg)
  const sonyBadgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sonyBadgeAlbedo,
      roughness: 0.34,
      metalness: 0.55,
    }),
  );
  const badgeBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.275, 0.036)),
    brushedAlumMat,
  );
  badgeBacking.position.set(1.52, 3.06, zFront + 0.02);
  cabinetGroup.add(badgeBacking);

  const badgeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.74, 0.26)), sonyBadgeMat);
  badgeFace.position.set(1.52, 3.06, zFront + 0.04);
  cabinetGroup.add(badgeFace);

  // 2. Mid-Upper Recessed Communications Instrument Bay (y = 1.64..2.32, center y = 1.98)
  const instPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.34, 0.68, 0.03)),
    gunmetalSurroundMat,
  );
  instPlate.position.set(0, 1.98, zFront + 0.002);
  cabinetGroup.add(instPlate);

  // Dark matte-charcoal stepped dial bezel frame (x = -1.96..+1.96, y = 1.70..2.26)
  const dialBezelOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.96, 0.56, 0.055)),
    darkCharcoalMat,
  );
  dialBezelOuter.position.set(0, 1.98, zFront + 0.022);
  cabinetGroup.add(dialBezelOuter);

  // Recessed black instrument backing behind all windows
  const dialWellBack = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.84, 0.44)),
    deepCavityMat,
  );
  dialWellBack.position.set(0, 1.98, zFront + 0.051);
  cabinetGroup.add(dialWellBack);

  // Subtle metallic chrome divider mullions framing the meter & 3 drum windows
  const mullionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3f45,
      roughness: 0.42,
      metalness: 0.48,
    }),
  );

  // --- Left S-UNIT / BATTERY INDICATOR Analog Meter (x = -1.62, y = 2.00) ---
  const sMeterMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sMeterAlbedo,
      emissiveMap: textures.sMeterEmissive,
      emissive: new THREE.Color(0xffdfa6),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.05,
    }),
  );
  const sMeterFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.34)), sMeterMat);
  sMeterFace.position.set(-1.60, 2.00, zFront + 0.054);
  cabinetGroup.add(sMeterFace);

  // Animated 3D Physical S-Meter Needle pivoting smoothly with signalStrength!
  const sMeterNeedlePivot = new THREE.Group();
  sMeterNeedlePivot.position.set(-1.60, 1.845, zFront + 0.058);
  const needleBlade = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.01, 0.245, 0.006)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7f8fa,
        emissive: new THREE.Color(0xffb866),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      }),
    ),
  );
  needleBlade.position.y = 0.13;
  sMeterNeedlePivot.add(needleBlade);
  cabinetGroup.add(sMeterNeedlePivot);

  // Subtle dark meter border frame
  const sMeterFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.60, 0.025, 0.02)), mullionMat);
  sMeterFrameTop.position.set(-1.60, 2.18, zFront + 0.058);
  cabinetGroup.add(sMeterFrameTop);

  // --- SW Band Readout Window (x = -1.03, y = 1.97) ---
  const swWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.swBandWindowAlbedo,
      emissiveMap: textures.swBandWindowAlbedo,
      emissive: new THREE.Color(0xffe1ae),
      emissiveIntensity: 0.32,
      roughness: 0.38,
    }),
  );
  const swWindowFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.38, 0.19)), swWindowMat);
  swWindowFace.position.set(-1.02, 1.96, zFront + 0.054);
  cabinetGroup.add(swWindowFace);

  // --- 3 Scrolling Illuminated Communications Drum Dial Windows ---
  // Configure UV repeat so each window shows a crisp ~28% vertical slice of its tall frequency drum
  textures.drumSw219Albedo.repeat.set(1, 0.28);
  textures.drumSw1MwLwAlbedo.repeat.set(1, 0.28);
  textures.drumFmAlbedo.repeat.set(1, 0.28);

  const drumSw219Mat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.drumSw219Albedo,
      emissiveMap: textures.drumSw219Albedo,
      emissive: new THREE.Color(0xffe2ad),
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );
  const drumSw1MwLwMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.drumSw1MwLwAlbedo,
      emissiveMap: textures.drumSw1MwLwAlbedo,
      emissive: new THREE.Color(0xffe2ad),
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );
  const drumFmMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.drumFmAlbedo,
      emissiveMap: textures.drumFmAlbedo,
      emissive: new THREE.Color(0xffe2ad),
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );

  const drumWindows = [
    { x: -0.45, w: 0.56, mat: drumSw219Mat },
    { x: 0.48, w: 1.02, mat: drumSw1MwLwMat },
    { x: 1.44, w: 0.72, mat: drumFmMat },
  ];

  drumWindows.forEach(({ x, w, mat }) => {
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, 0.36)), mat);
    face.position.set(x, 1.98, zFront + 0.054);
    cabinetGroup.add(face);

    // Crisp recessed hairline frame around each drum window
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.04, 0.022, 0.018)), mullionMat);
    topBar.position.set(x, 2.165, zFront + 0.058);
    cabinetGroup.add(topBar);
    const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.04, 0.022, 0.018)), mullionMat);
    botBar.position.set(x, 1.795, zFront + 0.058);
    cabinetGroup.add(botBar);

    // Iconic bright glowing orange-red horizontal index cursor line (crf_9.jpg!)
    const hairline = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.02, 0.012, 0.008)),
      orangeHairlineMat,
    );
    hairline.position.set(x, 1.98, zFront + 0.062);
    cabinetGroup.add(hairline);
  });

  // Clear protective acrylic glass over the entire instrument bay
  const dialGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.86, 0.46)),
    clearAcrylicMat,
  );
  dialGlass.position.set(0, 1.98, zFront + 0.068);
  cabinetGroup.add(dialGlass);

  // Subtle backlit warm dial illumination point lights (angled softly so zero circular glare on glass)
  const dialBulbLeft = new THREE.PointLight(0xffcb78, 0.32, 2.4, 2);
  dialBulbLeft.position.set(-1.15, 2.38, zFront + 0.55);
  cabinetGroup.add(dialBulbLeft);

  const dialBulbRight = new THREE.PointLight(0xffcb78, 0.32, 2.4, 2);
  dialBulbRight.position.set(1.15, 2.38, zFront + 0.55);
  cabinetGroup.add(dialBulbRight);

  // 3. Satin Gunmetal Pushbutton & Main Control Deck (y = 0.62..1.64)
  const frontDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.frontDeckAlbedo,
      roughness: 0.42,
      metalness: 0.34,
    }),
  );
  const frontDeck = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.34, 1.02)), frontDeckMat);
  frontDeck.position.set(0, 1.13, zFront + 0.008);
  cabinetGroup.add(frontDeck);

  // Corner mounting Phillips screws along front deck flanks
  const screwGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12));
  const screwPositions: Array<[number, number]> = [
    [-2.07, 2.22],
    [2.07, 2.22],
    [-2.07, 0.72],
    [2.07, 0.72],
    [-2.07, 0.44],
    [2.07, 0.44],
  ];
  screwPositions.forEach(([sx, sy]) => {
    const sc = new THREE.Mesh(screwGeo, chromeMat);
    sc.rotation.x = Math.PI / 2;
    sc.position.set(sx, sy, zFront + 0.016);
    cabinetGroup.add(sc);
  });

  // --- Utility Pushbuttons (AC pilot, LIGHT, BATTERY CHECK, CALIBRATOR) ---
  const acBezel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.035, 16)),
    chromeMat,
  );
  acBezel.rotation.x = Math.PI / 2;
  acBezel.position.set(-1.90, 1.485, zFront + 0.022);
  cabinetGroup.add(acBezel);

  const acJewel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 12, 10)), acPilotMat);
  acJewel.position.set(-1.90, 1.485, zFront + 0.038);
  cabinetGroup.add(acJewel);

  // LIGHT & BATTERY CHECK chrome push-switches
  [-1.66, -1.36].forEach((bx) => {
    const well = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.02)), darkCharcoalMat);
    well.position.set(bx, 1.485, zFront + 0.015);
    cabinetGroup.add(well);
    const btn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.035, 0.08, 16)),
      chromeMat,
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, 1.485, zFront + 0.045);
    cabinetGroup.add(btn);
  });

  // CALIBRATOR round knurled silver button
  const calibBtn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.06, 0.09, 20)),
    spunSilverCapMat,
  );
  calibBtn.rotation.x = Math.PI / 2;
  calibBtn.position.set(-0.92, 1.485, zFront + 0.048);
  cabinetGroup.add(calibBtn);

  // --- 6 Cream-Ivory Rectangular Waveband Pushbuttons (crf_9.jpg!) ---
  const bandButtonSpecs = [
    { id: 'sw219', x: -0.48 },
    { id: 'sw1', x: 0.14 },
    { id: 'mw', x: 0.46 },
    { id: 'lw', x: 0.78 },
    { id: 'fm1', x: 1.32 },
    { id: 'fm2', x: 1.64 },
  ];
  const bandButtonMeshes: Record<string, THREE.Mesh> = {};
  const bandButtonGeo = trackGeo(new THREE.BoxGeometry(0.285, 0.102, 0.12));
  const bandWellGeo = trackGeo(new THREE.BoxGeometry(0.31, 0.125, 0.02));

  bandButtonSpecs.forEach(({ id, x }) => {
    const well = new THREE.Mesh(bandWellGeo, deepCavityMat);
    well.position.set(x, 1.485, zFront + 0.012);
    cabinetGroup.add(well);

    const btn = new THREE.Mesh(bandButtonGeo, creamButtonMat);
    btn.position.set(x, 1.485, zFront + 0.058);
    btn.castShadow = !isSoftwareGl;
    cabinetGroup.add(btn);
    bandButtonMeshes[id] = btn;
  });

  // --- Small Left Fluted Knobs (BASS, TREBLE -> tone, VOLUME -> volume, MGC) ---
  const buildSmallKnob = (x: number, y: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, zFront + 0.012);

    // Fluted black skirt
    const skirt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.098, 0.12, 20)),
      darkCharcoalMat,
    );
    skirt.rotation.x = Math.PI / 2;
    skirt.position.z = 0.06;
    skirt.castShadow = !isSoftwareGl;
    g.add(skirt);

    // Gleaming spun-aluminum front cap
    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.072, 0.078, 0.036, 20)),
      spunSilverCapMat,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.125;
    g.add(cap);

    // Crisp black radial pointer bar
    const tick = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.054, 0.012)),
      deepCavityMat,
    );
    tick.position.set(0, 0.032, 0.145);
    g.add(tick);

    cabinetGroup.add(g);
    return g;
  };

  buildSmallKnob(-1.86, 1.15); // BASS (decorative flat)
  const toneKnob = buildSmallKnob(-1.51, 1.15); // TREBLE -> interactive tone!
  const volumeKnob = buildSmallKnob(-1.14, 1.15); // VOLUME -> interactive volume!
  buildSmallKnob(-1.14, 0.80); // MGC PULL ON

  // Vertical Chrome POWER ON/OFF Bat Toggle Switch (x = -1.68, y = 0.81)
  const powerPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.18, 0.02)),
    deepCavityMat,
  );
  powerPlate.position.set(-1.68, 0.81, zFront + 0.014);
  cabinetGroup.add(powerPlate);

  const powerTogglePivot = new THREE.Group();
  powerTogglePivot.position.set(-1.68, 0.81, zFront + 0.025);
  const powerBat = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.014, 0.14, 14)),
    chromeMat,
  );
  powerBat.rotation.x = Math.PI / 2;
  powerBat.position.z = 0.065;
  powerTogglePivot.add(powerBat);
  const powerTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 12, 10)), chromeMat);
  powerTip.position.z = 0.135;
  powerTogglePivot.add(powerTip);
  cabinetGroup.add(powerTogglePivot);

  // --- 3 Giant Machined Brushed-Aluminum Flywheel Tuning Knobs (crf_9.jpg!) ---
  const buildGiantFlywheel = (x: number, y: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, zFront + 0.012);

    // Subtle dark recessed mounting ring
    const trimRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.275, 0.282, 0.025, 36)),
      darkCharcoalMat,
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.z = 0.012;
    g.add(trimRing);

    // Heavy matte-black knurled flywheel barrel
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.246, 0.258, 0.19, 36)),
      rubberMat,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.105;
    barrel.castShadow = !isSoftwareGl;
    g.add(barrel);

    // Fine knurled grip ribs around flywheel perimeter
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.014, 0.165));
    const ribCount = 24;
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, darkCharcoalMat);
      rib.position.set(Math.cos(a) * 0.252, Math.sin(a) * 0.252, 0.105);
      rib.rotation.z = a;
      g.add(rib);
    }

    // Gleaming brushed spun-aluminum circular front faceplate
    const silverFace = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.205, 0.218, 0.042, 36)),
      spunSilverCapMat,
    );
    silverFace.rotation.x = Math.PI / 2;
    silverFace.position.z = 0.21;
    g.add(silverFace);

    // Subtle machined finger dimple dot so flywheel rotation is visually unmistakable
    const dimple = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16)),
      brushedAlumMat,
    );
    dimple.rotation.x = Math.PI / 2;
    dimple.position.set(0, 0.125, 0.232);
    g.add(dimple);

    cabinetGroup.add(g);
    return g;
  };

  const flywheelSw219 = buildGiantFlywheel(-0.46, 0.94);
  const flywheelSw1MwLw = buildGiantFlywheel(0.49, 0.94);
  const flywheelFm = buildGiantFlywheel(1.44, 0.94);

  // 4. Bottom Charcoal-Black Communications Sub-Panel (y = 0.26..0.60)
  const subPanelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.subPanelAlbedo,
      roughness: 0.52,
      metalness: 0.26,
    }),
  );
  const subPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.34, 0.34)), subPanelMat);
  subPanel.position.set(0, 0.43, zFront + 0.008);
  cabinetGroup.add(subPanel);

  // HEADPHONE (1/4") & EARPHONE (3.5mm) chrome jacks
  const hpRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.032, 18)),
    chromeMat,
  );
  hpRing.rotation.x = Math.PI / 2;
  hpRing.position.set(-1.86, 0.45, zFront + 0.018);
  cabinetGroup.add(hpRing);
  const hpHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.038, 14)),
    deepCavityMat,
  );
  hpHole.rotation.x = Math.PI / 2;
  hpHole.position.set(-1.86, 0.45, zFront + 0.02);
  cabinetGroup.add(hpHole);

  const epRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 16)),
    chromeMat,
  );
  epRing.rotation.x = Math.PI / 2;
  epRing.position.set(-1.52, 0.45, zFront + 0.018);
  cabinetGroup.add(epRing);
  const epHole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.036, 12)),
    deepCavityMat,
  );
  epHole.rotation.x = Math.PI / 2;
  epHole.position.set(-1.52, 0.45, zFront + 0.02);
  cabinetGroup.add(epHole);

  // BFO knob + ON/OFF white button
  buildSmallKnob(-0.80, 0.45);
  const bfoBtn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.032, 0.06, 14)),
    creamButtonMat,
  );
  bfoBtn.rotation.x = Math.PI / 2;
  bfoBtn.position.set(-0.63, 0.39, zFront + 0.032);
  cabinetGroup.add(bfoBtn);

  // 5 Miniature Chrome Toggle Switches (SENSITIVITY, ANL, SELECTIVITY, MUTING, AFC)
  const miniToggleXs = [0.41, 0.64, 0.88, 1.23, 1.48];
  const toggleNutGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 6));
  const toggleBatGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.01, 0.11, 10));
  miniToggleXs.forEach((tx, idx) => {
    const nut = new THREE.Mesh(toggleNutGeo, chromeMat);
    nut.rotation.x = Math.PI / 2;
    nut.position.set(tx, 0.46, zFront + 0.018);
    cabinetGroup.add(nut);

    const bat = new THREE.Mesh(toggleBatGeo, chromeMat);
    bat.rotation.x = Math.PI / 2 + (idx % 2 === 0 ? -0.32 : 0.28);
    bat.position.set(tx, 0.46 + (idx % 2 === 0 ? 0.016 : -0.014), zFront + 0.065);
    cabinetGroup.add(bat);
  });

  // --- Left Flank Iconic Shortwave Band Selector Pull-Out Handle (x = -W/2, crf_10.jpg!) ---
  const sideSelectorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sideSelectorAlbedo,
      roughness: 0.46,
      metalness: 0.24,
    }),
  );
  const sidePlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.96, 0.96)),
    darkCharcoalMat,
  );
  sidePlate.position.set(-W * 0.5 - 0.02, 1.66, 0.06);
  cabinetGroup.add(sidePlate);

  const sidePlateFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.94, 0.94)),
    sideSelectorMat,
  );
  sidePlateFace.rotation.y = -Math.PI / 2;
  sidePlateFace.position.set(-W * 0.5 - 0.05, 1.66, 0.06);
  cabinetGroup.add(sidePlateFace);

  // Recessed circular chrome ring & rotating pull-out chrome crank bar
  const sideRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.24, 0.032, 14, 32)),
    chromeMat,
  );
  sideRing.rotation.y = -Math.PI / 2;
  sideRing.position.set(-W * 0.5 - 0.055, 1.56, 0.06);
  cabinetGroup.add(sideRing);

  const sideWell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.225, 0.225, 0.03, 28)),
    deepCavityMat,
  );
  sideWell.rotation.z = Math.PI / 2;
  sideWell.position.set(-W * 0.5 - 0.042, 1.56, 0.06);
  cabinetGroup.add(sideWell);

  const sideSelectorKnob = new THREE.Group();
  sideSelectorKnob.position.set(-W * 0.5 - 0.056, 1.56, 0.06);
  const crankBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.042, 0.41)),
    chromeMat,
  );
  crankBar.position.x = -0.02;
  sideSelectorKnob.add(crankBar);
  cabinetGroup.add(sideSelectorKnob);

  // --- Rear Panel & Hinged Upper Rear Battery/Cord Compartment (z = -0.92, crf_14.jpg!) ---

  // Permanent Lower Rear Communications Bay (y = 0.20..1.52, facing -Z)
  const rearLowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rearLowerPanelAlbedo,
      roughness: 0.48,
      metalness: 0.28,
    }),
  );
  const rearLowerFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.36, 1.32)), rearLowerMat);
  rearLowerFace.rotation.y = Math.PI;
  rearLowerFace.position.set(0, 0.86, zRear - 0.004);
  cabinetGroup.add(rearLowerFace);

  // 3D Hardware protruding cleanly from Lower Rear Bay (note: viewing from -Z, canvas left is +X!)
  // Map canvas X [0..2048] -> world X [+2.18 .. -2.18], canvas Y [0..640] -> world Y [1.52 .. 0.20]
  const rearX = (px: number) => 2.18 - (px / 2048) * 4.36;
  const rearY = (py: number) => 1.52 - (py / 640) * 1.32;

  // 6 Knurled Silver/Chrome External Antenna Binding Posts (crf_14.jpg)
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.11, 16));
  const postCoords: Array<[number, number]> = [
    [514, 245],
    [588, 245],
    [694, 245],
    [804, 245],
    [514, 385],
    [588, 385],
    [694, 385],
    [804, 385],
  ];
  postCoords.forEach(([px, py]) => {
    const post = new THREE.Mesh(postGeo, chromeMat);
    post.rotation.x = Math.PI / 2;
    post.position.set(rearX(px), rearY(py), zRear - 0.052);
    cabinetGroup.add(post);
  });

  // ROD ANT <-> EXT ANT black slide switch
  const rodSlide = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.06, 0.06)),
    rubberMat,
  );
  rodSlide.position.set(rearX(585), rearY(525), zRear - 0.025);
  cabinetGroup.add(rodSlide);

  // 4 Chrome RCA Phono Jacks (REC, EXT SP, MPX-OUT, AUX-IN)
  const rcaGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.05, 16));
  [
    [1598, 400],
    [1664, 400],
    [1598, 488],
    [1664, 488],
  ].forEach(([px, py]) => {
    const jack = new THREE.Mesh(rcaGeo, chromeMat);
    jack.rotation.x = Math.PI / 2;
    jack.position.set(rearX(px), rearY(py), zRear - 0.022);
    cabinetGroup.add(jack);
  });

  // 5-Pin Circular Metallic TAPE DIN Socket
  const dinOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.098, 0.042, 22)),
    brushedAlumMat,
  );
  dinOuter.rotation.x = Math.PI / 2;
  dinOuter.position.set(rearX(1774), rearY(438), zRear - 0.02);
  cabinetGroup.add(dinOuter);

  const dinCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.066, 0.066, 0.048, 18)),
    deepCavityMat,
  );
  dinCore.rotation.x = Math.PI / 2;
  dinCore.position.set(rearX(1774), rearY(438), zRear - 0.024);
  cabinetGroup.add(dinCore);

  // 500mA Black Knurled Fuse Holder Cap
  const fuseCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.078, 0.085, 20)),
    rubberMat,
  );
  fuseCap.rotation.x = Math.PI / 2;
  fuseCap.position.set(rearX(1898), rearY(226), zRear - 0.04);
  cabinetGroup.add(fuseCap);

  // AC/DC IN 4-pin black power inlet socket
  const acInBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.16, 0.05)),
    deepCavityMat,
  );
  acInBox.position.set(rearX(1896), rearY(432), zRear - 0.02);
  cabinetGroup.add(acInBox);

  // --- Interior Upper Rear Compartment (Revealed When Open Back Is Toggled — crf_14.jpg!) ---
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'Crf230RearInterior';
  cabinetGroup.add(interiorGroup);

  // Dark molded rear bulkhead wall behind battery & AC cord compartments
  const rearBulkhead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.36, 1.72, 0.08)),
    deepCavityMat,
  );
  rearBulkhead.position.set(0, 2.46, -0.14);
  interiorGroup.add(rearBulkhead);

  // Divider wall separating AC cord bay (left in crf_14.jpg -> +X) and battery chamber (right -> -X)
  // Remember: when camera looks from -Z toward +Z, camera-LEFT is +X and camera-RIGHT is -X!
  const bayDivider = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 1.54, 0.72)),
    darkCharcoalMat,
  );
  bayDivider.position.set(0.46, 2.46, -0.52);
  interiorGroup.add(bayDivider);

  // Left AC Cord Storage Pocket (camera-left = +X, x = +0.60..+1.82)
  const cordPocketFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.16, 1.32, 0.05)),
    darkCharcoalMat,
  );
  cordPocketFrame.position.set(1.22, 2.46, -0.22);
  interiorGroup.add(cordPocketFrame);

  // Coiled black AC power cord nestled cleanly inside the AC storage pocket
  const cordTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.28, 0.042, 12, 28)),
    rubberMat,
  );
  cordTorus.position.set(1.22, 2.38, -0.48);
  interiorGroup.add(cordTorus);

  // Right Battery Chamber (camera-right = -X, x = -1.86..+0.34) with 2 stacked white Sony 3×D Battery Tubes!
  const batteryTubeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.batteryTubeAlbedo,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );

  // 2 Stacked cylindrical white Sony battery tubes (top y = 2.74, bottom y = 2.18)
  // Cylinder U=0.5 faces +Z by default; rotating Z by +90° and X by -90° faces the printed Sony typography upright toward -Z!
  const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 1.88, 28));
  [2.74, 2.18].forEach((ty) => {
    const tube = new THREE.Mesh(tubeGeo, batteryTubeMat);
    tube.rotation.order = 'YXZ';
    tube.rotation.z = Math.PI / 2;
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-0.74, ty, -0.52);
    interiorGroup.add(tube);
  });

  // Brass & chrome battery contact plates + coiled spring terminals at both ends of battery bay
  const contactPlateGeo = trackGeo(new THREE.BoxGeometry(0.05, 1.18, 0.56));
  [-1.78, 0.30].forEach((cx) => {
    const plate = new THREE.Mesh(contactPlateGeo, brassContactMat);
    plate.position.set(cx, 2.46, -0.52);
    interiorGroup.add(plate);
  });

  // Helical-look chrome spring rings pressing against the white battery tubes
  const springGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.016, 10, 18));
  [2.74, 2.18].forEach((ty) => {
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(springGeo, chromeMat);
      sp.rotation.y = Math.PI / 2;
      sp.position.set(-1.73 + s * 0.032, ty, -0.52);
      interiorGroup.add(sp);
    }
  });

  // Top chrome thumbscrew latch tabs along top lip of open rear compartment (matching crf_14.jpg)
  const tabGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.04));
  [-1.12, 1.12].forEach((tx) => {
    const tab = new THREE.Mesh(tabGeo, chromeMat);
    tab.position.set(tx, 3.22, zRear + 0.05);
    interiorGroup.add(tab);
  });

  // --- Hinged Upper Rear Hatch Door (backplateGroup — swings down 92° on Open Back!) ---
  const backplateGroup = new THREE.Group();
  backplateGroup.name = 'Crf230RearHatch';
  // Bottom hinge edge sits cleanly at y = 1.60, z = -0.92
  backplateGroup.position.set(0, 1.60, zRear);
  cabinetGroup.add(backplateGroup);

  const hatchH = 1.72;
  const hatchW = 4.38;
  const hatchOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(hatchW, hatchH, 0.055)),
    blackRexineMat,
  );
  hatchOuter.position.set(0, hatchH * 0.5, 0.02);
  hatchOuter.castShadow = !isSoftwareGl;
  backplateGroup.add(hatchOuter);

  const hatchInner = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(hatchW - 0.08, hatchH - 0.08)),
    darkCharcoalMat,
  );
  hatchInner.position.set(0, hatchH * 0.5, 0.05);
  backplateGroup.add(hatchInner);

  // 2 Chrome slotted thumbscrew fasteners near top edge of rear hatch
  const thumbScrewGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 16));
  [-1.12, 1.12].forEach((tx) => {
    const ts = new THREE.Mesh(thumbScrewGeo, chromeMat);
    ts.rotation.x = Math.PI / 2;
    ts.position.set(tx, hatchH - 0.14, -0.025);
    backplateGroup.add(ts);
  });

  // --- Invisible Generous Raycast Hitboxes for Direct 3D Knob Dragging & Wheel ---
  const hitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      visible: false,
    }),
  );
  const knobHitboxes: THREE.Mesh[] = [];
  const addHitbox = (
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    knobId: KnobControlId,
    targetBandGroup?: 'sw' | 'am' | 'fm',
  ) => {
    const mesh = new THREE.Mesh(trackGeo(geo), hitboxMat);
    mesh.position.set(...pos);
    mesh.userData.knobId = knobId;
    if (targetBandGroup) {
      mesh.userData.targetBandGroup = targetBandGroup;
    }
    cabinetGroup.add(mesh);
    knobHitboxes.push(mesh);
  };

  // Each of the 3 Giant Silver Flywheel Knobs independently tunes its own band & drum!
  addHitbox(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 16), [-0.46, 0.94, zFront + 0.14], 'tuning', 'sw');
  addHitbox(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 16), [0.49, 0.94, zFront + 0.14], 'tuning', 'am');
  addHitbox(new THREE.CylinderGeometry(0.32, 0.32, 0.34, 16), [1.44, 0.94, zFront + 0.14], 'tuning', 'fm');
  // Rotate cylinder hitboxes so circular cap faces +Z
  knobHitboxes.forEach((h) => {
    h.rotation.x = Math.PI / 2;
  });

  // TREBLE -> tone, VOLUME -> volume
  const toneHit = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.15, 12, 10)),
    hitboxMat,
  );
  toneHit.position.set(-1.51, 1.15, zFront + 0.10);
  toneHit.userData.knobId = 'tone';
  cabinetGroup.add(toneHit);
  knobHitboxes.push(toneHit);

  const volHit = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.15, 12, 10)),
    hitboxMat,
  );
  volHit.position.set(-1.14, 1.15, zFront + 0.10);
  volHit.userData.knobId = 'volume';
  cabinetGroup.add(volHit);
  knobHitboxes.push(volHit);

  // Cream band pushbutton strip + Left-flank pull-out SW selector handle both control waveband!
  const bandBarHit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.22, 0.24)), hitboxMat);
  bandBarHit.position.set(0.58, 1.485, zFront + 0.08);
  bandBarHit.userData.knobId = 'waveband';
  cabinetGroup.add(bandBarHit);
  knobHitboxes.push(bandBarHit);

  const sideBandHit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.72, 0.72)), hitboxMat);
  sideBandHit.position.set(-W * 0.5 - 0.08, 1.56, 0.06);
  sideBandHit.userData.knobId = 'waveband';
  cabinetGroup.add(sideBandHit);
  knobHitboxes.push(sideBandHit);

  // Dummy pointerGroup & valveMaterials to satisfy RadioModelRig contract cleanly
  const pointerGroup = new THREE.Group();
  const valveLight = new THREE.PointLight(0xff9b38, 0.0, 1.0);
  valveLight.visible = false;
  cabinetGroup.add(valveLight);

  // Independent per-drum scroll & flywheel rotation state (turning one flywheel never moves the other two!)
  const drumScroll = { sw: 0.34, am: 0.42, fm: 0.50 };
  const wheelAngle = { sw: 0, am: 0, fm: 0 };

  // --- Apply Visual State (Runs every animated frame) ---
  const applyVisualState: RadioModelRig['applyVisualState'] = (state) => {
    const signalStrength = state.signalStrength ?? 0;
    const backOpenFactor = state.backOpenFactor ?? 0;

    // Identify which of the 3 independent tuning sections is active from discrete activeBand
    // (prevents mid-transition wavebandAngle damping from ever nudging an unrelated drum/flywheel!)
    const activeBucket: 'sw' | 'am' | 'fm' = state.activeBand
      ? state.activeBand === 'SW'
        ? 'sw'
        : state.activeBand === 'VHF'
          ? 'fm'
          : 'am'
      : state.wavebandAngle < 0.25
        ? 'am'
        : state.wavebandAngle < 0.58
          ? 'sw'
          : 'fm';

    // 1. Update ONLY the active band's frequency drum & flywheel; keep the other two stationary!
    drumScroll[activeBucket] = 0.08 + state.dialPosition * 0.62;
    wheelAngle[activeBucket] = state.tuningWheelAngle;

    textures.drumSw219Albedo.offset.y = drumScroll.sw;
    textures.drumSw1MwLwAlbedo.offset.y = drumScroll.am;
    textures.drumFmAlbedo.offset.y = drumScroll.fm;

    flywheelSw219.rotation.z = wheelAngle.sw;
    flywheelSw1MwLw.rotation.z = wheelAngle.am;
    flywheelFm.rotation.z = wheelAngle.fm;

    // 2. Rotate VOLUME & TREBLE small silver-capped knobs independently
    volumeKnob.rotation.z = 2.2 - state.volume * 4.4;
    toneKnob.rotation.z = 2.1 - state.tone * 4.2;

    // 4. Flip POWER chrome toggle bat smoothly (up when powered ON, down when OFF)
    powerTogglePivot.rotation.x = THREE.MathUtils.lerp(0.36, -0.36, state.glowFactor);

    // 5. Rotate left-flank pull-out Shortwave Band Selector handle + depress active cream band button
    sideSelectorKnob.rotation.x = state.wavebandAngle * 1.4;
    let activeBtnId = 'fm1';
    if (state.activeBand) {
      if (state.activeBand === 'LONG') activeBtnId = 'lw';
      else if (state.activeBand === 'MED') activeBtnId = 'mw';
      else if (state.activeBand === 'SW') activeBtnId = 'sw219';
      else activeBtnId = state.dialPosition >= 0.5 ? 'fm2' : 'fm1';
    } else if (state.wavebandAngle < -0.1) activeBtnId = 'lw';
    else if (state.wavebandAngle < 0.25) activeBtnId = 'mw';
    else if (state.wavebandAngle < 0.58) activeBtnId = 'sw219';
    else activeBtnId = 'fm1';

    Object.entries(bandButtonMeshes).forEach(([id, btn]) => {
      btn.position.z = zFront + (id === activeBtnId ? 0.022 : 0.062);
    });

    // 6. Animate S-Unit / Battery analog needle smoothly with signal strength & power!
    const meterDeflection = state.glowFactor * (0.14 + signalStrength * 0.78);
    // Needle swings from +0.58 rad (left/zero) to -0.58 rad (right/S-9 peak)
    sMeterNeedlePivot.rotation.z = 0.56 - meterDeflection * 1.12;

    // 7. Dial backlighting, orange hairlines & warm AC pilot jewel
    const glow = state.glowFactor;
    sMeterMat.emissiveIntensity = 0.08 + glow * 0.65;
    swWindowMat.emissiveIntensity = 0.06 + glow * 0.45;
    drumSw219Mat.emissiveIntensity = 0.08 + glow * 0.65;
    drumSw1MwLwMat.emissiveIntensity = 0.08 + glow * 0.68;
    drumFmMat.emissiveIntensity = 0.08 + glow * 0.68;
    orangeHairlineMat.emissiveIntensity = 0.25 + glow * 1.15;
    acPilotMat.emissiveIntensity = glow * 1.85;
    dialBulbLeft.intensity = glow * 0.55;
    dialBulbRight.intensity = glow * 0.55;

    // 8. Hinged Upper Rear Hatch swings smoothly outward & downward 92° on Open Back (crf_14.jpg!)
    // Since hatch extends in +Y from hinge at zRear, rotating around +X by -1.60 rad swings top toward -Z & down!
    backplateGroup.rotation.x = -backOpenFactor * 1.60;
  };

  return {
    root,
    knobs: {
      tuning: flywheelSw1MwLw,
      volume: volumeKnob,
      tone: toneKnob,
      waveband: sideSelectorKnob,
    },
    knobHitboxes,
    pointerGroup,
    dialPlateMaterial: drumSw1MwLwMat,
    dialBulbLeft,
    dialBulbRight,
    valveMaterials: [],
    valveLight,
    pointerMinX: -1.0,
    pointerMaxX: 1.0,
    applyVisualState,
    dispose: () => {
      shadowTex.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
