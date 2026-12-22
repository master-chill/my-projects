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

camera.position.set(280, 2.5, 30);
camera.lookAt(335, 0, 0);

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


// UPDATED ELEVATION PROFILE — ALL FOUR SECTIONS

const g = 0.023643617017054516;
const g1 = 0.010583333346562498;

// Section A: 0m to 50m — initial transition
function elevationA(x) {
  const t = x / 50;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

  return 50 * g * F;
}

// Section B: 50m to 230m — straight ascent
function elevationB(x) {
  return 25 * g + g * (x - 50);
}

// Section C: 230m to 290m — crest transition
function elevationC(x) {
  const t = (x - 230) / 60;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

  return 205 * g + 60 * (
    g * t + (g1 - g) * F
  );
}

// Section D: 290m to 380m — overpass
function elevationD(x) {
  const t = (x - 290) / 90;

  const F = 2.5 * t ** 4
          - 3 * t ** 5
          + t ** 6;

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


// NEW CONCRETE UNDERSIDE STRUCTURE — SECTION D

const undersideConcreteMaterial = new THREE.MeshStandardMaterial({
  color: 0x929292,
  roughness: 0.95,
  metalness: 0.0,
  side: THREE.DoubleSide
});

// Structural dimensions
const undersideTotalWidth = 25.0;
const undersideMedianGap = 0.5;
const undersideOverhang = 0.0;

const undersideCarriagewayWidth =
  (undersideTotalWidth - undersideMedianGap) / 2;

  const undersideCentralThickness = 0.10;
  const undersideEndThickness = 0.25;
  
  const undersideVerticalTransition =
    undersideEndThickness - undersideCentralThickness;
  
  const undersideSlopeLength = 0.25;
  
  const undersideHorizontalTransition = Math.sqrt(
    undersideSlopeLength ** 2 -
    undersideVerticalTransition ** 2
  );
  
  const undersideHorizontalFlat = 0.40;

// Verify the intended slope length
console.log(
  "Underside slope length:",
  undersideSlopeLength.toFixed(3),
  "m"
);


 // CONCRETE UNDERSIDE STRUCTURE — SECTION D

 const undersideVertices = [];
 const undersideIndices = [];
 
 const undersideJointGap = 0.02;
 const undersideTopClearance = 0.002;
 
 const undersideHalfRoadWidth = undersideTotalWidth / 2;
 const undersideInnerEdge = undersideMedianGap / 2;
 
 const undersideOuterEdge =
   undersideHalfRoadWidth - undersideOverhang;
 
 // Add a quadrilateral face.
 function addUndersideQuad(a, b, c, d) {
   undersideIndices.push(a, b, c, a, c, d);
 }
 
 // Convert road station and lateral position into world coordinates.
 // This uses the same horizontal bend as Section D.
 function undersidePoint(station, lateral, y) {
   const distance = station - 290;
 
   const worldX =
     290 +
     distance * Math.cos(bendAngle) -
     lateral * Math.sin(bendAngle);
 
   const worldZ =
     distance * Math.sin(bendAngle) +
     lateral * Math.cos(bendAngle);
 
   return [worldX, y, worldZ];
 }
 
 // Four expansion-joint-separated bays.
 const undersideBays = [
   [290, 312.5],
   [312.5, 335],
   [335, 357.5],
   [357.5, 380]
 ];
 
 // The two carriageway portions, leaving the central median opening.
 const undersideCarriageways = [
   [-undersideOuterEdge, -undersideInnerEdge],
   [undersideInnerEdge, undersideOuterEdge]
 ];
 
 for (const [bayStart, bayEnd] of undersideBays) {
 
   // Leave half the expansion-joint width at each end.
   const start = bayStart + undersideJointGap / 2;
   const end = bayEnd - undersideJointGap / 2;
 
   // Sample the road profile, including exact transition points.
   const stations = [
    start,
    start + undersideHorizontalFlat,
    start + undersideHorizontalFlat + undersideHorizontalTransition
  ];
 
  for (
    let x = start + 0.5;
    x < end - undersideHorizontalFlat - undersideHorizontalTransition;
    x += 0.5
  ) {
    stations.push(x);
  }
 
  stations.push(
    end - undersideHorizontalFlat - undersideHorizontalTransition,
    end - undersideHorizontalFlat,
    end
  );
 
   const uniqueStations = [...new Set(stations)]
     .sort((a, b) => a - b);
 
   // Concrete thickness: 0.30m at the joints,
   // reducing to 0.10m over the 0.15m transition.
   function undersideThicknessAt(station) {
    const distanceFromEnd = Math.min(
      station - start,
      end - station
    );
  
    // 0.30m thick for the first 0.40m
    if (distanceFromEnd <= undersideHorizontalFlat) {
      return undersideEndThickness;
    }
  
    // Diagonal transition over the next 0.15m
    if (
      distanceFromEnd <
      undersideHorizontalFlat + undersideHorizontalTransition
    ) {
      const slopeDistance =
        distanceFromEnd - undersideHorizontalFlat;
  
      return undersideEndThickness -
        (undersideVerticalTransition / undersideHorizontalTransition) *
        slopeDistance;
    }
  
    // Central underside thickness
    return undersideCentralThickness;
  }
 
   // Build both carriageways into the same geometry.
   for (const [lateralMin, lateralMax] of undersideCarriageways) {
 
     const baseIndex = undersideVertices.length / 3;
 
     // Four vertices per station:
     // top outer, top inner, bottom outer, bottom inner.
     for (const station of uniqueStations) {
 
       const roadY = elevationD(station) + 0.15;
       const topY = roadY - undersideTopClearance;
       const bottomY = topY - undersideThicknessAt(station);
 
       const points = [
         undersidePoint(station, lateralMin, topY),
         undersidePoint(station, lateralMax, topY),
         undersidePoint(station, lateralMin, bottomY),
         undersidePoint(station, lateralMax, bottomY)
       ];
 
       for (const point of points) {
         undersideVertices.push(...point);
       }
     }
 
     const sectionCount = uniqueStations.length;
 
     // Join consecutive cross-sections.
     for (let i = 0; i < sectionCount - 1; i++) {
 
       const a = baseIndex + i * 4;
       const b = a + 1;
       const c = a + 2;
       const d = a + 3;
 
       const e = a + 4;
       const f = a + 5;
       const g = a + 6;
       const h = a + 7;
 
       // Top surface
       addUndersideQuad(a, b, f, e);
 
       // Bottom surface
       addUndersideQuad(c, g, h, d);
 
       // Outer longitudinal side
       addUndersideQuad(a, e, g, c);
 
       // Inner longitudinal side
       addUndersideQuad(b, d, h, f);
     }
 
     // Beginning end face
     const first = baseIndex;
 
     addUndersideQuad(
       first,
       first + 2,
       first + 3,
       first + 1
     );
 
     // Ending end face
     const last = baseIndex + (sectionCount - 1) * 4;
 
     addUndersideQuad(
       last,
       last + 1,
       last + 3,
       last + 2
     );
   }
 }
 
 // Create one mesh containing all four bays and both carriageways.
 const undersideGeometry = new THREE.BufferGeometry();
 
 undersideGeometry.setAttribute(
   'position',
   new THREE.Float32BufferAttribute(undersideVertices, 3)
 );
 
 undersideGeometry.setIndex(undersideIndices);
 
 // Make the faces flat rather than smoothing the concrete edges.
 const flatUndersideGeometry = undersideGeometry.toNonIndexed();
 flatUndersideGeometry.computeVertexNormals();
 
 const undersideStructure = new THREE.Mesh(
   flatUndersideGeometry,
   undersideConcreteMaterial
 );
 
 scene.add(undersideStructure);


// RIBBED CONCRETE SLABS — SECTION D

// Maximum depth from slab top to rib bottom
const maxRibDepth = 1.0;

// Rib projection below the recessed panels
const ribProjection = 0.75;

// Concrete web thickness above recessed panels
const webThickness = maxRibDepth - ribProjection; // 0.25m

const slabOuterEdge = 12.10;
const slabInnerEdge = 0.25;
const slabWidth = 11.85;

const ribsPerSlab = 8;
const ribWidth = 0.79;


// Main concrete slab material
const deckSlabMaterial = new THREE.MeshStandardMaterial({
  color: 0x929292,
  roughness: 0.95,
  metalness: 0.0,
  side: THREE.DoubleSide,
  flatShading: true
});

// KeNHA-grey material for the outer ribs
const kenhaGreySlabMaterial = new THREE.MeshStandardMaterial({
  color: 0x858585,
  roughness: 0.9,
  metalness: 0.0,
  side: THREE.DoubleSide,
  flatShading: true
});

// Generate the slab geometry
const slabVertices = [];
const slabIndices = [];
const slabGroups = [];

// Add a quad and assign its material
function addSlabQuad(a, b, c, d, materialIndex = 0) {

  const base = slabVertices.length / 3;
  const groupStart = slabIndices.length;

  slabVertices.push(
    ...a, ...b, ...c, ...d
  );

  slabIndices.push(
    base, base + 1, base + 2,
    base, base + 2, base + 3
  );

  slabGroups.push({
    start: groupStart,
    count: 6,
    materialIndex
  });
}

// Use the same bent-road coordinate system
function slabPoint(station, lateral, y) {
  return undersidePoint(station, lateral, y);
}

// Reproduce the exact underside thickness profile
function slabProfileThickness(station, start, end) {

  const distanceFromEnd = Math.min(
    station - start,
    end - station
  );

  if (distanceFromEnd <= undersideHorizontalFlat) {
    return undersideEndThickness;
  }

  if (
    distanceFromEnd <
    undersideHorizontalFlat + undersideHorizontalTransition
  ) {
    const slopeDistance =
      distanceFromEnd - undersideHorizontalFlat;

    return undersideEndThickness -
      (undersideVerticalTransition /
       undersideHorizontalTransition) * slopeDistance;
  }

  return undersideCentralThickness;
}

// Four separate expansion-joint bays
for (const [bayStart, bayEnd] of undersideBays) {

  const undersideStart =
    bayStart + undersideJointGap / 2;

  const undersideEnd =
    bayEnd - undersideJointGap / 2;

  // Extend 0.20m into both 0.40m horizontal sections
  const start = undersideStart + 0.20;
  const end = undersideEnd - 0.20;

  // Sample all important profile transition points
  const stations = [
    start,
    undersideStart + undersideHorizontalFlat,
    undersideStart + undersideHorizontalFlat +
      undersideHorizontalTransition
  ];

  for (let x = start + 0.25; x < end; x += 0.25) {
    stations.push(x);
  }

  stations.push(
    undersideEnd - undersideHorizontalFlat -
      undersideHorizontalTransition,
    undersideEnd - undersideHorizontalFlat,
    end
  );

  const uniqueStations = [...new Set(stations)]
    .filter(x => x >= start && x <= end)
    .sort((a, b) => a - b);

  // Two separate slabs, retaining the 0.5m centre opening
  const slabSides = [
    [-slabOuterEdge, -slabInnerEdge],
    [slabInnerEdge, slabOuterEdge]
  ];

  for (const [outer, inner] of slabSides) {

    const lateralWidth = inner - outer;
    const ribSpacing = lateralWidth / ribsPerSlab;

    // Generate the upper web and ribbed lower surface
    for (let i = 0; i < uniqueStations.length - 1; i++) {

      const s1 = uniqueStations[i];
      const s2 = uniqueStations[i + 1];

      const thickness1 =
        slabProfileThickness(s1, undersideStart, undersideEnd);

      const thickness2 =
        slabProfileThickness(s2, undersideStart, undersideEnd);

      // Slab top touches the bottom of the upper concrete structure
      const top1 =
        elevationD(s1) + 0.15 -
        undersideTopClearance - thickness1;

      const top2 =
        elevationD(s2) + 0.15 -
        undersideTopClearance - thickness2;

      // Rib bottoms follow the road's longitudinal gradient
      const bottom1 =
        elevationD(s1) + 0.15 -
        undersideTopClearance -
        undersideCentralThickness -
        maxRibDepth;

      const bottom2 =
        elevationD(s2) + 0.15 -
        undersideTopClearance -
        undersideCentralThickness -
        maxRibDepth;

      // Recessed panel surfaces
      const panel1 = bottom1 + ribProjection;
      const panel2 = bottom2 + ribProjection;

      // Top surface across the full 12m width
      addSlabQuad(
        slabPoint(s1, outer, top1),
        slabPoint(s1, inner, top1),
        slabPoint(s2, inner, top2),
        slabPoint(s2, outer, top2)
      );

      
      // Divide each 12m slab into 15 equal sections
      const slabDivisions = 15;
      const divisionWidth = lateralWidth / slabDivisions;

      // Position 8 ribs in alternating divisions
      const ribRanges = [];

      for (let rib = 0; rib < ribsPerSlab; rib++) {

        const divisionIndex = rib * 2;

        const ribCentre =
          outer + (divisionIndex + 0.5) * divisionWidth;

        ribRanges.push([
          ribCentre - ribWidth / 2,
          ribCentre + ribWidth / 2
        ]);
      }

      // Identify all recessed panel intervals
      const panelRanges = [];
      let panelStart = outer;

      for (const [ribLeft, ribRight] of ribRanges) {

        if (ribLeft > panelStart) {
          panelRanges.push([panelStart, ribLeft]);
        }

        panelStart = ribRight;
      }

      if (panelStart < inner) {
        panelRanges.push([panelStart, inner]);
      }

      // Recessed underside panels
      for (const [panelLeft, panelRight] of panelRanges) {

        addSlabQuad(
          slabPoint(s1, panelLeft, panel1),
          slabPoint(s1, panelRight, panel1),
          slabPoint(s2, panelRight, panel2),
          slabPoint(s2, panelLeft, panel2)
        );
      }

      // Connect the upper concrete web to the recessed panels
      const webBoundaries = [
        outer,
        ...ribRanges.flatMap(([left, right]) => [left, right]),
        inner
      ];

      // Identify the boundaries of the outermost ribs
      const outerRibBoundaries = [
        ribRanges[0][0],
        ribRanges[0][1],
        ribRanges[ribRanges.length - 1][0],
        ribRanges[ribRanges.length - 1][1]
      ];

      for (const lateral of webBoundaries) {

        const isOuterRibBoundary = outerRibBoundaries.some(
          edge => Math.abs(edge - lateral) < 0.0001
        );

        const materialIndex = isOuterRibBoundary ? 1 : 0;

        addSlabQuad(
          slabPoint(s1, lateral, top1),
          slabPoint(s2, lateral, top2),
          slabPoint(s2, lateral, panel2),
          slabPoint(s1, lateral, panel1),
          materialIndex
        );
      }

      // Build the eight longitudinal ribs
      for (let rib = 0; rib < ribRanges.length; rib++) {

        const [ribLeft, ribRight] = ribRanges[rib];

        // First and last ribs are KeNHA-grey
        const isOuterRib =
          rib === 0 || rib === ribsPerSlab - 1;

        const ribMaterialIndex = isOuterRib ? 1 : 0;

        // Flat rib bottom
        addSlabQuad(
          slabPoint(s1, ribLeft, bottom1),
          slabPoint(s1, ribRight, bottom1),
          slabPoint(s2, ribRight, bottom2),
          slabPoint(s2, ribLeft, bottom2),
          ribMaterialIndex
        );

        // Left rib side
        addSlabQuad(
          slabPoint(s1, ribLeft, panel1),
          slabPoint(s2, ribLeft, panel2),
          slabPoint(s2, ribLeft, bottom2),
          slabPoint(s1, ribLeft, bottom1),
          ribMaterialIndex
        );

        // Right rib side
        addSlabQuad(
          slabPoint(s1, ribRight, bottom1),
          slabPoint(s2, ribRight, bottom2),
          slabPoint(s2, ribRight, panel2),
          slabPoint(s1, ribRight, panel1),
          ribMaterialIndex
        );
      }
    }
  }
}

// Build the slab mesh
const slabGeometry = new THREE.BufferGeometry();

slabGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(slabVertices, 3)
);

