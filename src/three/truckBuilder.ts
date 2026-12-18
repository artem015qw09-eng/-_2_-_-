import * as THREE from 'three';
import { CargoType, FmStationId, TruckModelId, TruckTuning } from '../types/game';
import { TRUCK_CATALOG } from '../world/worldData';
import {
  CockpitGpsDisplay,
  createBusWindowsTexture,
  createCockpitGpsDisplay,
  createContactShadowTexture,
  createContainerBumpTexture,
  createDashboardTexture,
  createGrilleTexture,
  createLicensePlateTexture,
  createTireTreadTexture,
  createVerticalChromeGrilleTexture,
} from './proceduralTextures';

export interface TruckMeshRig {
  root: THREE.Group;
  cabGroup: THREE.Group;
  cabExteriorGroup: THREE.Group;
  carAssemblyGroup: THREE.Group;
  frontWheels: THREE.Group[];
  allWheelSpinMeshes: THREE.Mesh[];
  headlightLeft: THREE.SpotLight | null;
  headlightRight: THREE.SpotLight | null;
  headlightBeams: THREE.Mesh[];
  brakeLightMat: THREE.MeshStandardMaterial;
  headlightLensMat: THREE.MeshStandardMaterial;
  lightbarLensMat: THREE.MeshStandardMaterial;
  turnLeftMat: THREE.MeshStandardMaterial;
  turnRightMat: THREE.MeshStandardMaterial;
  updateVisuals: (model: TruckModelId, tuning: TruckTuning, companyColor: string) => void;
  setCockpitMode: (isCockpit: boolean) => void;
  setPlateText: (plate: string) => void;
}

export interface TrafficVehicleRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  headlightMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  headlightBeams: THREE.Mesh[];
}

export interface CockpitRig {
  root: THREE.Group;
  steeringWheel: THREE.Group;
  speedNeedle: THREE.Mesh;
  rpmNeedle: THREE.Mesh;
  gaugeMat: THREE.MeshStandardMaterial;
  needleMat: THREE.MeshBasicMaterial;
  mirrorSurfaceL: THREE.Mesh;
  mirrorSurfaceR: THREE.Mesh;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  hoodMesh: THREE.Mesh;
  hoodMat: THREE.MeshPhysicalMaterial;
  rainOverlay: THREE.Mesh;
  gpsDisplay: CockpitGpsDisplay;
  setVehicleClass: (isCar: boolean, isLongnose: boolean) => void;
  setFmStationVisual: (station: FmStationId) => void;
}

export interface PoliceCarRig {
  root: THREE.Group;
  redBeaconMat: THREE.MeshStandardMaterial;
  blueBeaconMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
}

export interface BanditCarRig {
  root: THREE.Group;
  strobeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
}

export interface EscortCarRig {
  root: THREE.Group;
  amberLeftMat: THREE.MeshStandardMaterial;
  amberRightMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
}

let sharedTireMat: THREE.MeshStandardMaterial | null = null;
let sharedGrilleMat: THREE.MeshStandardMaterial | null = null;
let sharedVertGrilleMat: THREE.MeshStandardMaterial | null = null;
let sharedPlateMat: THREE.MeshStandardMaterial | null = null;
let sharedContainerBump: THREE.CanvasTexture | null = null;
let sharedBusWindows: THREE.CanvasTexture | null = null;

function getSharedTireMaterial(): THREE.MeshStandardMaterial {
  if (!sharedTireMat) {
    sharedTireMat = new THREE.MeshStandardMaterial({
      color: 0x181b22,
      map: createTireTreadTexture(4),
      roughness: 0.85,
      metalness: 0.06,
    });
  }
  return sharedTireMat;
}

function getSharedGrilleMaterial(): THREE.MeshStandardMaterial {
  if (!sharedGrilleMat) {
    sharedGrilleMat = new THREE.MeshStandardMaterial({
      map: createGrilleTexture(4),
      roughness: 0.28,
      metalness: 0.84,
    });
  }
  return sharedGrilleMat;
}

function getSharedVerticalGrilleMaterial(): THREE.MeshStandardMaterial {
  if (!sharedVertGrilleMat) {
    sharedVertGrilleMat = new THREE.MeshStandardMaterial({
      map: createVerticalChromeGrilleTexture(4),
      roughness: 0.24,
      metalness: 0.88,
    });
  }
  return sharedVertGrilleMat;
}

function getSharedPlateMaterial(): THREE.MeshStandardMaterial {
  if (!sharedPlateMat) {
    sharedPlateMat = new THREE.MeshStandardMaterial({
      map: createLicensePlateTexture(),
      roughness: 0.44,
      metalness: 0.12,
    });
  }
  return sharedPlateMat;
}

function makeWheelAssembly(
  radius = 0.56,
  width = 0.36,
  lugBolts = true
): { group: THREE.Group; spinMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMesh = new THREE.Mesh(tireGeo, getSharedTireMaterial());
  tireMesh.castShadow = true;

  // Alloy outer rim (anti-glare brushed alloy)
  const rimGeo = new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.028, 22);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xaab4c2,
    roughness: 0.28,
    metalness: 0.84,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  tireMesh.add(rimMesh);

  // Recessed inner brake rotor & spokes
  const dishGeo = new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, width + 0.042, 18);
  dishGeo.rotateZ(Math.PI / 2);
  const dishMesh = new THREE.Mesh(
    dishGeo,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 })
  );
  tireMesh.add(dishMesh);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.4, radius * 0.24, radius * 0.18),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 })
  );
  caliper.position.set(0, radius * 0.24, -radius * 0.2);
  group.add(caliper);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.078, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, rimMat);
  tireMesh.add(hubMesh);

  if (lugBolts) {
    const lugGeo = new THREE.CylinderGeometry(0.022, 0.022, width + 0.065, 6);
    lugGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, rimMat);
      lug.position.set(0, Math.cos(a) * radius * 0.32, Math.sin(a) * radius * 0.32);
      tireMesh.add(lug);
    }
  }

  group.add(tireMesh);
  return { group, spinMesh: tireMesh };
}

function makeBeveledBoxGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.05
): THREE.ExtrudeGeometry {
  const hw = Math.max(0.04, w * 0.5 - bevel);
  const hh = Math.max(0.04, h * 0.5 - bevel);
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.04, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function buildExtrudedCaboverShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.42, -0.04);
  s.lineTo(0.92, -0.04);
  s.lineTo(1.06, 0.22);
  s.lineTo(1.04, 0.82);
  s.lineTo(0.76, 1.66);
  s.lineTo(0.42, 1.94);
  s.lineTo(-0.2, 1.98);
  s.lineTo(-1.38, 1.96);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.26,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -1.13);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedLongnoseCabShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.58, -0.08);
  s.lineTo(0.48, -0.08);
  s.lineTo(0.48, 0.98);
  s.lineTo(0.22, 1.72);
  s.lineTo(-0.12, 1.94);
  s.lineTo(-1.54, 1.92);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -1.1);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedHoodShape(): THREE.ExtrudeGeometry {
  // Sculpted sloped nose with integrated lower radiator skirt so it sits flush on chassis rails
  const s = new THREE.Shape();
  s.moveTo(0.4, -0.14);
  s.lineTo(1.2, -0.14);
  s.lineTo(1.42, 0.34);
  s.lineTo(2.14, 0.34);
  s.lineTo(2.3, -0.06);
  s.lineTo(2.34, 0.92);
  s.lineTo(2.08, 1.07);
  s.lineTo(1.15, 1.13);
  s.lineTo(0.4, 1.17);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -0.83);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildExtrudedFenderArch(): THREE.ExtrudeGeometry {
  // Full contoured wheel arch hugging 0.56m tire cleanly
  const s = new THREE.Shape();
  s.moveTo(-0.82, -0.18);
  s.lineTo(-0.62, 0.38);
  s.lineTo(-0.22, 0.54);
  s.lineTo(0.28, 0.54);
  s.lineTo(0.68, 0.38);
  s.lineTo(0.8, 0.02);
  s.lineTo(0.58, 0.02);
  s.lineTo(0.44, 0.3);
  s.lineTo(0.0, 0.38);
  s.lineTo(-0.44, 0.3);
  s.lineTo(-0.58, -0.18);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.22);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildAeroRoofPodShape(length = 1.98, height = 0.44): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-length * 0.5, 0);
  s.lineTo(length * 0.5, 0);
  s.lineTo(length * 0.32, height * 0.85);
  s.lineTo(-length * 0.1, height);
  s.lineTo(-length * 0.48, height * 0.92);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -1.08);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildAerodynamicSleeperShape(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.62, -0.06);
  s.lineTo(0.58, -0.06);
  s.lineTo(0.58, 1.88);
  s.lineTo(-0.18, 1.94);
  s.lineTo(-0.56, 1.76);
  s.lineTo(-0.62, 1.2);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 2.18,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -1.09);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildSuvBodyShape(): THREE.ExtrudeGeometry {
  // Sculpted G-Class / Premium SUV silhouette with wheel arch cutouts & sloped windshield
  const s = new THREE.Shape();
  s.moveTo(-2.22, 0.28);
  s.lineTo(-1.82, 0.28);
  s.lineTo(-1.66, 0.72);
  s.lineTo(-1.1, 0.72);
  s.lineTo(-0.94, 0.28);
  s.lineTo(0.96, 0.28);
  s.lineTo(1.12, 0.72);
  s.lineTo(1.68, 0.72);
  s.lineTo(1.84, 0.28);
  s.lineTo(2.24, 0.3);
  s.lineTo(2.26, 0.94);
  s.lineTo(2.04, 1.06);
  s.lineTo(0.86, 1.12);
  s.lineTo(0.42, 1.82);
  s.lineTo(-1.88, 1.82);
  s.lineTo(-2.14, 1.66);
  s.lineTo(-2.22, 0.98);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -0.88);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function buildTruckMesh(
  initialModel: TruckModelId,
  initialTuning: TruckTuning,
  companyColor: string,
  withSpotlights = false,
  initialPlate = 'АА 7742 КВ'
): TruckMeshRig {
  const root = new THREE.Group();
  let currentPlate = initialPlate || 'АА 7742 КВ';
  let currentIsCar = TRUCK_CATALOG[initialModel].vehicleClass === 'car';
  let currentCockpit = false;
  const plateTex = createLicensePlateTexture(currentPlate);
  const rigPlateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.44,
    metalness: 0.12,
  });

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 9.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.84,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const truckChassisGroup = new THREE.Group();
  root.add(truckChassisGroup);

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.56,
    metalness: 0.65,
  });
  const railGeo = new THREE.BoxGeometry(0.16, 0.3, 7.8);
  const leftRail = new THREE.Mesh(railGeo, chassisMat);
  leftRail.position.set(-0.54, 0.72, -0.1);
  leftRail.castShadow = true;
  const rightRail = new THREE.Mesh(railGeo, chassisMat);
  rightRail.position.set(0.54, 0.72, -0.1);
  rightRail.castShadow = true;
  for (const cz of [3.35, 2.3, 0.8, -1.2, -3.2]) {
    const cm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.16), chassisMat);
    cm.position.set(0, 0.72, cz);
    truckChassisGroup.add(cm);
  }
  truckChassisGroup.add(leftRail, rightRail);

  // Rear Quarter Fenders + Mudflaps
  const fenderGeo = makeBeveledBoxGeometry(0.54, 0.14, 2.86, 0.03);
  const fenderL = new THREE.Mesh(fenderGeo, chassisMat);
  fenderL.position.set(-1.12, 1.2, -2.3);
  const fenderR = new THREE.Mesh(fenderGeo, chassisMat);
  fenderR.position.set(1.12, 1.2, -2.3);
  const flapGeo = new THREE.BoxGeometry(0.48, 0.44, 0.05);
  const flapL = new THREE.Mesh(flapGeo, chassisMat);
  flapL.position.set(-1.12, 0.42, -3.74);
  const flapR = new THREE.Mesh(flapGeo, chassisMat);
  flapR.position.set(1.12, 0.42, -3.74);
  truckChassisGroup.add(fenderL, fenderR, flapL, flapR);

  // Fifth-Wheel Hitch Saddle
  const hitchMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.62, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.86 })
  );
  hitchMesh.position.set(0, 0.96, -2.2);
  const hitchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.95), chassisMat);
  hitchPlate.position.set(0, 0.91, -2.2);
  truckChassisGroup.add(hitchMesh, hitchPlate);

  // Brushed Aluminum Fuel Tanks + Mounting Straps + Steps (anti-glare)
  const tankMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b5,
    roughness: 0.3,
    metalness: 0.82,
  });
  const tankGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.55, 20);
  tankGeo.rotateX(Math.PI / 2);
  const tankL = new THREE.Mesh(tankGeo, tankMat);
  tankL.position.set(-1.02, 0.68, -0.25);
  const tankR = new THREE.Mesh(tankGeo, tankMat);
  tankR.position.set(1.02, 0.68, -0.25);
  const strapGeo = new THREE.CylinderGeometry(0.335, 0.335, 0.08, 18);
  strapGeo.rotateX(Math.PI / 2);
  for (const sz of [-0.65, 0.15]) {
    const sL = new THREE.Mesh(strapGeo, chassisMat);
    sL.position.set(-1.02, 0.68, sz);
    const sR = new THREE.Mesh(strapGeo, chassisMat);
    sR.position.set(1.02, 0.68, sz);
    truckChassisGroup.add(sL, sR);
  }
  const stepGeo = new THREE.BoxGeometry(0.24, 0.06, 0.62);
  const stepL = new THREE.Mesh(stepGeo, tankMat);
  stepL.position.set(-1.18, 0.52, 1.05);
  const stepR = new THREE.Mesh(stepGeo, tankMat);
  stepR.position.set(1.18, 0.52, 1.05);
  truckChassisGroup.add(tankL, tankR, stepL, stepR);

  // 6 Heavy Truck Wheels
  const truckFrontWheels: THREE.Group[] = [];
  const truckWheelSpinMeshes: THREE.Mesh[] = [];
  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-1.12, 0.56, 2.08, true],
    [1.12, 0.56, 2.08, true],
    [-1.14, 0.56, -1.65, false],
    [1.14, 0.56, -1.65, false],
    [-1.14, 0.56, -2.95, false],
    [1.14, 0.56, -2.95, false],
  ];
  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const { group, spinMesh } = makeWheelAssembly(0.56, isFront ? 0.34 : 0.44, true);
    group.position.set(wx, wy, wz);
    truckChassisGroup.add(group);
    truckWheelSpinMeshes.push(spinMesh);
    if (isFront) truckFrontWheels.push(group);
  }

  // Rear Lights & Plate
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const turnLeftMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const turnRightMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.2, 0.14), chassisMat);
  tailBar.position.set(0, 0.72, -3.88);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), brakeLightMat);
  tailL.position.set(-0.78, 0.72, -3.96);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), brakeLightMat);
  tailR.position.set(0.78, 0.72, -3.96);
  const rearTurnL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), turnLeftMat);
  rearTurnL.position.set(-1.07, 0.72, -3.96);
  const rearTurnR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), turnRightMat);
  rearTurnR.position.set(1.07, 0.72, -3.96);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), rigPlateMat);
  rearPlate.position.set(0, 0.72, -3.96);
  rearPlate.rotation.y = Math.PI;
  truckChassisGroup.add(tailBar, tailL, tailR, rearTurnL, rearTurnR, rearPlate);

  // Suspended Cab Group
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0, 0.88, 1.35);
  root.add(cabGroup);

  const cabExteriorGroup = new THREE.Group();
  cabGroup.add(cabExteriorGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: initialTuning.cabColor,
    roughness: 0.34,
    metalness: 0.36,
    clearcoat: 0.44,
    clearcoatRoughness: 0.24,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    color: companyColor,
    roughness: 0.4,
    metalness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1526,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    opacity: 0.9,
    transparent: true,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b5,
    roughness: 0.28,
    metalness: 0.8,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc99612,
    roughness: 0.28,
    metalness: 0.8,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.68,
    metalness: 0.24,
  });
  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.42,
  });
  const headlightLensMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8a0,
    emissive: 0xfacc15,
    emissiveIntensity: 0.42,
    roughness: 0.18,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.35,
  });

  // ==========================================================
  // CABOVER BODY + BRAND-SPECIFIC SIGNATURE KITS
  // ==========================================================
  const caboverBodyGroup = new THREE.Group();
  const caboverShell = new THREE.Mesh(buildExtrudedCaboverShape(), paintMat);
  caboverShell.castShadow = true;
  caboverShell.receiveShadow = true;

  const caboverWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 0.08), glassMat);
  caboverWindshield.position.set(0, 1.27, 0.88);
  caboverWindshield.rotation.x = -0.25;

  const caboverGrilleBezel = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.78, 0.07), chromeMat);
  caboverGrilleBezel.position.set(0, 0.46, 0.985);
  const caboverGrille = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.67, 0.085), getSharedGrilleMaterial());
  caboverGrille.position.set(0, 0.46, 1.0);

  // Brand-specific cabover front signatures
  // 1) Volvo Iron Mark Diagonal Slash
  const volvoSlashGroup = new THREE.Group();
  const vSlash = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.06), chromeMat);
  vSlash.position.set(0, 0.5, 1.055);
  vSlash.rotation.z = -0.36;
  const vCircle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), chromeMat);
  vCircle.rotation.x = Math.PI / 2;
  vCircle.position.set(0, 0.5, 1.055);
  volvoSlashGroup.add(vSlash, vCircle);

  // 2) Mercedes Actros Star Ring & Triple Slats
  const mercStarGroup = new THREE.Group();
  const mRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 20), chromeMat);
  mRing.position.set(0, 0.56, 1.06);
  const mSpoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.03), chromeMat);
  mSpoke1.position.set(0, 0.63, 1.06);
  const mSpoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.15, 0.03), chromeMat);
  mSpoke2.position.set(-0.06, 0.51, 1.06);
  mSpoke2.rotation.z = -0.95;
  const mSpoke3 = mSpoke2.clone();
  mSpoke3.position.x = 0.06;
  mSpoke3.rotation.z = 0.95;
  mercStarGroup.add(mRing, mSpoke1, mSpoke2, mSpoke3);

  // 3) Scania V8 Aggressive Stacked Trap Grille + Crown Slat
  const scaniaV8Group = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.78 - i * 0.12, 0.06, 0.06), chromeMat);
    slat.position.set(0, 0.72 - i * 0.16, 1.05);
    scaniaV8Group.add(slat);
  }
  const scaniaBadge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.06), goldTrimMat);
  scaniaBadge.position.set(0, 0.86, 1.045);
  scaniaV8Group.add(scaniaBadge);

  // 4) KamAZ / MAZ / MAN / DAF Distinct Crest Bar
  const euroCrestBar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 0.06), chromeMat);
  euroCrestBar.position.set(0, 0.78, 1.05);

  const coWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), darkTrimMat);
  coWiperL.position.set(-0.46, 0.96, 0.96);
  coWiperL.rotation.z = 0.14;
  const coWiperR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.02), darkTrimMat);
  coWiperR.position.set(0.46, 0.96, 0.96);
  coWiperR.rotation.z = 0.14;

  const deflGeo = makeBeveledBoxGeometry(0.12, 1.52, 0.42, 0.03);
  const deflL = new THREE.Mesh(deflGeo, paintMat);
  deflL.position.set(-1.18, 0.95, -1.42);
  const deflR = new THREE.Mesh(deflGeo, paintMat);
  deflR.position.set(1.18, 0.95, -1.42);

  // Sculpted Highroof Aero Pod (for Scania S770 / Actros GigaSpace / Volvo FH)
  const highRoofPod = new THREE.Mesh(buildAeroRoofPodShape(1.9, 0.36), paintMat);
  highRoofPod.position.set(0, 2.04, -0.34);

  caboverBodyGroup.add(
    caboverShell,
    caboverWindshield,
    caboverGrilleBezel,
    caboverGrille,
    volvoSlashGroup,
    mercStarGroup,
    scaniaV8Group,
    euroCrestBar,
    coWiperL,
    coWiperR,
    deflL,
    deflR,
    highRoofPod
  );
  cabExteriorGroup.add(caboverBodyGroup);

  // ==========================================================
  // LONGNOSE BODY + SOVIET/KRAZ/AMERICAN CHROME KITS
  // ==========================================================
  const longnoseBodyGroup = new THREE.Group();
  const lnCabShell = new THREE.Mesh(buildExtrudedLongnoseCabShape(), paintMat);
  lnCabShell.castShadow = true;
  lnCabShell.receiveShadow = true;
  const lnHoodShell = new THREE.Mesh(buildExtrudedHoodShape(), paintMat);
  lnHoodShell.castShadow = true;
  const lnWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.64, 0.08), glassMat);
  lnWindshield.position.set(0, 1.32, 0.36);
  lnWindshield.rotation.x = -0.28;

  // Center Split Bar for Classic ZIL / KrAZ split windshield
  const lnSplitPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.1), darkTrimMat);
  lnSplitPost.position.set(0, 1.32, 0.38);
  lnSplitPost.rotation.x = -0.28;

  const lnGrilleBezel = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.96, 0.09), chromeMat);
  lnGrilleBezel.position.set(0, 0.52, 2.28);
  const lnGrilleH = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.84, 0.11), getSharedGrilleMaterial());
  lnGrilleH.position.set(0, 0.52, 2.3);
  const lnGrilleV = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.88, 0.11), getSharedVerticalGrilleMaterial());
  lnGrilleV.position.set(0, 0.52, 2.3);

  const lnHoodOrnament = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.28), chromeMat);
  lnHoodOrnament.position.set(0, 1.12, 2.15);

  const archGeo = buildExtrudedFenderArch();
  // Fender arches aligned cleanly to world z = 3.22 (cabGroup z=1.35 + 1.87 = 3.22) and y = 0.02 (world y=0.90)
  const lnFenderL = new THREE.Mesh(archGeo, paintMat);
  lnFenderL.position.set(-1.05, 0.02, 1.87);
  const lnFenderR = new THREE.Mesh(archGeo, paintMat);
  lnFenderR.position.set(1.05, 0.02, 1.87);
  const lnFenderPodL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 12), chromeMat);
  lnFenderPodL.rotation.x = Math.PI / 2;
  lnFenderPodL.position.set(-1.04, 0.42, 2.3);
  const lnFenderPodR = lnFenderPodL.clone();
  lnFenderPodR.position.x = 1.04;

  // Flush Aerodynamic American Sleeper Pod (Peterbilt 379 / Coronado / Kenworth W900L)
  const usSleeperGroup = new THREE.Group();
  const usSleeperBox = new THREE.Mesh(buildAerodynamicSleeperShape(), paintMat);
  usSleeperBox.position.set(0, 0.02, -2.05);
  usSleeperBox.castShadow = true;
  const usPortholeL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), glassMat);
  usPortholeL.rotation.z = Math.PI / 2;
  usPortholeL.position.set(-1.14, 1.28, -2.05);
  const usPortholeR = usPortholeL.clone();
  usPortholeR.position.x = 1.14;
  usSleeperGroup.add(usSleeperBox, usPortholeL, usPortholeR);

  // Heavy Offroad KrAZ Snorkel + Spare Tire Cab Rack
  const krazHeavyGroup = new THREE.Group();
  const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.85, 10), darkTrimMat);
  snorkel.position.set(1.16, 1.25, 0.52);
  const snorkelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 10), darkTrimMat);
  snorkelCap.position.set(1.16, 2.22, 0.52);
  const spareWheel = makeWheelAssembly(0.5, 0.34, false).group;
  spareWheel.rotation.z = Math.PI / 2;
  spareWheel.position.set(0, 1.22, -1.78);
  krazHeavyGroup.add(snorkel, snorkelCap, spareWheel);

  const lnWiperL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.02), darkTrimMat);
  lnWiperL.position.set(-0.44, 1.05, 0.46);
  lnWiperL.rotation.z = 0.14;
  const lnWiperR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.02), darkTrimMat);
  lnWiperR.position.set(0.44, 1.05, 0.46);
  lnWiperR.rotation.z = 0.14;

  const cleanerGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.66, 14);
  const cleanerL = new THREE.Mesh(cleanerGeo, chromeMat);
  cleanerL.position.set(-0.96, 0.72, 0.62);
  const cleanerR = new THREE.Mesh(cleanerGeo, chromeMat);
  cleanerR.position.set(0.96, 0.72, 0.62);
  const cowlTrim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 0.14), chromeMat);
  cowlTrim.position.set(0, 1.13, 0.44);

  longnoseBodyGroup.add(
    lnCabShell,
    lnHoodShell,
    lnWindshield,
    lnSplitPost,
    lnGrilleBezel,
    lnGrilleH,
    lnGrilleV,
    lnHoodOrnament,
    lnFenderL,
    lnFenderR,
    lnFenderPodL,
    lnFenderPodR,
    usSleeperGroup,
    krazHeavyGroup,
    lnWiperL,
    lnWiperR,
    cleanerL,
    cleanerR,
    cowlTrim
  );
  cabExteriorGroup.add(longnoseBodyGroup);

  // Side Windows, Mirrors, Visor, Horns, Hoses
  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.05), glassMat);
  sideWinL.position.set(-1.18, 1.3, -0.25);
  const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.05), glassMat);
  sideWinR.position.set(1.18, 1.3, -0.25);
  const sleeperWinL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.45), glassMat);
  sleeperWinL.position.set(-1.18, 1.24, -1.05);
  const sleeperWinR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.45), glassMat);
  sleeperWinR.position.set(1.18, 1.24, -1.05);
  const rearCabWin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.38, 0.08), glassMat);
  rearCabWin.position.set(0, 1.28, -1.52);

  const grabGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8);
  const grabL = new THREE.Mesh(grabGeo, chromeMat);
  grabL.position.set(-1.21, 0.88, -0.68);
  const grabR = new THREE.Mesh(grabGeo, chromeMat);
  grabR.position.set(1.21, 0.88, -0.68);

  const visor = new THREE.Mesh(makeBeveledBoxGeometry(2.38, 0.18, 0.36, 0.04), chromeMat);
  visor.position.set(0, 1.84, 0.86);
  for (let i = -2; i <= 2; i++) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), amberLedMat);
    marker.position.set(i * 0.44, 0.11, 0.16);
    visor.add(marker);
  }

  const mirrorArmL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
  mirrorArmL.position.set(-1.28, 1.35, 0.25);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.17), darkTrimMat);
  mirrorL.position.set(-1.38, 1.26, 0.25);
  const mirrorLedL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), turnLeftMat);
  mirrorLedL.position.set(-1.44, 1.26, 0.32);

  const mirrorArmR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
  mirrorArmR.position.set(1.28, 1.35, 0.25);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.17), darkTrimMat);
  mirrorR.position.set(1.38, 1.26, 0.25);
  const mirrorLedR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.05), turnRightMat);
  mirrorLedR.position.set(1.44, 1.26, 0.32);

  const hornGeo = new THREE.CylinderGeometry(0.03, 0.065, 0.54, 10);
  hornGeo.rotateX(Math.PI / 2);
  const hornL = new THREE.Mesh(hornGeo, chromeMat);
  hornL.position.set(-0.55, 2.0, 0.12);
  const hornR = new THREE.Mesh(hornGeo, chromeMat);
  hornR.position.set(0.55, 2.0, 0.12);

  const hoseMatRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  const hoseMatBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  const hoseL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), hoseMatRed);
  hoseL.position.set(-0.24, 0.85, -1.62);
  hoseL.rotation.x = 0.28;
  const hoseR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), hoseMatBlue);
  hoseR.position.set(0.24, 0.85, -1.62);
  hoseR.rotation.x = 0.28;

  cabExteriorGroup.add(
    sideWinL,
    sideWinR,
    sleeperWinL,
    sleeperWinR,
    rearCabWin,
    grabL,
    grabR,
    visor,
    mirrorArmL,
    mirrorL,
    mirrorLedL,
    mirrorArmR,
    mirrorR,
    mirrorLedR,
    hornL,
    hornR,
    hoseL,
    hoseR
  );

  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 2.2), liveryMat);
  stripeL.position.set(-1.2, 0.66, -0.5);
  const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 2.2), liveryMat);
  stripeR.position.set(1.2, 0.66, -0.5);
  cabExteriorGroup.add(stripeL, stripeR);

  const titanTrimGroup = new THREE.Group();
  const titanCrown = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 0.15), goldTrimMat);
  titanCrown.position.set(0, 1.0, 2.3);
  const titanStripeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.45), goldTrimMat);
  titanStripeL.position.set(-1.21, 0.42, -0.45);
  const titanStripeR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 2.45), goldTrimMat);
  titanStripeR.position.set(1.21, 0.42, -0.45);
  titanTrimGroup.add(titanCrown, titanStripeL, titanStripeR);
  cabExteriorGroup.add(titanTrimGroup);

  const bumper = new THREE.Mesh(makeBeveledBoxGeometry(2.48, 0.38, 0.34, 0.05), chromeMat);
  bumper.position.set(0, -0.02, 1.04);
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), rigPlateMat);
  frontPlate.position.set(0, -0.02, 0.175);
  const towHookGeo = new THREE.BoxGeometry(0.07, 0.09, 0.12);
  const hookL = new THREE.Mesh(towHookGeo, darkTrimMat);
  hookL.position.set(-0.52, -0.1, 0.17);
  const hookR = hookL.clone();
  hookR.position.x = 0.52;
  const bumperFogL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.05), headlightLensMat);
  bumperFogL.position.set(-0.88, -0.04, 0.175);
  const bumperFogR = bumperFogL.clone();
  bumperFogR.position.x = 0.88;
  bumper.add(frontPlate, hookL, hookR, bumperFogL, bumperFogR);
  cabExteriorGroup.add(bumper);

  // Door handles on truck cab sides
  const truckHandleGeo = new THREE.BoxGeometry(0.04, 0.06, 0.18);
  const tHandleL = new THREE.Mesh(truckHandleGeo, chromeMat);
  tHandleL.position.set(-1.18, 0.86, 0.1);
  const tHandleR = tHandleL.clone();
  tHandleR.position.x = 1.18;
  cabExteriorGroup.add(tHandleL, tHandleR);

  const hlBezelL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.08), darkTrimMat);
  hlBezelL.position.set(-0.88, 0.25, 1.02);
  const hlBezelR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.08), darkTrimMat);
  hlBezelR.position.set(0.88, 0.25, 1.02);
  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.09), headlightLensMat);
  hlLeft.position.set(-0.88, 0.24, 1.04);
  const hlRight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.09), headlightLensMat);
  hlRight.position.set(0.88, 0.24, 1.04);
  const drlL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.09), drlMat);
  drlL.position.set(-0.88, 0.33, 1.04);
  const drlR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, 0.09), drlMat);
  drlR.position.set(0.88, 0.33, 1.04);
  const turnL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.09), turnLeftMat);
  turnL.position.set(-1.14, 0.25, 1.04);
  const turnR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.09), turnRightMat);
  turnR.position.set(1.14, 0.25, 1.04);
  cabExteriorGroup.add(hlBezelL, hlBezelR, hlLeft, hlRight, drlL, drlR, turnL, turnR);

  // Bullbar
  const bullbarGroup = new THREE.Group();
  const bbBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.15, 10), chromeMat);
  bbBarTop.rotation.z = Math.PI / 2;
  bbBarTop.position.set(0, 0.65, 1.32);
  const bbBarMid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 10), chromeMat);
  bbBarMid.rotation.z = Math.PI / 2;
  bbBarMid.position.set(0, 0.32, 1.36);
  const bbPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), chromeMat);
  bbPostL.position.set(-0.55, 0.35, 1.32);
  const bbPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10), chromeMat);
  bbPostR.position.set(0.55, 0.35, 1.32);
  bullbarGroup.add(bbBarTop, bbBarMid, bbPostL, bbPostR);
  cabExteriorGroup.add(bullbarGroup);

  // Roof Lightbar
  const lightbarGroup = new THREE.Group();
  const lbBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10), chromeMat);
  lbBar.rotation.z = Math.PI / 2;
  lbBar.position.set(0, 2.0, 0.2);
  lightbarGroup.add(lbBar);
  const lightbarLensMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0xfacc15,
    emissiveIntensity: 0.4,
  });
  for (let i = 0; i < 4; i++) {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), lightbarLensMat);
    spot.rotation.x = Math.PI / 2;
    spot.position.set(-0.66 + i * 0.44, 2.04, 0.28);
    lightbarGroup.add(spot);
  }
  cabExteriorGroup.add(lightbarGroup);

  // Chrome Exhaust Stacks
  const exhaustGroup = new THREE.Group();
  const stackGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.45, 12);
  const shieldGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.15, 12, 1, true);
  const stackL = new THREE.Mesh(stackGeo, chromeMat);
  stackL.position.set(-1.18, 1.48, -1.35);
  const shieldL = new THREE.Mesh(shieldGeo, darkTrimMat);
  shieldL.position.set(-1.18, 1.1, -1.35);
  const stackR = new THREE.Mesh(stackGeo, chromeMat);
  stackR.position.set(1.18, 1.48, -1.35);
  const shieldR = new THREE.Mesh(shieldGeo, darkTrimMat);
  shieldR.position.set(1.18, 1.1, -1.35);
  exhaustGroup.add(stackL, shieldL, stackR, shieldR);
  cabExteriorGroup.add(exhaustGroup);

  // Aero Roof Fairing / Sleeper Pod + Side Skirts (sculpted extruded meshes)
  const aeroSleeperGroup = new THREE.Group();
  const roofPod = new THREE.Mesh(buildAeroRoofPodShape(2.05, 0.42), paintMat);
  roofPod.position.set(0, 1.88, -0.34);
  const sideSkirtL = new THREE.Mesh(makeBeveledBoxGeometry(0.11, 0.56, 1.75, 0.03), paintMat);
  sideSkirtL.position.set(-1.2, -0.2, -1.6);
  const sideSkirtR = sideSkirtL.clone();
  sideSkirtR.position.x = 1.2;
  aeroSleeperGroup.add(roofPod, sideSkirtL, sideSkirtR);
  cabExteriorGroup.add(aeroSleeperGroup);

  // Sculpted Aero Roof Spoiler
  const spoilerGroup = new THREE.Group();
  const spoilerWedge = new THREE.Mesh(buildAeroRoofPodShape(1.22, 0.46), paintMat);
  spoilerWedge.position.set(0, 1.94, -0.82);
  spoilerGroup.add(spoilerWedge);
  cabExteriorGroup.add(spoilerGroup);

  // ==========================================================
  // PASSENGER CARS (ALL 4 DISTINCT REALISTIC BODY & BRAND KITS)
  // ==========================================================
  const carAssemblyGroup = new THREE.Group();
  root.add(carAssemblyGroup);

  const carWheels: THREE.Group[] = [];
  const carWheelSpinMeshes: THREE.Mesh[] = [];
  for (const [wx, wz, isFront] of [
    [-0.92, 1.4, true],
    [0.92, 1.4, true],
    [-0.92, -1.36, false],
    [0.92, -1.36, false],
  ] as Array<[number, number, boolean]>) {
    const w = makeWheelAssembly(0.37, 0.24, true);
    w.group.position.set(wx, 0.37, wz);
    carAssemblyGroup.add(w.group);
    carWheelSpinMeshes.push(w.spinMesh);
    if (isFront) carWheels.push(w.group);
  }

  // Sedan / Sport Coupe Silhouette with wheel well cutouts
  const carSedanGroup = new THREE.Group();
  const sedanShape = new THREE.Shape();
  sedanShape.moveTo(-2.22, 0.24);
  sedanShape.lineTo(-1.8, 0.24);
  sedanShape.lineTo(-1.68, 0.62);
  sedanShape.lineTo(-1.04, 0.62);
  sedanShape.lineTo(-0.92, 0.24);
  sedanShape.lineTo(0.96, 0.24);
  sedanShape.lineTo(1.08, 0.62);
  sedanShape.lineTo(1.72, 0.62);
  sedanShape.lineTo(1.84, 0.24);
  sedanShape.lineTo(2.22, 0.24);
  sedanShape.lineTo(2.26, 0.72);
  sedanShape.lineTo(1.22, 0.88);
  sedanShape.lineTo(0.62, 1.42);
  sedanShape.lineTo(-0.88, 1.42);
  sedanShape.lineTo(-1.48, 0.92);
  sedanShape.lineTo(-2.24, 0.82);
  sedanShape.closePath();
  const sedanGeo = new THREE.ExtrudeGeometry(sedanShape, {
    depth: 1.74,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  sedanGeo.translate(0, 0, -0.87);
  sedanGeo.rotateY(-Math.PI / 2);
  const sedanBody = new THREE.Mesh(sedanGeo, paintMat);
  sedanBody.castShadow = true;

  const carFWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.08), glassMat);
  carFWin.position.set(0, 1.15, 0.92);
  carFWin.rotation.x = -0.68;
  const carRWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.4, 0.08), glassMat);
  carRWin.position.set(0, 1.15, -1.16);
  carRWin.rotation.x = 0.68;
  const carSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 1.38), glassMat);
  carSideGlass.position.set(0, 1.14, -0.14);
  const carBumperF = new THREE.Mesh(makeBeveledBoxGeometry(1.88, 0.2, 0.16, 0.03), darkTrimMat);
  carBumperF.position.set(0, 0.32, 2.26);
  const carBumperR = new THREE.Mesh(makeBeveledBoxGeometry(1.88, 0.22, 0.16, 0.03), darkTrimMat);
  carBumperR.position.set(0, 0.32, -2.24);
  const carGrille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.08), getSharedGrilleMaterial());
  carGrille.position.set(0, 0.52, 2.27);
  const carPlateF = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), rigPlateMat);
  carPlateF.position.set(0, 0.33, 2.35);
  const carPlateR = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), rigPlateMat);
  carPlateR.position.set(0, 0.5, -2.26);
  carPlateR.rotation.y = Math.PI;
  const carSpoiler = new THREE.Mesh(makeBeveledBoxGeometry(1.66, 0.07, 0.28, 0.02), darkTrimMat);
  carSpoiler.position.set(0, 0.98, -2.06);
  const spoilerPostL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.14), darkTrimMat);
  spoilerPostL.position.set(-0.56, -0.08, 0);
  const spoilerPostR = spoilerPostL.clone();
  spoilerPostR.position.x = 0.56;
  carSpoiler.add(spoilerPostL, spoilerPostR);
  const carMirrorL = new THREE.Mesh(makeBeveledBoxGeometry(0.18, 0.11, 0.14, 0.02), paintMat);
  carMirrorL.position.set(-0.96, 0.96, 0.54);
  const carMirrorR = carMirrorL.clone();
  carMirrorR.position.x = 0.96;
  const carExhGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10);
  carExhGeo.rotateX(Math.PI / 2);
  const carExhL = new THREE.Mesh(carExhGeo, chromeMat);
  carExhL.position.set(-0.52, 0.25, -2.3);
  const carExhR = carExhL.clone();
  carExhR.position.x = 0.52;

  // Door handles & shark fin for passenger sedans
  const sedanHandleGeo = new THREE.BoxGeometry(0.04, 0.04, 0.15);
  for (const hx of [-0.9, 0.9]) {
    for (const hz of [0.15, -0.7]) {
      const dh = new THREE.Mesh(sedanHandleGeo, chromeMat);
      dh.position.set(hx, 0.78, hz);
      carSedanGroup.add(dh);
    }
  }
  const sharkFin = new THREE.Mesh(makeBeveledBoxGeometry(0.05, 0.09, 0.16, 0.015), paintMat);
  sharkFin.position.set(0, 1.46, -0.72);
  carSedanGroup.add(sharkFin);

  // BMW M5 E39 Signature Kit: Twin-Kidney Chrome Grilles + Quad Angel-Eye Halo Rings + Quad Exhaust
  const bmwM5Kit = new THREE.Group();
  for (const kx of [-0.18, 0.18]) {
    const kidneyRing = new THREE.Mesh(makeBeveledBoxGeometry(0.28, 0.2, 0.06, 0.02), chromeMat);
    kidneyRing.position.set(kx, 0.54, 2.29);
    const kidneyCore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.07), darkTrimMat);
    kidneyCore.position.set(kx, 0.54, 2.3);
    bmwM5Kit.add(kidneyRing, kidneyCore);
  }
  for (const hx of [-0.72, -0.54, 0.54, 0.72]) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 8, 16), drlMat);
    halo.position.set(hx, 0.6, 2.28);
    bmwM5Kit.add(halo);
  }
  for (const ex of [-0.62, -0.44, 0.44, 0.62]) {
    const pipe = new THREE.Mesh(carExhGeo, chromeMat);
    pipe.position.set(ex, 0.24, -2.32);
    bmwM5Kit.add(pipe);
  }

  // Volga 31105 Signature Kit: Wide Vertical Chrome Grille + Chrome Door Trim
  const volgaKit = new THREE.Group();
  const volgaGrille = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.28, 0.09),
    getSharedVerticalGrilleMaterial()
  );
  volgaGrille.position.set(0, 0.54, 2.29);
  const volgaSideStripL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 3.2), chromeMat);
  volgaSideStripL.position.set(-0.92, 0.65, 0);
  const volgaSideStripR = volgaSideStripL.clone();
  volgaSideStripR.position.x = 0.92;
  volgaKit.add(volgaGrille, volgaSideStripL, volgaSideStripR);

  // VAZ-21099 Signature Kit: Angular Classic Black Plastic Bumper & Louver Mask
  const ladaKit = new THREE.Group();
  const ladaMask = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.08), darkTrimMat);
  ladaMask.position.set(0, 0.56, 2.28);
  const ladaBadge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), chromeMat);
  ladaBadge.position.set(0, 0.56, 2.31);
  ladaKit.add(ladaMask, ladaBadge);

  carSedanGroup.add(
    sedanBody,
    carFWin,
    carRWin,
    carSideGlass,
    carBumperF,
    carBumperR,
    carGrille,
    carPlateF,
    carPlateR,
    carSpoiler,
    carMirrorL,
    carMirrorR,
    carExhL,
    carExhR,
    bmwM5Kit,
    volgaKit,
    ladaKit
  );
  carAssemblyGroup.add(carSedanGroup);

  // Sculpted Mercedes G63 AMG: unified beveled ExtrudeGeometry body + wheel arches + Panamericana grille
  const carSuvGroup = new THREE.Group();
  const suvBody = new THREE.Mesh(buildSuvBodyShape(), paintMat);
  suvBody.castShadow = true;
  suvBody.receiveShadow = true;
  const suvWinF = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 0.08), glassMat);
  suvWinF.position.set(0, 1.46, 0.64);
  suvWinF.rotation.x = -0.34;
  const suvSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.5, 2.36), glassMat);
  suvSideGlass.position.set(0, 1.46, -0.78);
  const suvRearWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 0.08), glassMat);
  suvRearWin.position.set(0, 1.46, -2.18);
  const suvGrille = new THREE.Mesh(
    makeBeveledBoxGeometry(1.3, 0.42, 0.1, 0.025),
    getSharedVerticalGrilleMaterial()
  );
  suvGrille.position.set(0, 0.72, 2.26);
  const gStar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 18), chromeMat);
  gStar.position.set(0, 0.72, 2.32);
  const suvSpareTire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.24, 20),
    getSharedTireMaterial()
  );
  suvSpareTire.rotation.x = Math.PI / 2;
  suvSpareTire.position.set(0, 0.96, -2.35);
  const suvSpareCap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20), paintMat);
  suvSpareCap.rotation.x = Math.PI / 2;
  suvSpareCap.position.set(0, 0.96, -2.37);
  const suvBullbar = new THREE.Mesh(makeBeveledBoxGeometry(1.66, 0.34, 0.14, 0.03), chromeMat);
  suvBullbar.position.set(0, 0.54, 2.34);
  const suvBumperF = new THREE.Mesh(makeBeveledBoxGeometry(1.94, 0.24, 0.2, 0.04), darkTrimMat);
  suvBumperF.position.set(0, 0.34, 2.28);
  const suvBumperR = new THREE.Mesh(makeBeveledBoxGeometry(1.94, 0.24, 0.2, 0.04), darkTrimMat);
  suvBumperR.position.set(0, 0.34, -2.24);
  const suvRack = new THREE.Mesh(makeBeveledBoxGeometry(1.62, 0.1, 2.1, 0.025), darkTrimMat);
  suvRack.position.set(0, 1.92, -0.78);
  const suvMirrorL = new THREE.Mesh(makeBeveledBoxGeometry(0.18, 0.14, 0.16, 0.025), paintMat);
  suvMirrorL.position.set(-1.02, 1.15, 0.48);
  const suvMirrorR = suvMirrorL.clone();
  suvMirrorR.position.x = 1.02;

  // Sculpted wide fender flares + fender top turn indicators + AMG twin side exhausts
  const suvArchGeo = buildExtrudedFenderArch();
  for (const fx of [-0.94, 0.94]) {
    const flareF = new THREE.Mesh(suvArchGeo, darkTrimMat);
    flareF.scale.set(0.65, 0.72, 0.65);
    flareF.position.set(fx, 0.42, 1.4);
    const flareR = flareF.clone();
    flareR.position.z = -1.36;
    const fenderBlinker = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.18), amberLedMat);
    fenderBlinker.position.set(fx * 0.92, 1.08, 1.88);
    const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10), chromeMat);
    sidePipe.rotation.z = Math.PI / 2;
    sidePipe.position.set(fx * 1.02, 0.24, -0.78);
    carSuvGroup.add(flareF, flareR, fenderBlinker, sidePipe);
  }
  for (const gx of [-0.74, 0.74]) {
    const gHalo = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 18), drlMat);
    gHalo.position.set(gx, 0.72, 2.28);
    carSuvGroup.add(gHalo);
  }

  const suvPlateF = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.14), rigPlateMat);
  suvPlateF.position.set(0, 0.35, 2.39);
  const suvPlateR = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.14), rigPlateMat);
  suvPlateR.position.set(0, 0.35, -2.35);
  suvPlateR.rotation.y = Math.PI;
  const suvRoofLed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.12), lightbarLensMat);
  suvRoofLed.position.set(0, 1.94, 0.32);

  carSuvGroup.add(
    suvBody,
    suvWinF,
    suvSideGlass,
    suvRearWin,
    suvGrille,
    gStar,
    suvSpareTire,
    suvSpareCap,
    suvBullbar,
    suvBumperF,
    suvBumperR,
    suvRack,
    suvMirrorL,
    suvMirrorR,
    suvPlateF,
    suvPlateR,
    suvRoofLed
  );
  carAssemblyGroup.add(carSuvGroup);

  // Car Visual Tuning Kit (Carbon Splitter, Racing Stripes, Sport Quad Exhaust, Bumper LED)
  const carCarbonSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.07, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.6 })
  );
  carCarbonSplitter.position.set(0, 0.22, 2.32);

  const carRacingStripes = new THREE.Group();
  for (const sx of [-0.14, 0.14]) {
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.25), liveryMat);
    hoodStripe.position.set(sx, 0.85, 1.56);
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 1.4), liveryMat);
    roofStripe.position.set(sx, 1.43, -0.15);
    carRacingStripes.add(hoodStripe, roofStripe);
  }

  const carBumperLed = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.08), lightbarLensMat);
  carBumperLed.position.set(0, 0.4, 2.32);

  const carSportExhaust = new THREE.Group();
  for (const ex of [-0.66, -0.5, 0.5, 0.66]) {
    const tip = new THREE.Mesh(carExhGeo, chromeMat);
    tip.position.set(ex, 0.25, -2.32);
    carSportExhaust.add(tip);
  }

  carAssemblyGroup.add(carCarbonSplitter, carRacingStripes, carBumperLed, carSportExhaust);

  // Car Shared Headlights / Taillights
  const carHlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headlightLensMat);
  carHlL.position.set(-0.66, 0.6, 2.26);
  const carHlR = carHlL.clone();
  carHlR.position.x = 0.66;
  const carTlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), brakeLightMat);
  carTlL.position.set(-0.66, 0.64, -2.26);
  const carTlR = carTlL.clone();
  carTlR.position.x = 0.66;
  const carTurnL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), turnLeftMat);
  carTurnL.position.set(-0.85, 0.64, -2.26);
  const carTurnR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), turnRightMat);
  carTurnR.position.set(0.85, 0.64, -2.26);
  carAssemblyGroup.add(carHlL, carHlR, carTlL, carTlR, carTurnL, carTurnR);

  // Spotlights
  let headlightLeft: THREE.SpotLight | null = null;
  let headlightRight: THREE.SpotLight | null = null;
  const headlightBeams: THREE.Mesh[] = [];

  if (withSpotlights) {
    headlightLeft = new THREE.SpotLight(0xfffbeb, 80, 145, Math.PI / 5, 0.45, 1.3);
    headlightLeft.position.set(-0.85, 0.35, 1.2);
    const tgtL = new THREE.Object3D();
    tgtL.position.set(-1.2, -1.8, 38);
    cabGroup.add(tgtL);
    headlightLeft.target = tgtL;
    cabGroup.add(headlightLeft);

    headlightRight = new THREE.SpotLight(0xfffbeb, 80, 145, Math.PI / 5, 0.45, 1.3);
    headlightRight.position.set(0.85, 0.35, 1.2);
    const tgtR = new THREE.Object3D();
    tgtR.position.set(1.2, -1.8, 38);
    cabGroup.add(tgtR);
    headlightRight.target = tgtR;
    cabGroup.add(headlightRight);
  }

  // Soft headlight cones (for both player & AI/traffic night illumination)
  const beamGeo = new THREE.ConeGeometry(withSpotlights ? 2.5 : 2.1, withSpotlights ? 17 : 13, 14, 1, true);
  beamGeo.translate(0, withSpotlights ? -8.5 : -6.5, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: withSpotlights ? 0.1 : 0.085,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bL = new THREE.Mesh(beamGeo, beamMat);
  bL.position.set(-0.85, 0.25, 1.2);
  bL.visible = false;
  const bR = new THREE.Mesh(beamGeo, beamMat);
  bR.position.set(0.85, 0.25, 1.2);
  bR.visible = false;
  cabGroup.add(bL, bR);
  headlightBeams.push(bL, bR);

  const allWheelSpinMeshes: THREE.Mesh[] = [...truckWheelSpinMeshes, ...carWheelSpinMeshes];
  const frontWheels: THREE.Group[] = [...truckFrontWheels, ...carWheels];

  const applyVisibility = () => {
    truckChassisGroup.visible = !currentIsCar;
    cabExteriorGroup.visible = !currentIsCar && !currentCockpit;
    carAssemblyGroup.visible = currentIsCar && !currentCockpit;
  };

  const setCockpitMode = (isCockpit: boolean) => {
    currentCockpit = isCockpit;
    applyVisibility();
  };

  const setPlateText = (plate: string) => {
    const clean = plate.trim() || 'АА 7742 КВ';
    if (clean === currentPlate) return;
    currentPlate = clean;
    const oldMap = rigPlateMat.map;
    rigPlateMat.map = createLicensePlateTexture(clean);
    rigPlateMat.needsUpdate = true;
    oldMap?.dispose();
  };

  const updateVisuals = (model: TruckModelId, tuning: TruckTuning, compColor: string) => {
    const spec = TRUCK_CATALOG[model];
    const isCar = spec.vehicleClass === 'car';
    currentIsCar = isCar;
    const isLong = spec.cabStyle === 'longnose';
    const isTitan = model === 'kenworth_w900l';
    const isAero = spec.cabVariant === 'aero' || spec.cabVariant === 'chrome';

    paintMat.color.set(tuning.cabColor);
    liveryMat.color.set(compColor);

    applyVisibility();

    if (isCar) {
      const isSuv = spec.cabStyle === 'suv';
      carSuvGroup.visible = isSuv;
      carSedanGroup.visible = !isSuv;
      carSpoiler.visible = !isSuv && (spec.cabStyle === 'coupe' || tuning.spoiler);
      bmwM5Kit.visible = model === 'car_bmw_m5';
      volgaKit.visible = model === 'car_volga_v8';
      ladaKit.visible = model === 'car_lada_sport';
      carGrille.visible = model !== 'car_bmw_m5' && model !== 'car_volga_v8';

      // Car-specific visual tuning parts
      carCarbonSplitter.visible = !isSuv && tuning.bullbar;
      suvBullbar.visible = isSuv && tuning.bullbar;
      carRacingStripes.visible = !isSuv && tuning.liveryEnabled;
      suvRoofLed.visible = isSuv && tuning.lightbar;
      carBumperLed.visible = !isSuv && tuning.lightbar;
      carSportExhaust.visible = !isSuv && tuning.chromeExhaust;
    } else {
      longnoseBodyGroup.visible = isLong;
      caboverBodyGroup.visible = !isLong;
      aeroSleeperGroup.visible = !isLong && isAero;
      titanTrimGroup.visible = isTitan;

      const isScania = model === 'scania_r730' || model === 'scania_s770';
      const isVolvo = model === 'volvo_fh';
      const isMerc = model === 'actros_mp4';
      volvoSlashGroup.visible = isVolvo;
      mercStarGroup.visible = isMerc;
      scaniaV8Group.visible = isScania;
      euroCrestBar.visible = !isVolvo && !isMerc && !isScania;
      highRoofPod.visible =
        model === 'scania_s770' || model === 'actros_mp4' || model === 'volvo_fh' || model === 'man_tgx';

      const isUsChrome = spec.cabVariant === 'chrome';
      const isHeavyKraz = model === 'kraz_255' || model === 'kraz_6443';
      lnGrilleV.visible = isUsChrome;
      lnGrilleH.visible = !isUsChrome;
      lnSplitPost.visible = !isUsChrome;
      usSleeperGroup.visible = isUsChrome;
      krazHeavyGroup.visible = isHeavyKraz;
      cleanerL.visible = isUsChrome;
      cleanerR.visible = isUsChrome;

      const frontAxleWorldZ = isLong ? 3.22 : 2.08;
      for (const fw of truckFrontWheels) {
        fw.position.z = frontAxleWorldZ;
      }

      const frontZ = isLong ? 2.34 : 1.04;
      bumper.position.z = frontZ;
      hlBezelL.position.z = frontZ;
      hlBezelR.position.z = frontZ;
      hlLeft.position.z = frontZ + 0.02;
      hlRight.position.z = frontZ + 0.02;
      drlL.position.z = frontZ + 0.02;
      drlR.position.z = frontZ + 0.02;
      turnL.position.z = frontZ + 0.02;
      turnR.position.z = frontZ + 0.02;
      bullbarGroup.position.z = isLong ? 1.24 : 0;
      visor.position.z = isLong ? 0.34 : 0.86;

      const tankScale = 1 + (tuning.tankLevel - 1) * 0.28;
      tankL.scale.set(1, 1, tankScale);
      tankR.scale.set(1, 1, tankScale);

      stripeL.visible = tuning.liveryEnabled;
      stripeR.visible = tuning.liveryEnabled;
      bullbarGroup.visible = tuning.bullbar || isTitan;
      lightbarGroup.visible = tuning.lightbar || isTitan;
      exhaustGroup.visible = tuning.chromeExhaust || isTitan || isUsChrome;
      spoilerGroup.visible = tuning.spoiler;
    }
  };

  updateVisuals(initialModel, initialTuning, companyColor);

  return {
    root,
    cabGroup,
    cabExteriorGroup,
    carAssemblyGroup,
    frontWheels,
    allWheelSpinMeshes,
    headlightLeft,
    headlightRight,
    headlightBeams,
    brakeLightMat,
    headlightLensMat,
    lightbarLensMat,
    turnLeftMat,
    turnRightMat,
    updateVisuals,
    setCockpitMode,
    setPlateText,
  };
}

