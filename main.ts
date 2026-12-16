import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// ============================================================
// ROYSAMBU FLYOVER — DIGITAL TWIN
// PROTOTYPE 04: OPEN-WORLD FIRST-PERSON DRIVING
//
// X = longitudinal
// Y = elevation
// Z = transverse
//
// One Three.js unit = one metre.
// ============================================================


// ============================================================
// 01. ENGINEERING PARAMETERS
// ============================================================

const LENGTH = 380;
const HEIGHT = 6;

const A = 50;
const B = 180;
const C = 60;
const D = 90;

const G1 = 0.0223404255;
const G2 = 0.01;

const ROAD_WIDTH = 12;
const DECK_THICKNESS = 1.2;

const GIRDER_WIDTH = 0.9;
const GIRDER_DEPTH = 1.4;

const SAMPLES = 760;

const GROUND_Y = -0.5;

// Open-world boundaries
const WORLD_LIMIT = 500;


// ============================================================
// 02. VERTICAL ALIGNMENT
// ============================================================

function smoothIntegral(t: number): number {
  return t ** 6 - 3 * t ** 5 + 2.5 * t ** 4;
}

function transitionRise(
  length: number,
  startGrade: number,
  endGrade: number,
  t: number
): number {
  return length * (
    startGrade * t +
    (endGrade - startGrade) * smoothIntegral(t)
  );
}

function elevationAt(x: number): number {

  x = THREE.MathUtils.clamp(x, 0, LENGTH);

  if (x <= A) {
    return transitionRise(A, 0, G1, x / A);
  }

  const hA = transitionRise(A, 0, G1, 1);

  if (x <= A + B) {
    return hA + G1 * (x - A);
  }

  const hB = hA + G1 * B;

  if (x <= A + B + C) {
    const t = (x - A - B) / C;
    return hB + transitionRise(C, G1, G2, t);
  }

  const hC = hB + transitionRise(C, G1, G2, 1);
  const t = (x - A - B - C) / D;

  return hC + transitionRise(D, G2, 0, t);
}

function gradientAt(x: number): number {

  const step = 0.05;

  return (
    elevationAt(x + step) -
    elevationAt(x - step)
  ) / (2 * step);
}


// ============================================================
// 03. SCENE INITIALIZATION
// ============================================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x9eb8ce);
scene.fog = new THREE.Fog(0x9eb8ce, 450, 1100);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.05,
  2500
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.setPixelRatio(
  Math.min(window.devicePixelRatio, 2)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);


// ============================================================
// 04. ENGINEERING CAMERA
// ============================================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.06;

controls.target.set(190, 2.5, 0);

controls.minDistance = 5;
controls.maxDistance = 1200;

controls.maxPolarAngle = Math.PI / 2 - 0.02;


// ============================================================
// 05. LIGHTING
// ============================================================

scene.add(
  new THREE.HemisphereLight(
    0xffffff,
    0x53604a,
    2
  )
);

const sunlight = new THREE.DirectionalLight(
  0xffffff,
  3
);

sunlight.position.set(-100, 200, 120);
sunlight.castShadow = true;

sunlight.shadow.mapSize.set(2048, 2048);

sunlight.shadow.camera.left = -300;
sunlight.shadow.camera.right = 300;
sunlight.shadow.camera.top = 200;
sunlight.shadow.camera.bottom = -200;

scene.add(sunlight);