slabGeometry.setIndex(slabIndices);

// Assign material groups
for (const group of slabGroups) {
  slabGeometry.addGroup(
    group.start,
    group.count,
    group.materialIndex
  );
}

const flatSlabGeometry = slabGeometry.toNonIndexed();
flatSlabGeometry.computeVertexNormals();

// Create slab mesh with both materials
const concreteSlabs = new THREE.Mesh(
  flatSlabGeometry,
  [
    deckSlabMaterial,
    kenhaGreySlabMaterial
  ]
);

scene.add(concreteSlabs);


// BEARING BLOCKS — SECTION D EXPANSION JOINTS

const bearingBlockWidth = 0.8;  // Across the road (Z)
const bearingBlockLength = 0.7; // Along the road (X)
const bearingBlockHeight = 0.1; // Vertical (Y)

// Concrete material
const bearingBlockMaterial = new THREE.MeshStandardMaterial({
  color: 0x929292,
  roughness: 0.95,
  metalness: 0.0,
  side: THREE.DoubleSide,
  flatShading: true
});

const bearingVertices = [];
const bearingIndices = [];

// Add one quad to the combined bearing-block geometry
function addBearingQuad(a, b, c, d) {

  const base = bearingVertices.length / 3;

  bearingVertices.push(
    ...a, ...b, ...c, ...d
  );

  bearingIndices.push(
    base, base + 1, base + 2,
    base, base + 2, base + 3
  );
}