export function buildTrailerMesh(
  cargoType: CargoType,
  trailerColor: string,
  companyColor: string,
  initialPlate = 'АА 7742 КВ'
): THREE.Group {
  const root = new THREE.Group();
  if (!sharedContainerBump) sharedContainerBump = createContainerBumpTexture();

  let currentTrailerPlate = initialPlate || 'АА 7742 КВ';
  const trailerPlateMat = new THREE.MeshStandardMaterial({
    map: createLicensePlateTexture(currentTrailerPlate),
    roughness: 0.44,
    metalness: 0.12,
  });
  root.userData.setPlateText = (plate: string) => {
    const clean = plate.trim() || 'АА 7742 КВ';
    if (clean === currentTrailerPlate) return;
    currentTrailerPlate = clean;
    const oldMap = trailerPlateMat.map;
    trailerPlateMat.map = createLicensePlateTexture(clean);
    trailerPlateMat.needsUpdate = true;
    oldMap?.dispose();
  };

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 11.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.04, -1.2);
  root.add(shadowPlane);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.58,
    metalness: 0.62,
  });
  const bed = new THREE.Mesh(makeBeveledBoxGeometry(2.46, 0.28, 10.6, 0.04), frameMat);
  bed.position.set(0, 1.08, -1.2);
  bed.castShadow = true;
  root.add(bed);

  const kingpin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: 0.82, roughness: 0.28 })
  );
  kingpin.position.set(0, 0.85, 3.0);
  root.add(kingpin);

  const landingGear = new THREE.Group();
  const legGeo = new THREE.BoxGeometry(0.14, 0.96, 0.14);
  const footGeo = new THREE.BoxGeometry(0.32, 0.08, 0.28);
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(lx, 0.52, 1.65);
    const foot = new THREE.Mesh(footGeo, frameMat);
    foot.position.set(lx, 0.04, 1.65);
    landingGear.add(leg, foot);
  }
  root.add(landingGear);
  root.userData.landingGear = landingGear;

  const sideBar = new THREE.Mesh(makeBeveledBoxGeometry(2.5, 0.14, 4.6, 0.02), frameMat);
  sideBar.position.set(0, 0.62, -1.2);
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
  });
  for (const mz of [-4.8, -2.4, 0, 2.4]) {
    const mL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.18), markerMat);
    mL.position.set(-1.26, 1.08, mz);
    const mR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.18), markerMat);
    mR.position.set(1.26, 1.08, mz);
    root.add(mL, mR);
  }
  root.add(sideBar);

  for (let i = 0; i < 3; i++) {
    const z = -4.2 - i * 1.15;
    const wL = makeWheelAssembly(0.52, 0.38, false);
    wL.group.position.set(-1.12, 0.52, z);
    const wR = makeWheelAssembly(0.52, 0.38, false);
    wR.group.position.set(1.12, 0.52, z);
    root.add(wL.group, wR.group);
  }

  // Rear Bumper & Mudflaps + Per-Trailer License Plate
  const rearFlapL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.05), frameMat);
  rearFlapL.position.set(-1.1, 0.36, -6.5);
  const rearFlapR = rearFlapL.clone();
  rearFlapR.position.x = 1.1;
  const rearBumper = new THREE.Mesh(makeBeveledBoxGeometry(2.44, 0.22, 0.16, 0.03), frameMat);
  rearBumper.position.set(0, 0.94, -6.52);

  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
  });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), tailMat);
  tailL.position.set(-0.85, 0.95, -6.58);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), tailMat);
  tailR.position.set(0.85, 0.95, -6.58);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.16), trailerPlateMat);
  plate.position.set(0, 0.95, -6.61);
  plate.rotation.y = Math.PI;
  root.add(rearFlapL, rearFlapR, rearBumper, tailL, tailR, plate);

  if (cargoType === 'fuel') {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.16, 10.1, 24),
      new THREE.MeshPhysicalMaterial({
        color: trailerColor,
        roughness: 0.28,
        metalness: 0.72,
        clearcoat: 0.45,
        clearcoatRoughness: 0.22,
      })
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 2.38, -1.2);
    tank.castShadow = true;
    root.add(tank);

    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 1.8, 22),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, 2.38, 1.5);

    const catwalk = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.06, 8.6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.4 })
    );
    catwalk.position.set(0, 3.58, -1.2);
    for (const hz of [1.8, -1.2, -4.2]) {
      const hatch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.3, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
      );
      hatch.position.set(0, 3.64, hz);
      root.add(hatch);
    }
    const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const ladL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.05), ladderMat);
    ladL.position.set(-0.22, 2.35, -6.32);
    const ladR = ladL.clone();
    ladR.position.x = 0.22;
    root.add(stripe, catwalk, ladL, ladR);
  } else if (cargoType === 'timber') {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 9.6, 10), logMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(-0.82 + col * 0.54, 1.48 + row * 0.46, -1.2);
        log.castShadow = true;
        root.add(log);
      }
    }
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5, metalness: 0.4 });
    for (const sz of [2.5, -0.5, -3.5]) {
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), stakeMat);
      sL.position.set(-1.18, 2.1, sz);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 0.12), stakeMat);
      sR.position.set(1.18, 2.1, sz);
      root.add(sL, sR);
    }
  } else if (cargoType === 'machinery' || cargoType === 'ore') {
    const machineMat = new THREE.MeshStandardMaterial({
      color: cargoType === 'ore' ? 0x64748b : 0xeab308,
      roughness: 0.35,
      metalness: 0.42,
    });
    const tracks = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.45, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    tracks.position.set(0, 1.42, -1.2);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 3.8), machineMat);
    hull.position.set(0, 2.05, -1.2);
    hull.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 1.45), machineMat);
    cabin.position.set(-0.25, 2.95, -0.9);
    const cabGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.72, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 })
    );
    cabGlass.position.set(-0.25, 3.02, -0.85);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 3.2), machineMat);
    boom.position.set(0.35, 2.85, 1.25);
    boom.rotation.x = -0.38;
    const bucket = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.65, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })
    );
    bucket.position.set(0.35, 2.1, 2.8);
    root.add(tracks, hull, cabin, cabGlass, boom, bucket);
  } else {
    const box = new THREE.Mesh(
      makeBeveledBoxGeometry(2.48, 2.65, 10.4, 0.06),
      new THREE.MeshPhysicalMaterial({
        color: trailerColor,
        bumpMap: sharedContainerBump,
        bumpScale: 0.03,
        roughness: cargoType === 'food' ? 0.3 : 0.42,
        metalness: 0.28,
        clearcoat: cargoType === 'food' ? 0.5 : 0.32,
        clearcoatRoughness: 0.24,
      })
    );
    box.position.set(0, 2.55, -1.2);
    box.castShadow = true;
    box.receiveShadow = true;
    root.add(box);

    if (cargoType === 'food') {
      const reeferUnit = new THREE.Mesh(
        makeBeveledBoxGeometry(1.65, 1.25, 0.44, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.36 })
      );
      reeferUnit.position.set(0, 3.15, 4.18);
      const reeferGrille = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.75, 0.06),
        getSharedGrilleMaterial()
      );
      reeferGrille.position.set(0, 3.15, 4.41);
      root.add(reeferUnit, reeferGrille);
    }

    const band = new THREE.Mesh(
      makeBeveledBoxGeometry(2.51, 0.45, 9.8, 0.02),
      new THREE.MeshStandardMaterial({ color: companyColor, roughness: 0.4 })
    );
    band.position.set(0, 2.55, -1.2);
    root.add(band);
  }

  return root;
}

