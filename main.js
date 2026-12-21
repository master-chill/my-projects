import * as THREE from 'three';

// Add new scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);

// Add camera
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(270, 1.69, 21);
camera.lookAt(290, 0, 12);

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

// Section C: crest transition
function elevationC(x) {
  const t = (x - 230) / 60;

  const F = 2.5 * t ** 4 - 3 * t ** 5 + t ** 6;

  const g1 = 0.01;

  return 205 * g + 60 * (g * t + (g1 - g) * F);
}

// Section D: final crest section
function elevationD(x) {
  const t = (x - 290) / 90;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

  const g1 = 0.01;

  return elevationC(290) + 90 * g1 * (t - F);
}

// Create roadway vertices: Section A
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

// Expansion joint materials
const expansionJointMaterial = new THREE.MeshStandardMaterial({
  color: 0xE6E0C8,
  roughness: 0.9,
  metalness: 0.0
});

const expansionEdgeMaterial = new THREE.MeshStandardMaterial({
  color: 0x858585,
  roughness: 0.65,
  metalness: 0.45
});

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

const bendAngle = THREE.MathUtils.degToRad(-0.35);

// Section C: 230m to 290m — crest transition
const verticesC = [];
const indicesC = [];

const segmentsC = 120;

for (let i = 0; i <= segmentsC; i++) {

  const x = 230 + (i / segmentsC) * 60;
  const y = elevationC(x) + 0.15;

  // Gradually introduce the horizontal bend
  // over the final metre of Section C
  const t = THREE.MathUtils.clamp(x - 289, 0, 1);

  const smoothT = t * t * (3 - 2 * t);

  const localAngle = bendAngle * smoothT;

  const lateralLeft = -12.5;
  const lateralRight = 12.5;

  const xLeft =
    x - lateralLeft * Math.sin(localAngle);

  const zLeft =
    lateralLeft * Math.cos(localAngle);

  const xRight =
    x - lateralRight * Math.sin(localAngle);

  const zRight =
    lateralRight * Math.cos(localAngle);

  verticesC.push(xLeft, y, zLeft);
  verticesC.push(xRight, y, zRight);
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


for (let i = 0; i <= segmentsD; i++) {

  const x = 290 + (i / segmentsD) * 90;
  const y = elevationD(x) + 0.15;

  const distance = x - 290;

  const lateralLeft = -12.5;
  const lateralRight = 12.5;

  // Left edge of the road
  const xLeft =
    290 +
    distance * Math.cos(bendAngle) -
    lateralLeft * Math.sin(bendAngle);

  const zLeft =
    distance * Math.sin(bendAngle) +
    lateralLeft * Math.cos(bendAngle);

  // Right edge of the road
  const xRight =
    290 +
    distance * Math.cos(bendAngle) -
    lateralRight * Math.sin(bendAngle);

  const zRight =
    distance * Math.sin(bendAngle) +
    lateralRight * Math.cos(bendAngle);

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

// EXPANSION JOINTS — ALIGNED PERPENDICULARLY TO SECTION D

const jointPositions = [290, 312.5, 335, 357.5];

const jointWidth = 0.18;
const jointThickness = 0.018;
const roadWidth = 25;

const edgeWidth = 0.008;
const edgeThickness = 0.002;
const edgeSpacing = 0.005; 

const jointGeometry = new THREE.BoxGeometry(
  jointWidth,
  jointThickness,
  roadWidth
);

const edgeGeometry = new THREE.BoxGeometry(
  edgeWidth,
  edgeThickness,
  roadWidth
);

for (const jointX of jointPositions) {

  // Correct road elevation at each joint
  const jointY = (
    jointX <= 290
      ? elevationC(jointX)
      : elevationD(jointX)
  ) + 0.15;

  // Group all joint components together
  const jointGroup = new THREE.Group();

  // Main cream-white expansion seal
  const expansionJoint = new THREE.Mesh(
    jointGeometry,
    expansionJointMaterial
  );

  expansionJoint.position.y =
  -jointThickness / 2 + 0.0008;

  jointGroup.add(expansionJoint);

  // Two perfectly centred metallic-grey profiles
  const profilePairWidth = edgeSpacing + 2 * edgeWidth;
  const profileOffset = profilePairWidth / 2 - edgeWidth / 2;

  for (const side of [-1, 1]) {

    const edge = new THREE.Mesh(
      edgeGeometry,
      expansionEdgeMaterial
    );

    edge.position.set(
      side * profileOffset,
      -edgeThickness / 2 + 0.0015,
      0
    );

    jointGroup.add(edge);
  }

  // Rotate joint to remain perpendicular to the road
  jointGroup.rotation.y = -bendAngle;

  // Position the complete joint
  // Position the joint along the bent road centreline
  const distance = jointX - 290;

  const jointCenterX =
    290 + distance * Math.cos(bendAngle);

  const jointCenterZ =
    distance * Math.sin(bendAngle);

  jointGroup.position.set(
    jointCenterX,
    jointY,
    jointCenterZ
  );

  scene.add(jointGroup);
}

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

// Median elevation
function medianElevation(x) {

  if (x <= 50) {
    return elevationA(x);
  } else if (x <= 230) {
    return elevationB(x);
  } else {
    return elevationC(x);
  }
}

// Central median kerbs end at 289.5m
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

// Final 0.5m of central median kerbs: 289m to 289.5m
const finalKerbGeometry = new THREE.BoxGeometry(0.5, 0.15, 0.12);

const finalKerbX = 288.75;
const finalKerbY = medianElevation(finalKerbX) + 0.225;

const finalKerbSlope = Math.atan(
  medianElevation(289.5) - medianElevation(289.0)
);

for (const z of [-0.19, 0.19]) {

  const finalKerb = new THREE.Mesh(
    finalKerbGeometry,
    medianKerbMaterial
  );

  finalKerb.position.set(finalKerbX, finalKerbY, z);
  finalKerb.rotation.z = finalKerbSlope;

  scene.add(finalKerb);
}

// SUBTLE PROCEDURAL CONCRETE TEXTURE
const concreteCanvas = document.createElement('canvas');
concreteCanvas.width = 256;
concreteCanvas.height = 256;

const concreteContext = concreteCanvas.getContext('2d');
const concreteImage = concreteContext.createImageData(256, 256);

// Fine, low-contrast concrete grain
for (let i = 0; i < concreteImage.data.length; i += 4) {
  const variation = Math.random() * 8 - 4;

  const shade = 184 + variation;

  concreteImage.data[i] = shade;
  concreteImage.data[i + 1] = shade;
  concreteImage.data[i + 2] = shade;
  concreteImage.data[i + 3] = 255;
}

concreteContext.putImageData(concreteImage, 0, 0);

const concreteTexture = new THREE.CanvasTexture(concreteCanvas);

concreteTexture.wrapS = THREE.RepeatWrapping;
concreteTexture.wrapT = THREE.RepeatWrapping;
concreteTexture.colorSpace = THREE.SRGBColorSpace;
concreteTexture.repeat.set(1, 1);

// Shared concrete material for all barriers
const concreteBarrierMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  map: concreteTexture,
  roughness: 0.95,
  metalness: 0.0,
  side: THREE.DoubleSide
});