// Calculate the bottom of a longitudinal rib
function bearingRibBottom(station) {

  return elevationD(station) + 0.15
    - undersideTopClearance
    - undersideCentralThickness
    - maxRibDepth;
}

// Construct one bearing block beneath a rib
function addBearingBlock(station1, station2, lateralCentre) {

  const lateral1 = lateralCentre - bearingBlockWidth / 2;
  const lateral2 = lateralCentre + bearingBlockWidth / 2;

  const top1 = bearingRibBottom(station1);
  const top2 = bearingRibBottom(station2);

  const bottom1 = top1 - bearingBlockHeight;
  const bottom2 = top2 - bearingBlockHeight;

  // Top four corners
  const A = slabPoint(station1, lateral1, top1);
  const B = slabPoint(station1, lateral2, top1);
  const C = slabPoint(station2, lateral2, top2);
  const D = slabPoint(station2, lateral1, top2);

  // Bottom four corners
  const E = slabPoint(station1, lateral1, bottom1);
  const F = slabPoint(station1, lateral2, bottom1);
  const G = slabPoint(station2, lateral2, bottom2);
  const H = slabPoint(station2, lateral1, bottom2);

  // Six faces of the concrete block
  addBearingQuad(A, B, C, D); // Top
  addBearingQuad(H, G, F, E); // Bottom
  addBearingQuad(A, D, H, E); // Left side
  addBearingQuad(B, F, G, C); // Right side
  addBearingQuad(A, E, F, B); // Before face
  addBearingQuad(D, C, G, H); // After face
}