export function buildTrafficSedanMesh(paintHex: string): TrafficVehicleRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 4.9),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.1, 0.24);
  s.lineTo(2.1, 0.24);
  s.lineTo(2.16, 0.68);
  s.lineTo(1.18, 0.85);
  s.lineTo(0.6, 1.38);
  s.lineTo(-0.82, 1.38);
  s.lineTo(-1.42, 0.9);
  s.lineTo(-2.14, 0.8);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.83);
  bodyGeo.rotateY(-Math.PI / 2);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.26,
    metalness: 0.45,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  root.add(body);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    clearcoat: 0.6,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.08), glassMat);
  fWin.position.set(0, 1.12, 0.9);
  fWin.rotation.x = -0.68;
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.4, 0.08), glassMat);
  rWin.position.set(0, 1.12, -1.14);
  rWin.rotation.x = 0.68;
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 1.3), glassMat);
  sideGlass.position.set(0, 1.12, -0.14);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.08), getSharedGrilleMaterial());
  grille.position.set(0, 0.48, 2.2);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 0.16), darkMat);
  lip.position.set(0, 0.28, 2.18);
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), bodyMat);
  mirrorL.position.set(-0.92, 0.94, 0.5);
  const mirrorR = mirrorL.clone();
  mirrorR.position.x = 0.92;
  root.add(fWin, rWin, sideGlass, grille, lip, mirrorL, mirrorR);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.6,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
  });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), headlightMat);
  hlL.position.set(-0.62, 0.56, 2.2);
  const hlR = hlL.clone();
  hlR.position.x = 0.62;
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), brakeMat);
  tlL.position.set(-0.62, 0.62, -2.18);
  const tlR = tlL.clone();
  tlR.position.x = 0.62;
  root.add(hlL, hlR, tlL, tlR);

  // Oncoming night headlight cones
  const sedanBeamGeo = new THREE.ConeGeometry(1.6, 12, 12, 1, true);
  sedanBeamGeo.translate(0, -6, 0);
  sedanBeamGeo.rotateX(-Math.PI / 2);
  const sedanBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sbL = new THREE.Mesh(sedanBeamGeo, sedanBeamMat);
  sbL.position.set(-0.62, 0.54, 2.22);
  sbL.visible = false;
  const sbR = new THREE.Mesh(sedanBeamGeo, sedanBeamMat);
  sbR.position.set(0.62, 0.54, 2.22);
  sbR.visible = false;
  root.add(sbL, sbR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.86, 1.32],
    [0.86, 1.32],
    [-0.86, -1.3],
    [0.86, -1.3],
  ]) {
    const w = makeWheelAssembly(0.35, 0.22, false);
    w.group.position.set(wx, 0.35, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, wheels, headlightMat, brakeMat, headlightBeams: [sbL, sbR] };
}