// Unified outer concrete barriers: 50m to 380m
function createSmoothBarrier(zPosition) {

  const halfWidth = 0.125;
  const height = 1;
  const step = 0.5;
  const bendAngle = THREE.MathUtils.degToRad(-0.35);

  function createBarrierSegment(startX, endX) {

    const vertices = [];
    const indices = [];
    const uvs = [];

    const segments = Math.ceil((endX - startX) / step);

    for (let i = 0; i <= segments; i++) {

      const station = startX + (endX - startX) * i / segments;

      let elevation;

      if (station <= 230) {
        elevation = elevationB(station);
      } else if (station <= 290) {
        elevation = elevationC(station);
      } else {
        elevation = elevationD(station);
      }

      // Embed the barrier 1cm into the asphalt
      const bottomY = elevation + 0.14;
      const topY = bottomY + height;

      // Apply horizontal bend only after 290m
      function getPosition(lateral) {

        // Gradually rotate the barrier cross-section
        // during the final 0.5m before the expansion joint
        const transition = THREE.MathUtils.clamp(
          (station - 289.5) / 0.5,
          0,
          1
        );
      
        const smoothTransition =
          transition * transition * (3 - 2 * transition);
      
        const localAngle = bendAngle * smoothTransition;
      
        if (station <= 290) {
      
          return {
            x: station - lateral * Math.sin(localAngle),
            z: lateral * Math.cos(localAngle)
          };
      
        }
      
        // Section D: fully rotated cross-section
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

      vertices.push(
        left.x, bottomY, left.z,
        right.x, bottomY, right.z,
        right.x, topY, right.z,
        left.x, topY, left.z
      );

      // Map the concrete texture along the barrier
      const u = station * 0.08;

      uvs.push(
        u, 0,
        u, 1,
        u, 1,
        u, 0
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

    // Create independent, rectangular end caps
    function addEndCap(vertexOffset, reverse = false) {

      const a = vertexOffset;
      const b = vertexOffset + 1;
      const c = vertexOffset + 2;
      const d = vertexOffset + 3;

      if (reverse) {
        indices.push(
          a, c, b,
          a, d, c
        );
      } else {
        indices.push(
          a, b, c,
          a, c, d
        );
      }
    }

    // Starting end
    addEndCap(0, true);

    // Ending end
    addEndCap(segments * 4, false);

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(uvs, 2)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const barrier = new THREE.Mesh(geometry, concreteBarrierMaterial);
    scene.add(barrier);
  }

  // Expansion gaps at all four joints
  const barrierSections = [
    [50, 290.00],
    [290.02, 312.49],
    [312.51, 334.99],
    [335.01, 357.49],
    [357.51, 379.99]
  ];

  for (const [start, end] of barrierSections) {
    createBarrierSegment(start, end);
  }
}

// Central concrete barriers: 289.5m–380m
function createCentralConcreteBarrier(zPosition) {

  const halfWidth = 0.1;
  const height = 1;
  const step = 0.5;
  const bendAngle = THREE.MathUtils.degToRad(-0.35);

  function createBarrierSegment(startX, endX) {

    const segmentVertices = [];
    const segmentIndices = [];
    const segmentUVs = [];

    const segments = Math.ceil((endX - startX) / step);

    for (let i = 0; i <= segments; i++) {

      const station = startX + (endX - startX) * i / segments;

      // Match the actual roadway elevation on either side of 290m
      const elevation = station <= 290
      ? elevationC(station)
      : elevationD(station);

      // Embed the barrier 1cm into the asphalt to prevent hairline gaps
      const bottomY = elevation + 0.14;
      const topY = bottomY + height;

      // Keep the introductory 50cm section straight.
      // The bend begins after the 290m expansion joint.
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

      segmentVertices.push(
        left.x, bottomY, left.z,
        right.x, bottomY, right.z,
        right.x, topY, right.z,
        left.x, topY, left.z
      );

      const u = station * 0.08;

      segmentUVs.push(
        u, 0,
        u, 1,
        u, 1,
        u, 0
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

    // Close both ends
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

    geometry.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(segmentUVs, 2)
    );

    geometry.setIndex(segmentIndices);
    geometry.computeVertexNormals();

    const barrier = new THREE.Mesh(
      geometry,
      concreteBarrierMaterial
    );

    scene.add(barrier);
  }

  // 50cm introductory section followed by 20mm expansion gaps
  const sections = [
    [287.0, 289.99],
    [290.01, 312.49],
    [312.51, 334.99],
    [335.01, 357.49],
    [357.51, 379.99]
  ];

  for (const [start, end] of sections) {
    createBarrierSegment(start, end);
  }
}

// Two central concrete barriers
createCentralConcreteBarrier(-0.2);
createCentralConcreteBarrier(0.2);

// Two outer concrete barriers
createSmoothBarrier(-12.375);
createSmoothBarrier(12.375);


// ASCENDING MASONRY RETAINING WALLS — X=50m TO X=288m

const masonryMaterial = new THREE.MeshStandardMaterial({
  color: 0xB0B0B0,
  roughness: 1.0,
  metalness: 0.0
});

const masonryJointMaterial = new THREE.LineBasicMaterial({
  color: 0x686868
});

const masonryWallThickness = 0.25;
const masonryCourseHeight = 0.30;
const masonryBlockHeight = 0.285;
const masonryBlockLength = 1.0;
const masonryJointGap = 0.02;

function retainingWallElevation(x) {
  if (x <= 230) {
    return elevationB(x);
  }
  return elevationC(x);
}

function createMasonryRetainingWall(zPosition) {

  const wallStart = 50;
  const wallEnd = 287;

  const blockGeometryBase = new THREE.BoxGeometry(
    1,
    1,
    masonryWallThickness
  );

  for (
    let course = 0;
    course * masonryCourseHeight < retainingWallElevation(wallEnd) + 0.14;
    course++
  ) {

    const bottomY = course * masonryCourseHeight;

    // Alternate the block arrangement in successive courses
    const offset = course % 2 === 0 ? 0 : masonryBlockLength / 2;

    for (
      let blockStart = wallStart - offset;
      blockStart < wallEnd;
      blockStart += masonryBlockLength
    ) {

      
        const clippedStart = Math.max(wallStart, blockStart);
        const clippedEnd = Math.min(
          wallEnd,
          blockStart + masonryBlockLength
        );

        // Preserve mortar gaps between blocks,
        // but eliminate the gap at the two wall ends.
        const gapAtStart =
          clippedStart > wallStart ? masonryJointGap / 2 : 0;

        const gapAtEnd =
          clippedEnd < wallEnd ? masonryJointGap / 2 : 0;

        const actualStart = clippedStart + gapAtStart;
        const actualEnd = clippedEnd - gapAtEnd;

        const blockLength = actualEnd - actualStart;

        if (blockLength <= 0) continue;

        const centerX = (actualStart + actualEnd) / 2;

        // Top of masonry meets the underside of the concrete barrier
        const wallTop = retainingWallElevation(centerX) + 0.14;

        const availableHeight = wallTop - bottomY;

        if (availableHeight <= 0) continue;

        const blockHeight = Math.min(
          masonryBlockHeight,
          availableHeight
        );

        const blockGeometry = new THREE.BoxGeometry(
          blockLength,
          blockHeight,
          masonryWallThickness
        );


      const block = new THREE.Mesh(
        blockGeometry,
        masonryMaterial
      );

      block.position.set(
        centerX,
        bottomY + blockHeight / 2,
        zPosition
      );

      // Follow the ascending roadway
      const slope = Math.atan(
        retainingWallElevation(centerX + 0.5) -
        retainingWallElevation(centerX - 0.5)
      );

      block.rotation.z = slope;

      scene.add(block);

      // Dark outlines to define the masonry block joints
      const blockEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(blockGeometry),
        masonryJointMaterial
      );

      blockEdges.position.copy(block.position);
      blockEdges.rotation.copy(block.rotation);

      scene.add(blockEdges);

    }
  }
}

// Build matching walls beneath both outer concrete barriers
createMasonryRetainingWall(-12.375);
createMasonryRetainingWall(12.375);


 // VERTICAL CONCRETE FASCIA BAND — BOTH RETAINING WALLS

 const fasciaHeight = 0.7;
 const fasciaDepth = 0.2;
 const fasciaSegmentLength = 0.5;
 
 const fasciaGeometry = new THREE.BoxGeometry(
   fasciaSegmentLength,
   fasciaHeight,
   fasciaDepth
 );
 
 function createRetainingWallFascia(zPosition, side) {
 
   for (let x = 50; x < 287; x += fasciaSegmentLength) {
 
     const centerX = x + fasciaSegmentLength / 2;
     const elevation = retainingWallElevation(centerX);
 
     const topY = elevation + 0.14;
 
     const fascia = new THREE.Mesh(
       fasciaGeometry,
       concreteBarrierMaterial
     );
 
     fascia.position.set(
       centerX,
       topY - fasciaHeight / 2,
       zPosition + side * (masonryWallThickness / 2 + fasciaDepth / 2)
     );
 
     const slope = Math.atan(
       retainingWallElevation(centerX + 0.25) -
       retainingWallElevation(centerX - 0.25)
     );
 
     fascia.rotation.z = slope;
 
     scene.add(fascia);
   }
 }
 
 // Place fascia on the outside face of each retaining wall
 createRetainingWallFascia(-12.375, -1);
 createRetainingWallFascia(12.375, 1);


// SOLID CONCRETE RETAINING-WALL TRANSITION — X=288m TO 290m

const kenhaGreyMaterial = new THREE.MeshStandardMaterial({
  color: 0x858585,
  roughness: 0.9,
  metalness: 0.0,
  side: THREE.DoubleSide,
  flatShading: true
});


function createConcreteWallTransition(zPosition) {
  const startX = 287;
  const endX = 290;
  const halfThickness = masonryWallThickness / 2;

  const startTop = retainingWallElevation(startX) + 0.14;
  const endTop = retainingWallElevation(endX) + 0.14;

  const geometry = new THREE.BufferGeometry();

  // Four corners of the front face, followed by the back face
  const vertices = [
    startX, 0, zPosition - halfThickness,
    endX,   0, zPosition - halfThickness,
    endX, endTop, zPosition - halfThickness,
    startX, startTop, zPosition - halfThickness,

    startX, 0, zPosition + halfThickness,
    endX,   0, zPosition + halfThickness,
    endX, endTop, zPosition + halfThickness,
    startX, startTop, zPosition + halfThickness
  ];

  const indices = [
    // Front and back faces
    0, 1, 2, 0, 2, 3,
    5, 4, 7, 5, 7, 6,

    // Bottom and top faces
    4, 5, 1, 4, 1, 0,
    3, 2, 6, 3, 6, 7,

    // End faces
    4, 0, 3, 4, 3, 7,
    1, 5, 6, 1, 6, 2
  ];

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const wall = new THREE.Mesh(geometry, kenhaGreyMaterial);
  scene.add(wall);
}

createConcreteWallTransition(-12.375);
createConcreteWallTransition(12.375);

 

// DARK ELASTOMERIC FILLERS AT OUTER BARRIER EXPANSION JOINTS

const barrierJointFillerMaterial = new THREE.MeshStandardMaterial({
  color: 0x252525,
  roughness: 0.9,
  metalness: 0.0
});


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

for (let x = 0; x <= 287; x += postSpacing) {
  postPositions.push(x);
}

// Ensure the final metallic support is exactly at 289.0m
if (postPositions[postPositions.length - 1] < 286.95) {
  postPositions.push(287);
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

for (let i = 0; i < postPositions.length - 1; i++) {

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

  // Centre it between the post and corresponding rail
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

// Render the scene
renderer.render(scene, camera);