// Place blocks on both sides of every internal expansion joint
for (let joint = 0; joint < undersideBays.length - 1; joint++) {

  const previousBay = undersideBays[joint];
  const nextBay = undersideBays[joint + 1];

  // Exact ends of the ribbed sections
  const previousRibEnd =
    previousBay[1] - undersideJointGap / 2 - 0.20;

  const nextRibStart =
    nextBay[0] + undersideJointGap / 2 + 0.20;

  // Two separate slabs
  const slabSides = [
    [-slabOuterEdge, -slabInnerEdge],
    [slabInnerEdge, slabOuterEdge]
  ];

  for (const [outer, inner] of slabSides) {

    const lateralWidth = inner - outer;
    const divisionWidth = lateralWidth / 15;

    // Locate the centre of each of the eight ribs
    for (let rib = 0; rib < ribsPerSlab; rib++) {

      const divisionIndex = rib * 2;

      const ribCentre =
        outer + (divisionIndex + 0.5) * divisionWidth;

      // BLOCK BEFORE THE EXPANSION JOINT
      addBearingBlock(
        previousRibEnd - bearingBlockLength,
        previousRibEnd,
        ribCentre
      );

      // BLOCK AFTER THE EXPANSION JOINT
      addBearingBlock(
        nextRibStart,
        nextRibStart + bearingBlockLength,
        ribCentre
      );
    }
  }
}

