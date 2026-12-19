import * as THREE from 'three';

//Add new scenee
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);

// Add camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

// Human-height view from the right side, looking towards Section C
camera.position.set(289, 6, 8);
camera.lookAt(289, 1.65, 0);

// Add lighting
const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(20, 50, 20);
scene.add(light);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(ambientLight);

// Create the renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Create ground geometry, material & position
const groundGeometry = new THREE.PlaneGeometry(1000, 1000);

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x777777,
  side: THREE.DoubleSide
});

const ground = new THREE.Mesh(
  groundGeometry,
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.set(0, 0, 0);

scene.add(ground);

// First 50 metres: ascending roadway
const roadGeometry = new THREE.BufferGeometry();

const vertices = [];
const indices = [];

const length = 50;
const width = 25;
const segments = 50;

const g = 0.0223404255;

// Elevation profile: section A
function elevationA(x) {
  const t = x / 50;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

  return 50 * g * F;
}

// Section B: constant-gradient incline
function elevationB(x) {
  return 25 * g + g * (x - 50);
}

function elevationC(x) {
  const t = (x - 230) / 60;

  const F = 2.5 * t ** 4 - 3 * t ** 5 + t ** 6;

  const g1 = 0.01;

  return 205 * g + 60 * (g * t + (g1 - g) * F);
}


function elevationD(x) {
  const t = (x - 289.5) / 90;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

  const g1 = 0.01;

  return 5.55 + 90 * g1 * (t - F);
}


// Create roadway vertices
for (let i = 0; i <= segments; i++) {

  const x = (i / segments) * length;
  const y = elevationA(x) + 0.15;

  vertices.push(x, y, -width / 2);
  vertices.push(x, y, width / 2);
}

// Connect the vertices into triangles
for (let i = 0; i < segments; i++) {

  const a = i * 2;
  const b = a + 1;
  const c = a + 3;
  const d = a + 2;

  indices.push(a, b, d);
  indices.push(b, c, d);
}

roadGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(vertices, 3)
);

roadGeometry.setIndex(indices);
roadGeometry.computeVertexNormals();

const roadMaterial = new THREE.MeshStandardMaterial({
  color: 0x303030,
  side: THREE.DoubleSide
});

const road = new THREE.Mesh(roadGeometry, roadMaterial);

scene.add(road);

// Section B: 50m to 230m
const verticesB = [];
const indicesB = [];

const segmentsB = 180;

for (let i = 0; i <= segmentsB; i++) {

  const x = 50 + i;

  const y = elevationB(x) + 0.15;

  verticesB.push(x, y, -12.5);
  verticesB.push(x, y, 12.5);
}

for (let i = 0; i < segmentsB; i++) {

  const a = i * 2;
  const b = a + 1;
  const c = a + 3;
  const d = a + 2;

  indicesB.push(a, b, d);
  indicesB.push(b, c, d);
}

const geometryB = new THREE.BufferGeometry();

geometryB.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(verticesB, 3)
);

geometryB.setIndex(indicesB);
geometryB.computeVertexNormals();

const roadB = new THREE.Mesh(
  geometryB,
  roadMaterial
);

scene.add(roadB);


// Section C: 230m to 290m — crest transition
const verticesC = [];
const indicesC = [];

const segmentsC = 120;

for (let i = 0; i <= segmentsC; i++) {

  const x = 230 + (i / segmentsC) * 60;

  const y = elevationC(x) + 0.15;

  verticesC.push(x, y, -12.5);
  verticesC.push(x, y, 12.5);
}

for (let i = 0; i < segmentsC; i++) {

  const a = i * 2;
  const b = a + 1;
  const c = a + 3;
  const d = a + 2;

  indicesC.push(a, b, d);
  indicesC.push(b, c, d);
}

const geometryC = new THREE.BufferGeometry();

geometryC.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(verticesC, 3)
);

geometryC.setIndex(indicesC);
geometryC.computeVertexNormals();

const roadC = new THREE.Mesh(
  geometryC,
  roadMaterial
);

scene.add(roadC);


// Section D: 290m to 380m — final crest section
const verticesD = [];
const indicesD = [];

const segmentsD = 180;
const bendAngle = THREE.MathUtils.degToRad(-0.35);