export function buildTrafficBusMesh(paintHex: string): TrafficVehicleRig {
  const root = new THREE.Group();
  if (!sharedBusWindows) sharedBusWindows = createBusWindowsTexture();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 10.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-4.7, 0.35);
  s.lineTo(4.6, 0.35);
  s.lineTo(4.78, 1.35);
  s.lineTo(4.52, 2.92);
  s.lineTo(4.1, 3.15);
  s.lineTo(-4.5, 3.15);
  s.lineTo(-4.72, 2.9);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 2.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -1.17);
  bodyGeo.rotateY(-Math.PI / 2);

  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshPhysicalMaterial({ color: paintHex, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.16 })
  );
  body.castShadow = true;
  root.add(body);

  const winBand = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 1.02, 7.9),
    new THREE.MeshStandardMaterial({ map: sharedBusWindows, roughness: 0.16, metalness: 0.2 })
  );
  winBand.position.set(0, 2.15, -0.1);
  const fWindshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 1.25, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, clearcoat: 0.55 })
  );
  fWindshield.position.set(0, 2.15, 4.74);
  fWindshield.rotation.x = -0.14;
  const ledRoute = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.22, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65 })
  );
  ledRoute.position.set(0, 2.92, 4.66);
  const acMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.48 });
  const ac1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 2.1), acMat);
  ac1.position.set(0, 3.3, 1.2);
  const ac2 = ac1.clone();
  ac2.position.z = -1.8;
  root.add(winBand, fWindshield, ledRoute, ac1, ac2);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.65,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
  });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headlightMat);
  hlL.position.set(-0.84, 0.78, 4.82);
  const hlR = hlL.clone();
  hlR.position.x = 0.84;
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), brakeMat);
  tlL.position.set(-0.86, 0.92, -4.76);
  const tlR = tlL.clone();
  tlR.position.x = 0.86;
  root.add(hlL, hlR, tlL, tlR);

  const busBeamGeo = new THREE.ConeGeometry(2.0, 14, 12, 1, true);
  busBeamGeo.translate(0, -7, 0);
  busBeamGeo.rotateX(-Math.PI / 2);
  const busBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const bbL = new THREE.Mesh(busBeamGeo, busBeamMat);
  bbL.position.set(-0.84, 0.76, 4.84);
  bbL.visible = false;
  const bbR = new THREE.Mesh(busBeamGeo, busBeamMat);
  bbR.position.set(0.84, 0.76, 4.84);
  bbR.visible = false;
  root.add(bbL, bbR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-1.12, 2.85],
    [1.12, 2.85],
    [-1.12, -2.55],
    [1.12, -2.55],
  ]) {
    const w = makeWheelAssembly(0.5, 0.32, false);
    w.group.position.set(wx, 0.5, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, wheels, headlightMat, brakeMat, headlightBeams: [bbL, bbR] };
}