// ============================================================
// 06. GROUND / OPEN-WORLD TERRAIN
// ============================================================

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(
    WORLD_LIMIT * 2,
    WORLD_LIMIT * 2
  ),

  new THREE.MeshStandardMaterial({
    color: 0x65745c,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = GROUND_Y;

ground.receiveShadow = true;

scene.add(ground);

// Engineering grid
const grid = new THREE.GridHelper(
  500,
  50,
  0x52615a,
  0x89928b
);

grid.position.y = GROUND_Y + 0.02;

scene.add(grid);


// ============================================================
// 07. GEOMETRY HELPER
// ============================================================

function addQuad(
  indices: number[],
  a: number,
  b: number,
  c: number,
  d: number
) {
  indices.push(
    a, b, c,
    a, c, d
  );
}


// ============================================================
// 08. ASPHALT ROAD
// ============================================================

const roadVertices: number[] = [];
const roadIndices: number[] = [];

for (let i = 0; i <= SAMPLES; i++) {

  const x = LENGTH * i / SAMPLES;
  const y = elevationAt(x);

  roadVertices.push(
    x, y, -ROAD_WIDTH / 2,
    x, y, ROAD_WIDTH / 2
  );

  if (i < SAMPLES) {

    const n = i * 2;

    roadIndices.push(
      n, n + 1, n + 2,
      n + 1, n + 3, n + 2
    );
  }
}

const roadGeometry = new THREE.BufferGeometry();

roadGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(roadVertices, 3)
);

roadGeometry.setIndex(roadIndices);
roadGeometry.computeVertexNormals();

const road = new THREE.Mesh(
  roadGeometry,

  new THREE.MeshStandardMaterial({
    color: 0x303338,
    roughness: 0.9,
    side: THREE.DoubleSide
  })
);

road.castShadow = true;
road.receiveShadow = true;

scene.add(road);


// ============================================================
// 09. CONCRETE DECK SLAB
// ============================================================

const deckVertices: number[] = [];
const deckIndices: number[] = [];

for (let i = 0; i <= SAMPLES; i++) {

  const x = LENGTH * i / SAMPLES;
  const top = elevationAt(x) - 0.08;
  const bottom = top - DECK_THICKNESS;

  const left = -ROAD_WIDTH / 2;
  const right = ROAD_WIDTH / 2;

  deckVertices.push(
    x, top, left,
    x, top, right,
    x, bottom, left,
    x, bottom, right
  );

  if (i < SAMPLES) {

    const n = i * 4;
    const next = n + 4;

    addQuad(
      deckIndices,
      n + 2,
      next + 2,
      next + 3,
      n + 3
    );

    addQuad(
      deckIndices,
      n,
      n + 2,
      next + 2,
      next
    );

    addQuad(
      deckIndices,
      n + 1,
      next + 1,
      next + 3,
      n + 3
    );
  }
}

addQuad(deckIndices, 0, 2, 3, 1);

const deckEnd = SAMPLES * 4;

addQuad(
  deckIndices,
  deckEnd,
  deckEnd + 1,
  deckEnd + 3,
  deckEnd + 2
);

const deckGeometry = new THREE.BufferGeometry();

deckGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(deckVertices, 3)
);

deckGeometry.setIndex(deckIndices);
deckGeometry.computeVertexNormals();

const deckSlab = new THREE.Mesh(
  deckGeometry,

  new THREE.MeshStandardMaterial({
    color: 0x92999b,
    roughness: 0.95,
    side: THREE.DoubleSide
  })
);

deckSlab.castShadow = true;
deckSlab.receiveShadow = true;

scene.add(deckSlab);


// ============================================================
// 10. LONGITUDINAL GIRDERS
// ============================================================

function createGirder(centerZ: number) {

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= SAMPLES; i++) {

    const x = LENGTH * i / SAMPLES;

    const top =
      elevationAt(x) -
      DECK_THICKNESS - 0.08;

    const bottom = top - GIRDER_DEPTH;

    const left = centerZ - GIRDER_WIDTH / 2;
    const right = centerZ + GIRDER_WIDTH / 2;

    positions.push(
      x, top, left,
      x, top, right,
      x, bottom, left,
      x, bottom, right
    );

    if (i < SAMPLES) {

      const n = i * 4;
      const next = n + 4;

      addQuad(indices, n, next, next + 1, n + 1);
      addQuad(indices, n + 2, n + 3, next + 3, next + 2);
      addQuad(indices, n, n + 2, next + 2, next);
      addQuad(indices, n + 1, next + 1, next + 3, n + 3);
    }
  }

  addQuad(indices, 0, 1, 3, 2);

  const end = SAMPLES * 4;

  addQuad(
    indices,
    end,
    end + 2,
    end + 3,
    end + 1
  );

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const girder = new THREE.Mesh(
    geometry,

    new THREE.MeshStandardMaterial({
      color: 0x858d90,
      roughness: 0.9,
      side: THREE.DoubleSide
    })
  );

  girder.castShadow = true;
  girder.receiveShadow = true;

  scene.add(girder);
}

