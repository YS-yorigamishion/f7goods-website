import * as THREE from '/js/vendor/three.module.min.js';
import { OBJLoader } from '/js/vendor/OBJLoader.js';

const MODEL_URL = '/models/pin-button-001.obj';
const DIAMETER_MM = 58;
const BADGE_SIZE = 0.96;

// Cross-sections sampled from the outside of the OBJ's "button" mesh.
// Each point gives the inset from the widest part of the rim and the Z height, in millimeters.
const FRONT_PROFILE = [
  [0, -0.859], [0.157, -0.585], [1.123, -0.020], [5.287, 0.737],
  [11.771, 1.337], [19.942, 1.722], [29, 1.855]
];
const BACK_PROFILE = [
  [0, -0.859], [0.157, -1.133], [1.123, -1.697],
  [2.082, -1.847], [2.356, -1.847], [5.072, 0.216]
];
const BACK_CENTER_Z = BACK_PROFILE[BACK_PROFILE.length - 1][1];
const PIN_ANGLES = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4];

let pinPromise;

function loadPin() {
  if (!pinPromise) {
    pinPromise = (async () => {
      const response = await fetch(MODEL_URL);
      if (!response.ok) throw new Error('Badge reference model unavailable');
      // The OBJ repeats a generic group name for both objects. Keep their object names.
      const source = (await response.text()).replace(/^g Default[ \t]*\r?$/gm, '');
      const model = new OBJLoader().parse(source);
      const pin = model.getObjectByName('pin');
      if (!pin?.isMesh) throw new Error('Badge reference model has no pin');
      const geometry = pin.geometry;
      geometry.scale(1000, 1000, 1000);
      geometry.computeBoundingBox();
      const center = geometry.boundingBox.getCenter(new THREE.Vector3());
      const size = geometry.boundingBox.getSize(new THREE.Vector3());
      geometry.translate(-center.x, -center.y, -center.z);
      return { geometry, size, backOffset: center.z - BACK_CENTER_Z };
    })().catch(error => {
      pinPromise = null;
      console.warn('Badge pin unavailable', error);
      return null;
    });
  }
  return pinPromise;
}

function profileSlope(profile, i) {
  const [x, z] = profile[i];
  const prev = profile[i - 1];
  const next = profile[i + 1];
  const left = prev ? (z - prev[1]) / (x - prev[0]) : 0;
  const right = next ? (next[1] - z) / (next[0] - x) : 0;
  if (!prev) return right;
  if (left * right <= 0) return 0;
  return (2 * left * right) / (left + right);
}

const FRONT_SLOPES = FRONT_PROFILE.map((_, i) => profileSlope(FRONT_PROFILE, i));
const BACK_SLOPES = BACK_PROFILE.map((_, i) => profileSlope(BACK_PROFILE, i));

function profileHeight(profile, slopes, inset) {
  for (let i = 1; i < profile.length; i++) {
    const [end, farZ] = profile[i];
    if (inset <= end) {
      const [start, nearZ] = profile[i - 1];
      const width = end - start;
      const t = (inset - start) / width;
      const blend = t * t * (3 - 2 * t);
      return THREE.MathUtils.lerp(nearZ, farZ, blend) +
        width * t * (1 - t) * (slopes[i - 1] * (1 - t) - slopes[i] * t);
    }
  }
  return profile[profile.length - 1][1];
}