for (let i = 0; i <= segmentsD; i++) {

  const x = 289.5 + (i / segmentsD) * 90;

  const y = elevationD(x) + 0.15;

  const distance = x - 289.5;

  const lateralLeft = -12.5;
  const lateralRight = 12.5;

  // Rotate Section D around the 290m joint
  const xLeft = 289.5 + distance * Math.cos(bendAngle)
                - lateralLeft * Math.sin(bendAngle);

  const zLeft = distance * Math.sin(bendAngle)
                + lateralLeft * Math.cos(bendAngle);

  const xRight = 289.5 + distance * Math.cos(bendAngle)
                - lateralRight * Math.sin(bendAngle);

  const zRight = distance * Math.sin(bendAngle)
                + lateralRight * Math.cos(bendAngle);

  verticesD.push(xLeft, y, zLeft);
  verticesD.push(xRight, y, zRight);
}

for (let i = 0; i < segmentsD; i++) {

  const a = i * 2;
  const b = a + 1;
  const c = a + 3;
  const d = a + 2;

  indicesD.push(a, b, d);
  indicesD.push(b, c, d);
}

const geometryD = new THREE.BufferGeometry();

geometryD.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(verticesD, 3)
);

geometryD.setIndex(indicesD);
geometryD.computeVertexNormals();

const roadD = new THREE.Mesh(
  geometryD,
  roadMaterial
);

scene.add(roadD);


// Raised natural-ground central median

const medianVertices = [];
const medianIndices = [];

const medianLength = 289.5;
const medianSegments = 289.5;

for (let i = 0; i <= medianSegments; i++) {

  const x = i;

  const roadElevation = medianElevation(x);

  // Raise natural ground 0.15m above asphalt
  const y = roadElevation + 0.30;

  medianVertices.push(x, y, -0.13);
  medianVertices.push(x, y, 0.13); 
}

for (let i = 0; i < medianSegments; i++) {

  const a = i * 2;
  const b = a + 1;
  const c = a + 3;
  const d = a + 2;

  medianIndices.push(a, b, d);
  medianIndices.push(b, c, d);
}

const medianGeometry = new THREE.BufferGeometry();

medianGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(medianVertices, 3)
);

medianGeometry.setIndex(medianIndices);
medianGeometry.computeVertexNormals();

const medianMaterial = new THREE.MeshStandardMaterial({
  color: 0x74664a,
  roughness: 1,
  side: THREE.DoubleSide
});

const median = new THREE.Mesh(
  medianGeometry,
  medianMaterial
);

scene.add(median);

// Low concrete kerbs along both sides of central median
const medianKerbGeometry = new THREE.BoxGeometry(1, 0.15, 0.12);

const medianKerbMaterial = new THREE.MeshStandardMaterial({
  color: 0x999999,
  roughness: 0.9
});

function medianElevation(x) {
  if (x <= 50) {
    return elevationA(x);
  } else if (x <= 230) {
    return elevationB(x);
  } else {
    return elevationC(x);
  }
}

for (let i = 0; i < 289; i++) {

  const x = i + 0.5;

  const y = medianElevation(x) + 0.225;

  const slope = Math.atan(
    medianElevation(x + 0.5) - medianElevation(x - 0.5)
  );

  const leftMedianKerb = new THREE.Mesh(
    medianKerbGeometry,
    medianKerbMaterial
  );

  leftMedianKerb.position.set(x, y, -0.19);
  leftMedianKerb.rotation.z = slope;
  scene.add(leftMedianKerb);

  const rightMedianKerb = new THREE.Mesh(
    medianKerbGeometry,
    medianKerbMaterial
  );

  rightMedianKerb.position.set(x, y, 0.19);
  rightMedianKerb.rotation.z = slope;
  scene.add(rightMedianKerb);
}

// Section B: outer concrete barriers

const barrierMaterial = new THREE.MeshStandardMaterial({
  color: 0xb8b8b8,
  roughness: 0.85,
  side: THREE.DoubleSide
});

const centralConcreteMaterial = new THREE.MeshStandardMaterial({
  color: 0x999999,
  roughness: 0.85
});