[-3.5, 0, 3.5].forEach(createGirder);


// ============================================================
// 11. EDGE BARRIERS
// ============================================================

function makeLongitudinalRail(
  z: number,
  color: number
) {

  const points: THREE.Vector3[] = [];

  for (let i = 0; i <= SAMPLES; i++) {

    const x = LENGTH * i / SAMPLES;

    points.push(
      new THREE.Vector3(
        x,
        elevationAt(x) + 0.9,
        z
      )
    );
  }

  const curve = new THREE.CatmullRomCurve3(points);

  const rail = new THREE.Mesh(
    new THREE.TubeGeometry(
      curve,
      SAMPLES,
      0.16,
      8,
      false
    ),

    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7
    })
  );

  rail.castShadow = true;

  scene.add(rail);
}

makeLongitudinalRail(-ROAD_WIDTH / 2, 0xb9b9b9);
makeLongitudinalRail(ROAD_WIDTH / 2, 0xb9b9b9);


// ============================================================
// 12. EXPANSION JOINTS
// ============================================================

const jointPositions = [
  290,
  312.5,
  335,
  357.5,
  380
];

jointPositions.forEach(x => {

  const joint = new THREE.Mesh(
    new THREE.BoxGeometry(
      0.12,
      0.025,
      ROAD_WIDTH
    ),

    new THREE.MeshStandardMaterial({
      color: 0x101010
    })
  );

  joint.position.set(
    x,
    elevationAt(x) + 0.02,
    0
  );

  scene.add(joint);
});


// ============================================================
// 13. PROVISIONAL SUPPORT PIERS
// ============================================================

const proposedSupportStations = [
  60,
  140,
  220,
  300,
  360
];

const CAP_HEIGHT = 0.8;

const supportStations = proposedSupportStations.filter(x => {

  const girderBottom =
    elevationAt(x) -
    DECK_THICKNESS -
    0.08 -
    GIRDER_DEPTH;

  return (
    girderBottom - CAP_HEIGHT - GROUND_Y > 0.5
  );
});

supportStations.forEach(x => {

  const girderBottom =
    elevationAt(x) -
    DECK_THICKNESS -
    0.08 -
    GIRDER_DEPTH;

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(
      3,
      CAP_HEIGHT,
      ROAD_WIDTH + 3
    ),

    new THREE.MeshStandardMaterial({
      color: 0x92999b
    })
  );

  cap.position.set(
    x,
    girderBottom - CAP_HEIGHT / 2,
    0
  );

  cap.castShadow = true;
  cap.receiveShadow = true;

  scene.add(cap);

  const columnHeight =
    girderBottom - CAP_HEIGHT - GROUND_Y;

  const column = new THREE.Mesh(
    new THREE.BoxGeometry(
      2,
      columnHeight,
      2
    ),

    new THREE.MeshStandardMaterial({
      color: 0x9ba1a2
    })
  );

  column.position.set(
    x,
    GROUND_Y + columnHeight / 2,
    0
  );

  column.castShadow = true;
  column.receiveShadow = true;

  scene.add(column);
});


// ============================================================
// 14. FIRST-PERSON DRIVING SYSTEM
// ============================================================

const clock = new THREE.Clock();

const keys: Record<string, boolean> = {};

let drivingMode = true;

let driveX = 2;
let driveZ = 0;