export function buildPoliceCarMesh(): PoliceCarRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.2, 0.26);
  s.lineTo(2.2, 0.26);
  s.lineTo(2.25, 0.72);
  s.lineTo(1.2, 0.88);
  s.lineTo(0.65, 1.44);
  s.lineTo(-0.85, 1.44);
  s.lineTo(-1.45, 0.92);
  s.lineTo(-2.2, 0.84);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.86);
  bodyGeo.rotateY(-Math.PI / 2);

  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xdce4ef,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    })
  );
  body.castShadow = true;
  root.add(body);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.24, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34 })
  );
  stripe.position.set(0, 0.68, 0);
  const yellowAccent = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.08, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xd9a314, roughness: 0.34 })
  );
  yellowAccent.position.set(0, 0.54, 0);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    clearcoat: 0.45,
  });
  const pFWin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.42, 0.08), glassMat);
  pFWin.position.set(0, 1.15, 0.92);
  pFWin.rotation.x = -0.68;
  const pSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 1.35), glassMat);
  pSideGlass.position.set(0, 1.15, -0.14);

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 });
  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.14), darkMetal);
  pushBar.position.set(0, 0.48, 2.34);
  const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.26), darkMetal);
  rearSpoiler.position.set(0, 0.96, -2.02);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), getSharedPlateMaterial());
  plate.position.set(0, 0.42, -2.26);
  plate.rotation.y = Math.PI;
  root.add(stripe, yellowAccent, pFWin, pSideGlass, pushBar, rearSpoiler, plate);

  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.2,
  });
  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.2,
  });
  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.24), redBeaconMat);
  redLamp.position.set(-0.28, 1.56, -0.1);
  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.24), blueBeaconMat);
  blueLamp.position.set(0.28, 1.56, -0.1);
  root.add(redLamp, blueLamp);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.9, 1.35],
    [0.9, 1.35],
    [-0.9, -1.35],
    [0.9, -1.35],
  ]) {
    const w = makeWheelAssembly(0.36, 0.24, false);
    w.group.position.set(wx, 0.36, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, redBeaconMat, blueBeaconMat, wheels };
}