// Unified outer concrete barriers: 50m to 380m
function createSmoothBarrier(zPosition) {

  const halfWidth = 0.125;
  const height = 1;
  const step = 0.5;
  const bendAngle = THREE.MathUtils.degToRad(-0.35);

  // Build one continuous barrier segment
  function createBarrierSegment(startX, endX) {

    const vertices = [];
    const indices = [];

    const segments = Math.ceil((endX - startX) / step);

    for (let i = 0; i <= segments; i++) {

      const station = startX + (endX - startX) * i / segments;

      // Correct elevation for each section
      let elevation;

      if (station <= 230) {
        elevation = elevationB(station);
      } else if (station <= 290) {
        elevation = elevationC(station);
      } else {
        elevation = elevationD(station);
      }

      const bottomY = elevation + 0.15;
      const topY = bottomY + height;

      // Apply the horizontal bend only after 290m
      function getPosition(lateral) {

        if (station <= 290) {
          return {
            x: station,
            z: lateral
          };
        }

        const distance = station - 290;

        return {
          x: 290
            + distance * Math.cos(bendAngle)
            - lateral * Math.sin(bendAngle),

          z: distance * Math.sin(bendAngle)
            + lateral * Math.cos(bendAngle)
        };
      }

      const left = getPosition(zPosition - halfWidth);
      const right = getPosition(zPosition + halfWidth);

      // Same vertex order throughout the entire barrier
      vertices.push(
        left.x, bottomY, left.z,
        right.x, bottomY, right.z,
        right.x, topY, right.z,
        left.x, topY, left.z
      );
    }

    // Join consecutive sections
    for (let i = 0; i < segments; i++) {

      const a = i * 4;
      const b = a + 4;

      for (let j = 0; j < 4; j++) {

        const next = (j + 1) % 4;

        indices.push(
          a + j, a + next, b + next,
          a + j, b + next, b + j
        );
      }
    }

    // Close both ends
    indices.push(0, 2, 1, 0, 3, 2);

    const last = segments * 4;

    indices.push(
      last, last + 1, last + 2,
      last, last + 2, last + 3
    );

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const barrier = new THREE.Mesh(geometry, barrierMaterial);
    scene.add(barrier);
  }

  // 20mm expansion gaps at the Section D joints
  const barrierSections = [
    [50, 289.999],
    [290.001, 312.499],
    [312.501, 334.999],
    [335.001, 357.499],
    [357.501, 379.999]
  ];

  for (const [start, end] of barrierSections) {
    createBarrierSegment(start, end);
  }
}

// Central concrete barriers: Section D (290m–380m)
function createCentralConcreteBarrier(zPosition) {

  const vertices = [];
  const indices = [];

  const halfWidth = 0.1; // Total width = 0.2m
  const height = 1;
  const step = 0.5;
  const bendAngle = THREE.MathUtils.degToRad(-0.35);

  function createBarrierSegment(startX, endX) {

    const segmentVertices = [];
    const segmentIndices = [];

    const segments = Math.ceil((endX - startX) / step);

    for (let i = 0; i <= segments; i++) {

      const station = startX + (endX - startX) * i / segments;
      const distance = station - 290;

      const elevation = elevationD(station);
      const bottomY = elevation + 0.15;
      const topY = bottomY + height;

      function getPosition(lateral) {
        return {
          x: 290
            + distance * Math.cos(bendAngle)
            - lateral * Math.sin(bendAngle),

          z: distance * Math.sin(bendAngle)
            + lateral * Math.cos(bendAngle)
        };
      }

      const left = getPosition(zPosition - halfWidth);
      const right = getPosition(zPosition + halfWidth);

      segmentVertices.push(
        left.x, bottomY, left.z,
        right.x, bottomY, right.z,
        right.x, topY, right.z,
        left.x, topY, left.z
      );
    }

    // Connect the cross-sections
    for (let i = 0; i < segments; i++) {

      const a = i * 4;
      const b = a + 4;

      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4;

        segmentIndices.push(
          a + j, a + next, b + next,
          a + j, b + next, b + j
        );
      }
    }

    // Close the ends
    segmentIndices.push(0, 2, 1, 0, 3, 2);

    const last = segments * 4;

    segmentIndices.push(
      last, last + 1, last + 2,
      last, last + 2, last + 3
    );

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(segmentVertices, 3)
    );

    geometry.setIndex(segmentIndices);
    geometry.computeVertexNormals();

    const barrier = new THREE.Mesh(
      geometry,
      centralConcreteMaterial
    );

    scene.add(barrier);
  }

  // Matching 20mm expansion gaps
  const sections = [
    [289.502, 289.999],
    [290.001, 312.499],
    [312.501, 334.999],
    [335.001, 357.499],
    [357.501, 379.999],
    [389.001, 380.498]
  ];

  for (const [start, end] of sections) {
    createBarrierSegment(start, end);
  }
}