let yaw = -Math.PI / 2;
let pitch = 0;

let speed = 0;

const EYE_HEIGHT = 1.65;

const MAX_SPEED = 22;
const BOOST_SPEED = 30;
const REVERSE_SPEED = 8;

const ACCELERATION = 7;
const BRAKING = 12;

const STEERING_RATE = 1.1;

const MOUSE_SENSITIVITY = 0.002;


// ============================================================
// 15. SURFACE DETECTION
// ============================================================

function isOnFlyover(x: number, z: number): boolean {

  return (
    x >= 0 &&
    x <= LENGTH &&
    Math.abs(z) <= ROAD_WIDTH / 2
  );
}

function surfaceElevation(x: number, z: number): number {

  if (isOnFlyover(x, z)) {
    return elevationAt(x);
  }

  return GROUND_Y;
}

function surfaceGradient(x: number, z: number): number {

  if (isOnFlyover(x, z)) {
    return gradientAt(x);
  }

  return 0;
}


// ============================================================
// 16. CAMERA MODES
// ============================================================

function drivingView() {

  drivingMode = true;
  controls.enabled = false;

  speed = 0;

  driveX = 2;
  driveZ = 0;

  yaw = -Math.PI / 2;
  pitch = 0;

  camera.fov = 75;
  camera.updateProjectionMatrix();

  camera.rotation.order = "YXZ";

  camera.position.set(
    driveX,
    surfaceElevation(driveX, driveZ) + EYE_HEIGHT,
    driveZ
  );
}

function engineeringView() {

  drivingMode = false;
  speed = 0;

  if (document.pointerLockElement) {
    document.exitPointerLock();
  }

  controls.enabled = true;

  camera.fov = 45;
  camera.updateProjectionMatrix();

  camera.position.set(
    -100,
    105,
    230
  );

  camera.rotation.set(0, 0, 0);

  controls.target.set(190, 2.5, 0);

  controls.update();
}


// ============================================================
// 17. KEYBOARD INPUT
// ============================================================

window.addEventListener("keydown", event => {

  keys[event.code] = true;

  if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space"
    ].includes(event.code)
  ) {
    event.preventDefault();
  }

  if (event.repeat) return;

  if (event.code === "Digit1") {
    drivingView();
  }

  if (event.code === "Digit2") {
    engineeringView();
  }
});

window.addEventListener("keyup", event => {
  keys[event.code] = false;
});

window.addEventListener("blur", () => {

  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });
});


// ============================================================
// 18. MOUSE LOOK
// ============================================================

document.addEventListener("mousemove", event => {

  if (
    !drivingMode ||
    document.pointerLockElement !== renderer.domElement
  ) {
    return;
  }

  yaw -= event.movementX * MOUSE_SENSITIVITY;

  pitch -= event.movementY * MOUSE_SENSITIVITY;

  pitch = THREE.MathUtils.clamp(
    pitch,
    -Math.PI / 3,
    Math.PI / 3
  );
});

renderer.domElement.addEventListener("click", () => {

  if (
    drivingMode &&
    document.pointerLockElement !== renderer.domElement
  ) {
    renderer.domElement.requestPointerLock();
  }
});


// ============================================================
// 19. OPEN-WORLD DRIVING PHYSICS
// ============================================================