function measureOutline({ mask, w, h, bbox }) {
  if (!bbox) throw new Error('Badge artwork has no visible pixels');
  const stride = w + 2;
  const rows = h + 2;
  const distance = new Float32Array(stride * rows);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) distance[(y + 1) * stride + x + 1] = Infinity;
    }
  }

  // Measure the inset from the closest transparent point, including holes.
  for (let y = 1; y <= h; y++) {
    for (let x = 1; x <= w; x++) {
      const i = y * stride + x;
      distance[i] = Math.min(distance[i], distance[i - 1] + 1, distance[i - stride] + 1,
        distance[i - stride - 1] + Math.SQRT2, distance[i - stride + 1] + Math.SQRT2);
    }
  }
  let maxInset = 0;
  let deepest = 0;
  for (let y = h; y >= 1; y--) {
    for (let x = w; x >= 1; x--) {
      const i = y * stride + x;
      const inset = Math.min(distance[i], distance[i + 1] + 1, distance[i + stride] + 1,
        distance[i + stride - 1] + Math.SQRT2, distance[i + stride + 1] + Math.SQRT2);
      distance[i] = inset;
      if (inset > maxInset) { maxInset = inset; deepest = i; }
    }
  }

  const { minX, minY, maxX, maxY } = bbox;
  const span = Math.max(maxX - minX, maxY - minY) + 1;
  const pixelSize = BADGE_SIZE / span;
  const centerX = 1 + (minX + maxX) / 2;
  const centerY = 1 + (minY + maxY) / 2;
  // Taper the profile over a smaller distance on thin silhouettes so their rear still has a recess.
  const pixelsPerMm = Math.min(span / DIAMETER_MM, (maxInset - 0.5) / 8);
  const mmSize = pixelSize * pixelsPerMm;
  return { distance, stride, rows, centerX, centerY, deepest, pixelSize, pixelsPerMm, mmSize };
}