// Build all bearing blocks as one mesh
const bearingGeometry = new THREE.BufferGeometry();

bearingGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(bearingVertices, 3)
);

bearingGeometry.setIndex(bearingIndices);
bearingGeometry.computeVertexNormals();

const bearingBlocks = new THREE.Mesh(
  bearingGeometry,
  bearingBlockMaterial
);

scene.add(bearingBlocks);


// PIER CAPS AND TAPERED COLUMN HEADS — SECTION D

const pierPositions = [312.5, 335, 357.5];

const pierCapLength = 2.0;       // X-axis
const pierCapWidth = 11.9;       // Z-axis
const pierCapHeight = 0.8;       // Vertical rectangular section
const pierTaperHeight = 1.0;     // Sloping transition
const pierShaftRadius = 0.9;

// Concrete material
const pierConcreteMaterial = new THREE.MeshStandardMaterial({
  color: 0x929292,
  roughness: 0.95,
  metalness: 0.0,
  flatShading: true
});

// Combined geometry for the rectangular caps and tapered heads
const pierVertices = [];
const pierIndices = [];

function addPierQuad(a, b, c, d) {
  const base = pierVertices.length / 3;

  pierVertices.push(...a, ...b, ...c, ...d);

  pierIndices.push(
    base, base + 1, base + 2,
    base, base + 2, base + 3
  );
}