function updateDriving(delta: number) {

  if (!drivingMode) return;

  // Acceleration and braking
  if (keys["KeyW"] || keys["ArrowUp"]) {

    speed += ACCELERATION * delta;

  } else if (keys["KeyS"] || keys["ArrowDown"]) {

    speed -= BRAKING * delta;

  } else {

    speed = THREE.MathUtils.damp(
      speed,
      0,
      0.8,
      delta
    );
  }

  const maxForward =
    keys["ShiftLeft"] || keys["ShiftRight"]
      ? BOOST_SPEED
      : MAX_SPEED;

  speed = THREE.MathUtils.clamp(
    speed,
    -REVERSE_SPEED,
    maxForward
  );

  // Steering
  let steering = 0;

  if (keys["KeyA"] || keys["ArrowLeft"]) {
    steering -= 1;
  }

  if (keys["KeyD"] || keys["ArrowRight"]) {
    steering += 1;
  }

  const steeringEffect =
    Math.min(Math.abs(speed) / 8, 1);

  yaw -=
    steering *
    STEERING_RATE *
    steeringEffect *
    delta;

  // Direction of travel
  const directionX = -Math.sin(yaw);
  const directionZ = -Math.cos(yaw);

  driveX += directionX * speed * delta;
  driveZ += directionZ * speed * delta;

  // Open-world boundaries instead of deck boundaries
  driveX = THREE.MathUtils.clamp(
    driveX,
    -WORLD_LIMIT,
    WORLD_LIMIT
  );

  driveZ = THREE.MathUtils.clamp(
    driveZ,
    -WORLD_LIMIT,
    WORLD_LIMIT
  );

  // Detect the surface beneath the player
  const roadHeight = surfaceElevation(
    driveX,
    driveZ
  );

  const roadGradient = surfaceGradient(
    driveX,
    driveZ
  );

  // Camera follows the detected surface
  const motionBob =
    Math.abs(speed) > 1
      ? Math.sin(performance.now() * 0.012) * 0.015
      : 0;

  camera.position.set(
    driveX,
    roadHeight + EYE_HEIGHT + motionBob,
    driveZ
  );

  // Orientation follows flyover gradient when on deck
  camera.rotation.order = "YXZ";

  camera.rotation.set(
    Math.atan(roadGradient) + pitch,
    yaw,
    0
  );
}


// ============================================================
// 20. INFORMATION PANEL
// ============================================================

const info = document.createElement("div");

info.style.cssText = `
  position: fixed;
  top: 16px;
  left: 16px;
  padding: 14px 18px;
  background: rgba(15,22,30,0.90);
  color: white;
  font: 14px Arial, sans-serif;
  border-radius: 8px;
  line-height: 1.7;
  z-index: 10;
  pointer-events: none;
`;

info.innerHTML = `
  <strong>ROYSAMBU FLYOVER</strong><br>
  Digital Twin — Prototype 04<br>

  <hr style="border-color:#59616a">

  Flyover length: ${LENGTH} m<br>
  Vertical rise: ${HEIGHT} m<br>
  Profile: ${A} + ${B} + ${C} + ${D} m<br>

  Road width: ${ROAD_WIDTH} m (provisional)<br>
  Deck thickness: ${DECK_THICKNESS} m (provisional)<br>

  Girders: 3 (provisional)<br>
  Support stations: ${supportStations.length}<br>
  Expansion joints: ${jointPositions.length}<br>

  <hr style="border-color:#59616a">

  <strong>OPEN-WORLD DRIVING</strong><br>
  World boundaries: ±${WORLD_LIMIT} m<br>

  <hr style="border-color:#59616a">

  <strong>CONTROLS</strong><br>
  W / ↑ : Accelerate<br>
  S / ↓ : Brake / Reverse<br>
  A / ← : Steer left<br>
  D / → : Steer right<br>
  Mouse : Look around<br>
  Shift : Boost<br>
  1 : Driving mode<br>
  2 : Engineering mode<br>

  <hr style="border-color:#59616a">

  <span style="color:#ffd27a">
    Terrain and structural details provisional
  </span>
`;

document.body.appendChild(info);


// ============================================================
// 21. INITIALIZATION
// ============================================================

drivingView();


// ============================================================
// 22. RESPONSIVE RENDERING
// ============================================================

window.addEventListener("resize", () => {

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );
});


// ============================================================
// 23. MAIN ANIMATION LOOP
// ============================================================

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(
    clock.getDelta(),
    0.05
  );

  if (drivingMode) {
    updateDriving(delta);
  } else {
    controls.update();
  }

  renderer.render(scene, camera);
}

animate();