function makeShell({ w, h, alpha, alphaThreshold }, outline) {
  const { distance, stride, rows, centerX, centerY, pixelSize, pixelsPerMm, mmSize } = outline;
  const positions = [];
  const uvs = [];
  const frontFaces = [];
  const backFaces = [];
  const frontPoints = new Int32Array(distance.length).fill(-1);
  const backPoints = new Int32Array(distance.length).fill(-1);
  const edgePoints = new Map();

  function addPoint(x, y, height) {
    const index = positions.length / 3;
    positions.push((x - centerX) * pixelSize, (centerY - y) * pixelSize, height * mmSize);
    uvs.push((x - 0.5) / w, 1 - (y - 0.5) / h);
    return index;
  }

  function addInside(i) {
    if (frontPoints[i] >= 0) return;
    const x = i % stride;
    const y = Math.floor(i / stride);
    const axis = distance[i - 1] + distance[i + 1] + distance[i - stride] + distance[i + stride];
    const corners = distance[i - stride - 1] + distance[i - stride + 1] +
      distance[i + stride - 1] + distance[i + stride + 1];
    const smoothed = (4 * distance[i] + 2 * axis + corners) / 16;
    const inset = Math.max(0.1, smoothed - 0.5) / pixelsPerMm;
    frontPoints[i] = addPoint(x, y, profileHeight(FRONT_PROFILE, FRONT_SLOPES, inset));
    backPoints[i] = addPoint(x, y, profileHeight(BACK_PROFILE, BACK_SLOPES, inset));
  }

  function edgePoint(a, b) {
    const key = Math.min(a, b) * distance.length + Math.max(a, b);
    if (edgePoints.has(key)) return edgePoints.get(key);
    const ax = a % stride, ay = Math.floor(a / stride);
    const bx = b % stride, by = Math.floor(b / stride);
    let t = 0.5;
    if (ax >= 1 && ax <= w && ay >= 1 && ay <= h && bx >= 1 && bx <= w && by >= 1 && by <= h) {
      const from = alpha[(ay - 1) * w + ax - 1];
      const to = alpha[(by - 1) * w + bx - 1];
      t = (alphaThreshold - 0.5 - from) / (to - from);
    }
    const x = THREE.MathUtils.lerp(ax, bx, t);
    const y = THREE.MathUtils.lerp(ay, by, t);
    const index = addPoint(x, y, FRONT_PROFILE[0][1]);
    edgePoints.set(key, index);
    return index;
  }

  const front = [];
  const back = [];
  function addTriangle(a, b, c) {
    if (!(distance[a] || distance[b] || distance[c])) return;
    front.length = 0;
    back.length = 0;
    let prev = c;
    for (const i of [a, b, c]) {
      if (Boolean(distance[i]) !== Boolean(distance[prev])) {
        const edge = edgePoint(i, prev);
        front.push(edge);
        back.push(edge);
      }
      if (distance[i]) {
        addInside(i);
        front.push(frontPoints[i]);
        back.push(backPoints[i]);
      }
      prev = i;
    }
    for (let i = 1; i < front.length - 1; i++) {
      frontFaces.push(front[0], front[i], front[i + 1]);
      backFaces.push(back[0], back[i + 1], back[i]);
    }
  }

  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < stride - 1; x++) {
      const tl = y * stride + x;
      const tr = tl + 1;
      const bl = tl + stride;
      const br = bl + 1;
      // Separate solid islands when they touch diagonally across transparent pixels.
      if (distance[tr] && distance[bl] && !distance[tl] && !distance[br]) {
        addTriangle(tl, bl, br);
        addTriangle(tl, br, tr);
      } else {
        addTriangle(tl, bl, tr);
        addTriangle(tr, bl, br);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(frontFaces.concat(backFaces));
  geometry.addGroup(0, frontFaces.length, 0);
  geometry.addGroup(frontFaces.length, backFaces.length, 1);
  geometry.computeVertexNormals();
  return geometry;
}

function fitPin(outline, size) {
  const { distance, stride, rows, centerX, centerY, deepest, pixelsPerMm } = outline;
  const minInset = BACK_PROFILE[BACK_PROFILE.length - 1][0] * pixelsPerMm;
  const candidates = [
    [Math.round(centerX), Math.round(centerY)],
    [deepest % stride, Math.floor(deepest / stride)]
  ];
  const step = Math.max(1, Math.floor(Math.max(stride, rows) / 65));
  for (let y = 1; y < rows - 1; y += step) {
    for (let x = 1; x < stride - 1; x += step) {
      if (distance[y * stride + x] >= minInset + 1) candidates.push([x, y]);
    }
  }
  const offset = ([x, y]) => (x - centerX) ** 2 + (y - centerY) ** 2;
  candidates.sort((a, b) => offset(a) - offset(b));

  for (const fraction of [1, 0.85, 0.7, 0.55, 0.4, 0.25]) {
    const scale = pixelsPerMm * fraction;
    const radius = size.x * scale / 2;
    const clearance = minInset + size.y * scale / 2 + 1;
    const samples = Math.max(1, Math.ceil(radius * 2));
    for (const [x, y] of candidates) {
      if (distance[y * stride + x] < clearance) continue;
      for (const angle of PIN_ANGLES) {
        const dx = Math.cos(angle);
        const dy = -Math.sin(angle);
        let fits = true;
        for (let i = 0; i <= samples; i++) {
          const delta = radius * (2 * i / samples - 1);
          const sx = Math.round(x + delta * dx);
          const sy = Math.round(y + delta * dy);
          if (sx < 0 || sx >= stride || sy < 0 || sy >= rows || distance[sy * stride + sx] < clearance) {
            fits = false;
            break;
          }
        }
        if (fits) return { x, y, angle, scale: scale * outline.pixelSize };
      }
    }
  }
  return null;
}

export async function makeBadgeModel(info, texture) {
  const outline = measureOutline(info);
  const model = new THREE.Group();
  const shell = new THREE.Mesh(makeShell(info, outline), [
    new THREE.MeshBasicMaterial({ map: texture, alphaTest: 0.02, toneMapped: false }),
    new THREE.MeshStandardMaterial({ color: 0xcbd3da, metalness: 0.68, roughness: 0.34 })
  ]);
  shell.name = 'badge-shell';
  model.add(shell);

  const reference = await loadPin();
  if (reference) {
    const fit = fitPin(outline, reference.size);
    if (fit) {
      const pin = new THREE.Mesh(reference.geometry.clone(), new THREE.MeshStandardMaterial({
        color: 0x82909e, metalness: 0.76, roughness: 0.28, side: THREE.DoubleSide
      }));
      pin.name = 'badge-pin';
      pin.rotation.z = fit.angle;
      pin.scale.setScalar(fit.scale);
      pin.position.set(
        (fit.x - outline.centerX) * outline.pixelSize,
        (outline.centerY - fit.y) * outline.pixelSize,
        BACK_CENTER_Z * outline.mmSize + reference.backOffset * fit.scale
      );
      model.add(pin);
    }
  }
  return model;
}