export function buildEscortCarMesh(): EscortCarRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const body = new THREE.Mesh(
    buildSuvBodyShape(),
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.32,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
    })
  );
  body.castShadow = true;
  root.add(body);

  const stripe = new THREE.Mesh(
    makeBeveledBoxGeometry(1.88, 0.26, 3.8, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  stripe.position.set(0, 0.88, -0.1);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, clearcoat: 0.4 });
  const winF = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.54, 0.08), glassMat);
  winF.position.set(0, 1.46, 0.64);
  winF.rotation.x = -0.34;
  const winS = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.48, 2.3), glassMat);
  winS.position.set(0, 1.46, -0.78);
  const signBoard = new THREE.Mesh(
    makeBeveledBoxGeometry(1.36, 0.22, 0.28, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
  );
  signBoard.position.set(0, 1.98, -0.35);

  const amberLeftMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
  });
  const amberRightMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
  });
  const beaconL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.24), amberLeftMat);
  beaconL.position.set(-0.36, 2.02, -0.02);
  const beaconR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.24), amberRightMat);
  beaconR.position.set(0.36, 2.02, -0.02);
  root.add(stripe, winF, winS, signBoard, beaconL, beaconR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.92, 1.4],
    [0.92, 1.4],
    [-0.92, -1.36],
    [0.92, -1.36],
  ]) {
    const w = makeWheelAssembly(0.37, 0.24, false);
    w.group.position.set(wx, 0.37, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, amberLeftMat, amberRightMat, wheels };
}

export function buildBanditCarMesh(): BanditCarRig {
  const root = new THREE.Group();

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 5.2),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const s = new THREE.Shape();
  s.moveTo(-2.22, 0.22);
  s.lineTo(2.26, 0.22);
  s.lineTo(2.3, 0.62);
  s.lineTo(1.22, 0.78);
  s.lineTo(0.55, 1.24);
  s.lineTo(-0.92, 1.24);
  s.lineTo(-1.58, 0.84);
  s.lineTo(-2.24, 0.76);
  s.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(s, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  bodyGeo.translate(0, 0, -0.89);
  bodyGeo.rotateY(-Math.PI / 2);

  const matteBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1115,
    roughness: 0.36,
    metalness: 0.6,
    clearcoat: 0.45,
  });
  const body = new THREE.Mesh(bodyGeo, matteBlackMat);
  body.castShadow = true;
  root.add(body);

  const tintGlass = new THREE.MeshPhysicalMaterial({
    color: 0x020617,
    roughness: 0.05,
    metalness: 0.3,
    clearcoat: 1.0,
  });
  const fWin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.38, 0.08), tintGlass);
  fWin.position.set(0, 0.98, 0.88);
  fWin.rotation.x = -0.78;
  const rWin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.36, 0.08), tintGlass);
  rWin.position.set(0, 1.0, -1.24);
  rWin.rotation.x = 0.78;
  const sWin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 1.3), tintGlass);
  sWin.position.set(0, 1.0, -0.18);

  const crimsonTrim = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
  });
  const strobeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xef4444,
    emissiveIntensity: 1.2,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef2f2,
    emissive: 0xfca5a5,
    emissiveIntensity: 1.1,
  });

  const hoodScoop = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.16, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.75 })
  );
  hoodScoop.position.set(0, 0.86, 1.44);

  const splitter = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.1, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
  );
  splitter.position.set(0, 0.22, 2.24);

  const redGrilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.08), crimsonTrim);
  redGrilleBar.position.set(0, 0.42, 2.31);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.07), headlightMat);
  hlL.position.set(-0.68, 0.5, 2.3);
  const hlR = hlL.clone();
  hlR.position.x = 0.68;

  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.08, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.7 })
  );
  wing.position.set(0, 1.04, -2.06);

  const roofStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.18), strobeMat);
  roofStrobe.position.set(0, 1.32, 0.05);

  const chromeExh = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
  const exhGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.22, 10);
  exhGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhGeo, chromeExh);
  exL.position.set(-0.56, 0.26, -2.26);
  const exR = exL.clone();
  exR.position.x = 0.56;

  root.add(fWin, rWin, sWin, hoodScoop, splitter, redGrilleBar, hlL, hlR, wing, roofStrobe, exL, exR);

  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.92, 1.38],
    [0.92, 1.38],
    [-0.92, -1.36],
    [0.92, -1.36],
  ]) {
    const w = makeWheelAssembly(0.35, 0.24, false);
    w.group.position.set(wx, 0.35, wz);
    root.add(w.group);
    wheels.push(w.spinMesh);
  }

  return { root, strobeMat, headlightMat, wheels };
}