// Generate six pier-cap assemblies
for (const station of pierPositions) {

  // One assembly beneath each carriageway
  const carriageways = [-6.175, 6.175];

  for (const lateralCentre of carriageways) {

    const halfX = pierCapLength / 2;
    const halfZ = pierCapWidth / 2;

    // Top of cap meets the bottom of the bearing blocks
    const capTop =
      bearingRibBottom(station) - bearingBlockHeight;

    const capBottom = capTop - pierCapHeight;
    const taperBottom = capBottom - pierTaperHeight;

    const x1 = station - halfX;
    const x2 = station + halfX;

    const z1 = lateralCentre - halfZ;
    const z2 = lateralCentre + halfZ;

    const topLeft = bearingRibBottom(x1) -
      bearingBlockHeight;

    const topRight = bearingRibBottom(x2) -
      bearingBlockHeight;

    const bottomLeft = topLeft - pierCapHeight;
    const bottomRight = topRight - pierCapHeight;

    // Four top corners
    const A = slabPoint(x1, z1, topLeft);
    const B = slabPoint(x1, z2, topLeft);
    const C = slabPoint(x2, z2, topRight);
    const D = slabPoint(x2, z1, topRight);

    // Four bottom corners
    const E = slabPoint(x1, z1, bottomLeft);
    const F = slabPoint(x1, z2, bottomLeft);
    const G = slabPoint(x2, z2, bottomRight);
    const H = slabPoint(x2, z1, bottomRight);

    // Rectangular pier-cap sides and underside
    addPierQuad(E, F, G, H);
    addPierQuad(A, D, C, B);
    addPierQuad(A, B, F, E);
    addPierQuad(D, H, G, C);
    addPierQuad(A, E, H, D);
    addPierQuad(B, C, G, F);

    // Rectangular-to-circular tapered transition
    const taperSegments = 64;
    const taperTopRing = [];
    const taperBottomRing = [];

    for (let i = 0; i < taperSegments; i++) {

      const angle = (i / taperSegments) * Math.PI * 2;

      const dx = Math.cos(angle);
      const dz = Math.sin(angle);

      // Intersect a ray with the rectangular cap underside
      const scale = Math.min(
        halfX / Math.max(Math.abs(dx), 0.000001),
        halfZ / Math.max(Math.abs(dz), 0.000001)
      );

      const topDX = dx * scale;
      const topDZ = dz * scale;

      taperTopRing.push(
        slabPoint(
          station + topDX,
          lateralCentre + topDZ,
          bearingRibBottom(station + topDX) -
            bearingBlockHeight -
            pierCapHeight
        )
      );

      taperBottomRing.push(
        slabPoint(
          station + pierShaftRadius * dx,
          lateralCentre + pierShaftRadius * dz,
          taperBottom
        )
      );
    }

    // Join rectangular underside to circular shaft head
    for (let i = 0; i < taperSegments; i++) {

      const next = (i + 1) % taperSegments;

      addPierQuad(
        taperTopRing[i],
        taperTopRing[next],
        taperBottomRing[next],
        taperBottomRing[i]
      );
    }
  }
}