// Two barriers, centred inside the 0.5m median
createCentralConcreteBarrier(-0.2);
createCentralConcreteBarrier(0.2);

// Create the two outer barriers
createSmoothBarrier(-12.375);
createSmoothBarrier(12.375);


 // CENTRAL METALLIC GUARDRAIL
const steelMaterial = new THREE.MeshStandardMaterial({
  color: 0xbfc5c9,
  metalness: 0.85,
  roughness: 0.3
});

const postSpacing = 1.9;
const postHeight = 0.49;
const railHeightAboveSoil = 0.35;
const railOffset = 0.16;



// Top of raised central soil median
function medianTop(x) {
  return medianElevation(x) + 0.30;
}

// Support positions
const postPositions = [];

for (let x = 0; x <= 289; x += postSpacing) {
  postPositions.push(x);
}

// Vertical support posts
const postGeometry = new THREE.CylinderGeometry(
  0.055,
  0.055,
  postHeight,
  12
);

for (const x of postPositions) {
  const post = new THREE.Mesh(postGeometry, steelMaterial);

  post.position.set(
    x,
    medianTop(x) + postHeight / 2,
    0
  );

  scene.add(post);
}

// Continuous rails between consecutive posts
const railThickness = 0.2;
const railDepth = 0.05;

for (let i = 0; i < postPositions.length; i++) {

  const x1 = postPositions[i];
  const x2 = postPositions[i + 1];

  const y1 = medianTop(x1) + railHeightAboveSoil;
  const y2 = medianTop(x2) + railHeightAboveSoil;

  const dx = x2 - x1;
  const dy = y2 - y1;

  const railLength = Math.sqrt(dx * dx + dy * dy);
  const railAngle = Math.atan2(dy, dx);

  for (const side of [-1, 1]) {

    const railGeometry = new THREE.BoxGeometry(
      railLength,
      railThickness,
      railDepth
    );

    const rail = new THREE.Mesh(
      railGeometry,
      steelMaterial
    );

    rail.position.set(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      side * railOffset
    );

    rail.rotation.z = railAngle;

    scene.add(rail);
  }
}

// Metallic retaining loops
const loopThickness = 0.018;


function createRetainingLoop(postX, railHeight, side) {

  // Closed horizontal metallic ring
 // Raised hollow metallic retaining loop
const loopShape = new THREE.Shape();

loopShape.absarc(0, 0, 0.037, 0, Math.PI * 2, false);

const loopHole = new THREE.Path();

loopHole.absarc(0, 0, 0.036, 0, Math.PI * 2, true);

loopShape.holes.push(loopHole);

const loopGeometry = new THREE.ExtrudeGeometry(
  loopShape,
  {
    depth: 0.1,
    bevelEnabled: false,
    curveSegments: 32
  }
);

  const loop = new THREE.Mesh(
    loopGeometry,
    steelMaterial
  );

  // Rotate ring into the horizontal XZ plane
  loop.rotation.x = Math.PI / 2;

  // Centre it between the post and the corresponding rail
  loop.position.set(
    postX,
    railHeight + 0.068,
    side * 0.09
  );

  scene.add(loop);
}


// Two loops at every support
for (const x of postPositions) {

  const railHeight = medianTop(x) + railHeightAboveSoil;

  createRetainingLoop(x, railHeight, -1);
  createRetainingLoop(x, railHeight, 1);
}


// Low raised black-and-white kerbs
const kerbGeometry = new THREE.BoxGeometry(2.5, 0.15, 0.3);

const blackKerbMaterial = new THREE.MeshStandardMaterial({
  color: 0x151515
});

const whiteKerbMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff
});

// Create 20 alternating sections on both sides
for (let i = 0; i < 20; i++) {

  const material = i % 2 === 0
    ? blackKerbMaterial
    : whiteKerbMaterial;

  const xPosition = 1.25 + i * 2.5;

  const kerbY = elevationA(xPosition) + 0.225;

  const leftKerb = new THREE.Mesh(kerbGeometry, material);
  leftKerb.position.set(xPosition, kerbY, -12.35);
  scene.add(leftKerb);

  const rightKerb = new THREE.Mesh(kerbGeometry, material);
  rightKerb.position.set(xPosition, kerbY, 12.35);
  scene.add(rightKerb);
}

// Adding grid lines to the scene
const grid = new THREE.GridHelper(1000, 50);
grid.position.y = 0.1;
scene.add(grid);

renderer.render(scene, camera);