export function buildCockpitRig(maxAniso: number): CockpitRig {
  const root = new THREE.Group();

  const dashPlastic = new THREE.MeshStandardMaterial({
    color: 0x121822,
    roughness: 0.68,
    metalness: 0.22,
  });
  const bezelTrim = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.65,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.85,
  });

  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.56, 0.72), dashPlastic);
  dashBase.position.set(0, -0.45, 0.56);
  const dashHood = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.32), bezelTrim);
  dashHood.position.set(-0.52, -0.02, 0.34);
  root.add(dashBase, dashHood);

  // Center Gear Shifter & Console Trim
  const shifterStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.34, 8), bezelTrim);
  shifterStick.position.set(-0.08, -0.52, 0.12);
  shifterStick.rotation.x = -0.15;
  const shifterKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.4 })
  );
  shifterKnob.position.set(-0.08, -0.35, 0.07);
  root.add(shifterStick, shifterKnob);

  // Live 3D GPS Navigation Tablet on Center Dash
  const gpsDisplay = createCockpitGpsDisplay();
  const gpsFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.035), bezelTrim);
  gpsFrame.position.set(0.04, -0.13, 0.31);
  gpsFrame.rotation.y = Math.PI - 0.18;
  const gpsScreenMat = new THREE.MeshBasicMaterial({ map: gpsDisplay.tex });
  const gpsScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), gpsScreenMat);
  gpsScreen.position.set(0, 0, 0.019);
  gpsFrame.add(gpsScreen);
  root.add(gpsFrame);

  const gaugeTex = createDashboardTexture(maxAniso);
  const gaugeMat = new THREE.MeshStandardMaterial({
    map: gaugeTex,
    emissiveMap: gaugeTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.32,
  });
  const gaugePanel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.32), gaugeMat);
  gaugePanel.position.set(-0.52, -0.14, 0.22);
  gaugePanel.rotation.y = Math.PI;
  root.add(gaugePanel);

  const needleGeo = new THREE.BoxGeometry(0.012, 0.095, 0.01);
  needleGeo.translate(0, 0.04, 0);
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  const speedNeedle = new THREE.Mesh(needleGeo, needleMat);
  speedNeedle.position.set(-0.65, -0.15, 0.21);
  root.add(speedNeedle);

  const rpmNeedle = new THREE.Mesh(needleGeo, needleMat);
  rpmNeedle.position.set(-0.39, -0.15, 0.21);
  root.add(rpmNeedle);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.52, -0.22, 0.02);
  steeringWheel.rotation.x = 0.42;

  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.022, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.52, metalness: 0.24 })
  );
  const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.032, 0.02), bezelTrim);
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.2, 0.02), bezelTrim);
  spokeV.position.y = -0.1;
  const centerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
  );
  centerPad.rotation.x = Math.PI / 2;
  steeringWheel.add(wheelRim, spokeH, spokeV, centerPad);
  root.add(steeringWheel);

  const truckFrameGroup = new THREE.Group();
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), pillarMat);
  pillarL.position.set(-1.14, 0.18, 0.65);
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), pillarMat);
  pillarR.position.set(1.14, 0.18, 0.65);
  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.24, 0.36), pillarMat);
  topHeader.position.set(0, 0.64, 0.58);

  // Overhead CB Radio Console with Green Channel Indicator & Mic Handset
  const cbBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.09, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
  );
  cbBox.position.set(0.05, 0.5, 0.48);
  const cbLedScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.035, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 })
  );
  cbLedScreen.position.set(0.01, 0.5, 0.388);
  const cbMic = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.1, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  cbMic.position.set(0.26, 0.44, 0.44);
  truckFrameGroup.add(pillarL, pillarR, topHeader, cbBox, cbLedScreen, cbMic);
  root.add(truckFrameGroup);

  // Passenger Car Dedicated Sleek Cockpit Frame (Low Angled Pillars, Interior Mirror)
  const carFrameGroup = new THREE.Group();
  const carPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.08), pillarMat);
  carPillarL.position.set(-0.88, 0.16, 0.52);
  carPillarL.rotation.x = 0.55;
  const carPillarR = carPillarL.clone();
  carPillarR.position.x = 0.88;
  const carTopHeader = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 0.24), pillarMat);
  carTopHeader.position.set(0, 0.46, 0.32);
  const carCenterMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.04), pillarMat);
  carCenterMirror.position.set(0, 0.35, 0.38);
  carFrameGroup.add(carPillarL, carPillarR, carTopHeader, carCenterMirror);
  carFrameGroup.visible = false;
  root.add(carFrameGroup);

  // Physical In-Cab FM Radio Head Unit on Center Dash
  const fmBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.085, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.45 })
  );
  fmBox.position.set(0.04, -0.31, 0.24);
  fmBox.rotation.y = Math.PI - 0.12;
  const fmLedMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
  });
  const fmScreen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.015), fmLedMat);
  fmScreen.position.set(0, 0, 0.018);
  fmBox.add(fmScreen);
  root.add(fmBox);

  // Rear-View Mirror Surfaces with Realistic Angled Housings
  const mirrorHousingL = new THREE.Group();
  mirrorHousingL.position.set(-1.26, 0.08, 0.56);
  mirrorHousingL.rotation.y = -0.18;
  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.44, 0.07), pillarMat);
  const mirrorSurfaceL = new THREE.Mesh(
    new THREE.PlaneGeometry(0.145, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  mirrorSurfaceL.position.z = -0.04;
  mirrorSurfaceL.rotation.y = Math.PI;
  mirrorSurfaceL.scale.x = -1;
  mirrorHousingL.add(mirrorL, mirrorSurfaceL);

  const mirrorHousingR = new THREE.Group();
  mirrorHousingR.position.set(1.26, 0.08, 0.56);
  mirrorHousingR.rotation.y = 0.22;
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.44, 0.07), pillarMat);
  const mirrorSurfaceR = new THREE.Mesh(
    new THREE.PlaneGeometry(0.145, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
  );
  mirrorSurfaceR.position.z = -0.04;
  mirrorSurfaceR.rotation.y = Math.PI;
  mirrorSurfaceR.scale.x = -1;
  mirrorHousingR.add(mirrorR, mirrorSurfaceR);
  root.add(mirrorHousingL, mirrorHousingR);

  const makeWiper = (x: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, -0.22, 0.72);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.55, 0.015), pillarMat);
    arm.position.y = 0.27;
    wg.add(arm);
    return wg;
  };
  const wiperLeft = makeWiper(-0.62);
  const wiperRight = makeWiper(0.32);
  root.add(wiperLeft, wiperRight);

  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 256;
  rainCanvas.height = 128;
  const rctx = rainCanvas.getContext('2d')!;
  rctx.fillStyle = 'rgba(148, 197, 255, 0.14)';
  rctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 160; i++) {
    rctx.fillStyle = 'rgba(226, 240, 255, 0.42)';
    rctx.beginPath();
    rctx.ellipse(Math.random() * 256, Math.random() * 128, 1.5, 4.5, 0.1, 0, Math.PI * 2);
    rctx.fill();
  }
  const rainTex = new THREE.CanvasTexture(rainCanvas);
  const rainOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.88),
    new THREE.MeshBasicMaterial({
      map: rainTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  rainOverlay.position.set(0, 0.14, 0.74);
  rainOverlay.visible = false;
  root.add(rainOverlay);

  const hoodMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.26,
    metalness: 0.46,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  });
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.34, 1.62), hoodMat);
  hoodMesh.position.set(0, -0.44, 1.52);
  root.add(hoodMesh);

  const setVehicleClass = (isCar: boolean, isLongnose: boolean) => {
    truckFrameGroup.visible = !isCar;
    carFrameGroup.visible = isCar;
    mirrorHousingL.position.set(isCar ? -0.98 : -1.26, isCar ? -0.06 : 0.08, 0.54);
    mirrorHousingR.position.set(isCar ? 0.98 : 1.26, isCar ? -0.06 : 0.08, 0.54);
    mirrorHousingL.scale.setScalar(isCar ? 0.62 : 1.0);
    mirrorHousingR.scale.setScalar(isCar ? 0.62 : 1.0);
    hoodMesh.visible = isCar || isLongnose;
    if (isCar) {
      hoodMesh.scale.set(0.95, 0.55, 0.78);
      hoodMesh.position.set(0, -0.34, 1.25);
    } else {
      hoodMesh.scale.set(1, 1, 1);
      hoodMesh.position.set(0, -0.44, 1.52);
    }
  };

  const setFmStationVisual = (station: FmStationId) => {
    if (station === 'off') {
      fmLedMat.emissiveIntensity = 0;
    } else if (station === 'dalnoboy') {
      fmLedMat.emissive.setHex(0xf59e0b);
      fmLedMat.emissiveIntensity = 0.75;
    } else if (station === 'rock_fm') {
      fmLedMat.emissive.setHex(0xef4444);
      fmLedMat.emissiveIntensity = 0.75;
    } else if (station === 'retro90') {
      fmLedMat.emissive.setHex(0x38bdf8);
      fmLedMat.emissiveIntensity = 0.75;
    } else if (station === 'jazz_lounge') {
      fmLedMat.emissive.setHex(0x10b981);
      fmLedMat.emissiveIntensity = 0.75;
    } else {
      fmLedMat.emissive.setHex(0xc084fc);
      fmLedMat.emissiveIntensity = 0.75;
    }
  };

  return {
    root,
    steeringWheel,
    speedNeedle,
    rpmNeedle,
    gaugeMat,
    needleMat,
    mirrorSurfaceL,
    mirrorSurfaceR,
    wiperLeft,
    wiperRight,
    hoodMesh,
    hoodMat,
    rainOverlay,
    gpsDisplay,
    setVehicleClass,
    setFmStationVisual,
  };
}