// Build the combined pier-cap mesh
const pierGeometry = new THREE.BufferGeometry();

pierGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(pierVertices, 3)
);

pierGeometry.setIndex(pierIndices);
pierGeometry.computeVertexNormals();

const pierCaps = new THREE.Mesh(
  pierGeometry,
  pierConcreteMaterial
);

scene.add(pierCaps);


// CYLINDRICAL SUPPORTING PILLARS

for (const station of pierPositions) {

  for (const lateralCentre of [-6.175, 6.175]) {

    const capTop =
      bearingRibBottom(station) - bearingBlockHeight;

    const pillarTop =
      capTop - pierCapHeight - pierTaperHeight;

    const pillarHeight = pillarTop;

    const pillarGeometry = new THREE.CylinderGeometry(
      pierShaftRadius,
      pierShaftRadius,
      pillarHeight,
      48
    );

    const pillar = new THREE.Mesh(
      pillarGeometry,
      pierConcreteMaterial
    );

    const pillarCentre = slabPoint(
      station,
      lateralCentre,
      pillarHeight / 2
    );

    pillar.position.copy(
      new THREE.Vector3(...pillarCentre)
    );

    scene.add(pillar);
  }
}


// CIRCULAR NATURAL GROUND — SECTION D

const groundCentre = new THREE.Vector3(335, 0, 0);

const totalGroundRadius = 34.0;
const circumferenceKerbWidth = 0.30;
const naturalGroundRadius =
  totalGroundRadius - circumferenceKerbWidth;

const naturalGroundThickness = 0.20;
const circumferenceKerbHeight = 0.15;

// Natural earth material
const naturalGroundMaterial = new THREE.MeshStandardMaterial({
  color: 0x806747,
  roughness: 1.0,
  metalness: 0.0
});

// Circular ground platform
const naturalGroundGeometry = new THREE.CylinderGeometry(
  naturalGroundRadius,
  naturalGroundRadius,
  naturalGroundThickness,
  256
);

const naturalGround = new THREE.Mesh(
  naturalGroundGeometry,
  naturalGroundMaterial
);

naturalGround.position.set(
  groundCentre.x,
  -naturalGroundThickness / 2,
  groundCentre.z
);

scene.add(naturalGround);


// CIRCUMFERENCE KERB

const circumferenceKerbShape = new THREE.Shape();

circumferenceKerbShape.absarc(
  0, 0,
  totalGroundRadius,
  0, Math.PI * 2,
  false
);

const circumferenceKerbHole = new THREE.Path();

circumferenceKerbHole.absarc(
  0, 0,
  naturalGroundRadius,
  0, Math.PI * 2,
  true
);

circumferenceKerbShape.holes.push(
  circumferenceKerbHole
);

const circumferenceKerbGeometry =
  new THREE.ExtrudeGeometry(
    circumferenceKerbShape,
    {
      depth: circumferenceKerbHeight,
      bevelEnabled: false,
      curveSegments: 256
    }
  );

// Rotate the extrusion so its height is vertical
circumferenceKerbGeometry.rotateX(-Math.PI / 2);

const circumferenceKerbMaterial =
  new THREE.MeshStandardMaterial({
    color: 0x777777,
    roughness: 0.95,
    metalness: 0.0
  });

const circumferenceKerb = new THREE.Mesh(
  circumferenceKerbGeometry,
  circumferenceKerbMaterial
);

circumferenceKerb.position.set(
  groundCentre.x,
  0,
  groundCentre.z
);

scene.add(circumferenceKerb);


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
