import * as THREE from '/js/vendor/three.module.min.js';
import { OBJLoader } from '/js/vendor/OBJLoader.js';
import { contours as makeContours } from '/js/vendor/d3-contour.js';

const PIN_MODEL_URL = '/models/pin-button-001.obj';
let pinPromise = null;

function loadPinGeometry() {
  if (pinPromise) return pinPromise;
  pinPromise = new Promise((resolve) => {
    new OBJLoader().load(PIN_MODEL_URL, (root) => {
      const meshes = [];
      root.traverse((obj) => { if (obj.isMesh && obj.geometry) meshes.push(obj); });
      let mesh = meshes.find((obj) => /(^|_)pin($|_)/i.test(obj.name || '')) || null;
      if (!mesh) {
        let best = Infinity;
        meshes.forEach((obj) => {
          const g = obj.geometry;
          g.computeBoundingBox();
          const s = g.boundingBox.getSize(new THREE.Vector3());
          // The pin is the thin, wide plate; the badge body is almost square.
          const score = s.y / Math.max(s.x, s.z, 0.0001);
          if (score < best) { best = score; mesh = obj; }
        });
      }
      if (!mesh || !mesh.geometry) { resolve(null); return; }
      const geo = mesh.geometry.clone();
      geo.computeBoundingBox();
      const box = geo.boundingBox;
      const center = box.getCenter(new THREE.Vector3());
      geo.translate(-center.x, -center.y, -center.z);
      geo.computeBoundingBox();
      resolve(geo);
    }, undefined, () => resolve(null));
  });
  return pinPromise;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function loadTexture(src, renderer) {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      resolve(tex);
    }, undefined, reject);
  });
}

function sampleMask(img, maxSide = 180) {
  const aspect = img.naturalWidth / img.naturalHeight;
  let w, h;
  if (aspect >= 1) { w = maxSide; h = Math.max(24, Math.round(maxSide / aspect)); }
  else { h = maxSide; w = Math.max(24, Math.round(maxSide * aspect)); }
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  let transparent = 0;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const a = data[i * 4 + 3];
      if (a < 32) { transparent++; continue; }
      mask[i] = 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return {
    w, h, mask, transparent,
    hasAlpha: transparent > Math.max(12, w * h * 0.004),
    bbox: maxX >= 0 ? { minX, minY, maxX, maxY } : null
  };
}

// Extract every opaque contour and its holes. The old implementation kept
// only the largest ring, which silently removed detached decorations and
// text cutouts from the author's image.
function traceMask(mask, w, h) {
  const values = new Float32Array(w * h);
  for (let i = 0; i < values.length; i++) values[i] = mask[i] ? 1 : 0;
  const polygons = makeContours().size([w, h]).thresholds([0.5])(values);
  if (!polygons || !polygons.length || !polygons[0].coordinates.length) return [];
  const simplify = (ring) => {
    if (!ring || ring.length < 4) return null;
    const out = [];
    for (const p of ring) {
      const last = out[out.length - 1];
      if (!last || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 0.8) out.push(p);
    }
    return out.length >= 3 ? out : null;
  };
  const area = (ring) => {
    let value = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      value += a[0] * b[1] - b[0] * a[1];
    }
    return Math.abs(value / 2);
  };
  const result = [];
  for (const poly of polygons[0].coordinates) {
    const outer = simplify(poly[0]);
    if (!outer || area(outer) < 3) continue;
    const holes = (poly.slice(1) || []).map(simplify).filter(Boolean);
    result.push({ outer, holes });
  }
  return result;
}

// Build one or more THREE shapes while preserving their relative positions.
// Holes become Shape.holes and disconnected pieces become separate shapes.
function makeContourShapes(contours, scale = 1) {
  if (!contours || !contours.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const { outer } of contours) {
    for (const p of outer) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    }
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const makePath = (ring, ShapeType = THREE.Path) => {
    const path = new ShapeType();
    ring.forEach((p, i) => {
      const x = ((p[0] - cx) / span) * scale;
      const y = (-(p[1] - cy) / span) * scale;
      if (i === 0) path.moveTo(x, y); else path.lineTo(x, y);
    });
    path.closePath();
    return path;
  };
  const shapes = [];
  for (const { outer, holes } of contours) {
    const shape = makePath(outer, THREE.Shape);
    for (const hole of holes) shape.holes.push(makePath(hole));
    shapes.push(shape);
  }
  return shapes.length ? shapes : null;
}

// A raised back rim around a recessed center panel. The rim is a ring (outer
// silhouette with an inset hole), so the middle of the badge reads as a dish
// without deforming the front artwork or the metal edge.
function makeBackRimShapes(contours, aspect, scale = 0.94, inset = 0.82) {
  const shapes = [];
  if (contours && contours.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const { outer } of contours) {
      for (const p of outer) {
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
        minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      }
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    for (const { outer } of contours) {
      const points = outer.map((p) => [
        ((p[0] - cx) / span) * scale,
        (-(p[1] - cy) / span) * scale
      ]);
      let ox = Infinity, oy = Infinity, ex = -Infinity, ey = -Infinity;
      for (const [x, y] of points) {
        ox = Math.min(ox, x); oy = Math.min(oy, y);
        ex = Math.max(ex, x); ey = Math.max(ey, y);
      }
      const ccx = (ox + ex) / 2, ccy = (oy + ey) / 2;
      const shape = new THREE.Shape();
      points.forEach(([x, y], i) => { if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y); });
      shape.closePath();
      const hole = new THREE.Path();
      points.forEach(([x, y], i) => {
        const hx = ccx + (x - ccx) * inset;
        const hy = ccy + (y - ccy) * inset;
        if (i === 0) hole.moveTo(hx, hy); else hole.lineTo(hx, hy);
      });
      hole.closePath();
      shape.holes.push(hole);
      shapes.push(shape);
    }
    return shapes;
  }
  const shape = makeFallbackShape(aspect, scale);
  const hole = new THREE.Path();
  const halfW = aspect >= 1 ? scale / 2 : (scale * aspect) / 2;
  const halfH = aspect >= 1 ? scale / aspect / 2 : scale / 2;
  const hw = halfW * inset, hh = halfH * inset;
  hole.moveTo(-hw, -hh); hole.lineTo(hw, -hh);
  hole.lineTo(hw, hh); hole.lineTo(-hw, hh); hole.closePath();
  shape.holes.push(hole);
  return [shape];
}

// A smooth concave back surface made from concentric rings. Unlike a flat
// plate plus vertical wall, the depth follows a curved profile so the badge
// reads as a stamped dish from any angle. Each silhouette component gets its
// own dish; shapes with holes keep the flat recess fallback.
function makeDishedBackGeometry(contours, aspect, scale = 0.94, levels = 12, depth = 0.004) {
  const positions = [];
  const indices = [];
  const addDish = (points) => {
    let cx = 0, cy = 0;
    for (const [x, y] of points) { cx += x; cy += y; }
    cx /= points.length; cy /= points.length;
    const count = points.length;
    let previousStart = -1;
    for (let level = 0; level < levels; level++) {
      const t = level / (levels - 1);
      const scaleAt = 1 - Math.pow(t, 0.9) * 0.94;
      const z = depth * Math.sin(t * Math.PI / 2);
      const start = positions.length / 3;
      for (const [x, y] of points) {
        positions.push(cx + (x - cx) * scaleAt, cy + (y - cy) * scaleAt, z);
      }
      if (previousStart >= 0) {
        for (let j = 0; j < count; j++) {
          const jn = (j + 1) % count;
          const a = previousStart + j, b = previousStart + jn;
          const c = start + j, d = start + jn;
          indices.push(a, b, c, b, d, c);
        }
      }
      previousStart = start;
    }
    const center = positions.length / 3;
    positions.push(cx, cy, depth);
    for (let j = 0; j < count; j++) {
      indices.push(previousStart + j, previousStart + (j + 1) % count, center);
    }
  };
  if (contours && contours.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const { outer } of contours) {
      for (const p of outer) {
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
        minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      }
    }
    const span = Math.max(maxX - minX, maxY - minY) || 1;
    const gx = (minX + maxX) / 2, gy = (minY + maxY) / 2;
    for (const { outer } of contours) {
      addDish(outer.map((p) => [
        ((p[0] - gx) / span) * scale,
        (-(p[1] - gy) / span) * scale
      ]));
    }
  } else {
    const halfW = aspect >= 1 ? scale / 2 : (scale * aspect) / 2;
    const halfH = aspect >= 1 ? scale / aspect / 2 : scale / 2;
    addDish([[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH]]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeFallbackShape(aspect, scale = 1) {
  const w = aspect >= 1 ? scale : scale * aspect;
  const h = aspect >= 1 ? scale / aspect : scale;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.closePath();
  return shape;
}

function disposeObject(obj) {
  if (!obj) return;
  obj.traverse?.((child) => {
    if (child.geometry) child.geometry.dispose?.();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => { if (m.map) m.map.dispose?.(); });
    }
  });
}

export async function mount(container, options = {}) {
  if (!container) return null;
  const isStandee = options.mode === 'standee';
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'wd-badge3d-canvas';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  camera.position.set(0, 0, 3.35);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8a82, 2.2));
  const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(-2.4, 3.2, 4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe9f3, 1.6); fill.position.set(3, -1, 2.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfff2df, 2.0); rim.position.set(1, -2, -3); scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  const metal = new THREE.MeshStandardMaterial({ color: 0xcbd3da, metalness: 0.82, roughness: 0.28 });
  const sideMetal = new THREE.MeshStandardMaterial({ color: 0x9da8b2, metalness: 0.9, roughness: 0.34 });
  const pinMetal = new THREE.MeshStandardMaterial({ color: 0xc7d0d8, metalness: 0.92, roughness: 0.28, side: THREE.DoubleSide });
  const acrylic = new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const acrylicSide = new THREE.MeshBasicMaterial({ color: 0xbdeef6, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

  let bodyGroup = null;
  let currentSrc = '';
  let currentTexture = null;
  let disposed = false;
  let targetX = 0.1, targetY = -0.22;
  let currentX = targetX, currentY = targetY;
  let dragging = false;
  let dragStart = null;
  let animationFrame = 0;
  let loadedPin = null;

  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const animate = () => {
    if (disposed) return;
    currentX += (targetX - currentX) * 0.14;
    currentY += (targetY - currentY) * 0.14;
    root.rotation.set(currentX, currentY, 0);
    renderer.render(scene, camera);
    animationFrame = requestAnimationFrame(animate);
  };
  animationFrame = requestAnimationFrame(animate);

  const makeBody = async (src) => {
    if (!src || src === currentSrc) return;
    currentSrc = src;
    const img = await loadImage(src);
    const info = sampleMask(img);
    const contours = info.hasAlpha ? traceMask(info.mask, info.w, info.h) : [];
    const aspect = img.naturalWidth / img.naturalHeight;
    const shapes = contours.length ? makeContourShapes(contours, 0.94) : [makeFallbackShape(aspect, 0.94)];
    if (!shapes || !shapes.length) return;

    const old = bodyGroup;
    bodyGroup = new THREE.Group();
    const depth = isStandee ? 0.0325 : 0.04333;
    const geo = new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: isStandee ? 0.018 : 0.022,
      bevelThickness: isStandee ? 0.014 : 0.019,
      curveSegments: 16
    });
    geo.center();
    geo.computeBoundingBox();
    const bodyBounds = geo.boundingBox;
    const frontPlaneZ = bodyBounds.max.z + 0.004;
    const backPlaneZ = bodyBounds.min.z - 0.004;
    const recessZ = bodyBounds.min.z - 0.0005;
    const body = new THREE.Mesh(geo, isStandee ? [acrylic, acrylicSide] : [metal, sideMetal]);
    bodyGroup.add(body);

    const frontShapes = contours.length ? makeContourShapes(contours, 0.915) : [makeFallbackShape(aspect, 0.915)];
    const frontGeo = new THREE.ShapeGeometry(frontShapes, 24);
    const pos = frontGeo.attributes.position;
    const uv = frontGeo.attributes.uv;
    let ux0 = Infinity, uy0 = Infinity, ux1 = -Infinity, uy1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), py = pos.getY(i);
      if (px < ux0) ux0 = px; if (px > ux1) ux1 = px;
      if (py < uy0) uy0 = py; if (py > uy1) uy1 = py;
    }
    const uw = Math.max(0.0001, ux1 - ux0), uh = Math.max(0.0001, uy1 - uy0);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (pos.getX(i) - ux0) / uw, (pos.getY(i) - uy0) / uh);
    }
    uv.needsUpdate = true;
    const texture = await loadTexture(src, renderer);
    const frontMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const front = new THREE.Mesh(frontGeo, frontMat);
    front.position.z = frontPlaneZ;
    bodyGroup.add(front);
    if (isStandee) {
      const backTex = texture.clone();
      backTex.needsUpdate = true;
      backTex.wrapS = THREE.RepeatWrapping;
      backTex.repeat.x = -1;
      backTex.offset.x = 1;
      const back = new THREE.Mesh(frontGeo.clone(), new THREE.MeshBasicMaterial({
        map: backTex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false
      }));
      back.rotation.y = Math.PI;
      back.position.z = backPlaneZ;
      bodyGroup.add(back);
    }
    currentTexture = texture;

    if (isStandee) {
      const bounds = geo.boundingBox || new THREE.Box3().setFromObject(body);
      const size = bounds.getSize(new THREE.Vector3());
      const baseHeight = 0.06;
      const baseGeo = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false);
      const baseSideMat = new THREE.MeshBasicMaterial({ color: 0xbdeef6, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
      const baseTopMat = new THREE.MeshBasicMaterial({ color: 0xeafcff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
      const base = new THREE.Mesh(baseGeo, [baseSideMat, baseTopMat, baseTopMat]);
      base.scale.set(Math.max(0.38, size.x * 0.58), baseHeight, Math.max(0.18, size.z * 0.55));
      base.position.set(0, bounds.min.y - baseHeight / 2 - 0.012, 0);
      bodyGroup.add(base);
    }

    if (!isStandee) {
      const backMetal = new THREE.MeshStandardMaterial({
        color: 0xcbd3da, metalness: 0.82, roughness: 0.28, side: THREE.DoubleSide
      });
      const rimShapes = makeBackRimShapes(contours, aspect, 0.94, 0.82);
      const rimDepth = 0.009;
      const rimZ = bodyBounds.min.z - rimDepth;
      if (rimShapes && rimShapes.length) {
        const rim = new THREE.Mesh(
          new THREE.ExtrudeGeometry(rimShapes, {
            depth: rimDepth, bevelEnabled: true, bevelSize: 0.0008,
            bevelThickness: 0.0008, bevelSegments: 2, curveSegments: 16
          }),
          [backMetal, sideMetal]
        );
        rim.position.z = rimZ;
        bodyGroup.add(rim);
      }
      const canDish = !contours.some(item => item.holes.length);
      if (canDish) {
        const dish = new THREE.Mesh(
          makeDishedBackGeometry(contours, aspect, 0.94, 14, 0.0085),
          backMetal
        );
        dish.position.z = rimZ;
        bodyGroup.add(dish);
      } else {
        const backPlate = new THREE.Mesh(frontGeo.clone(), backMetal);
        backPlate.rotation.y = Math.PI;
        backPlate.position.z = recessZ;
        bodyGroup.add(backPlate);
      }
    }

    if (!isStandee && !loadedPin) loadedPin = await loadPinGeometry();
    if (!isStandee && loadedPin) {
      const pinGeo = loadedPin.clone();
      pinGeo.computeBoundingBox();
      const size = pinGeo.boundingBox.getSize(new THREE.Vector3());
      const pin = new THREE.Mesh(pinGeo, pinMetal.clone());
      // Match the supplied pin-button reference: the pin spans roughly 3/4
      // of the button width and sits just behind the recessed back plate.
      const pinScale = Math.min(0.72 / Math.max(size.x, 0.001), 0.34 / Math.max(size.y, 0.001));
      pin.scale.setScalar(pinScale);
      pin.rotation.x = -Math.PI / 2;
      pin.position.set(0, 0, recessZ - 0.023);
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 32), metal.clone());
      mount.rotation.x = Math.PI / 2;
      mount.position.set(0, 0, recessZ - 0.006);
      bodyGroup.add(mount);
      bodyGroup.add(pin);
    }

    root.add(bodyGroup);
    if (old) {
      root.remove(old);
      disposeObject(old);
    }
    if (currentTexture && currentTexture !== texture) currentTexture.dispose?.();
  };

  // The model's pin is shared/cached; clone geometry before putting it in a disposed group.
  // loadPinGeometry returns a cached geometry, so this display object is disposable.
  const setImage = async (src) => {
    try { await makeBody(src); } catch (err) {
      console.warn('badge 3D image failed', err);
    }
  };

  const dom = renderer.domElement;
  dom.style.touchAction = 'none';
  dom.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    dragStart = { x: e.clientX, y: e.clientY, rx: targetX, ry: targetY };
    dom.setPointerCapture(e.pointerId);
  });
  dom.addEventListener('pointermove', (e) => {
    if (!dragging || !dragStart) return;
    targetY = dragStart.ry + (e.clientX - dragStart.x) * 0.012;
    targetX = Math.max(-0.9, Math.min(0.9, dragStart.rx + (e.clientY - dragStart.y) * 0.008));
  });
  const endDrag = () => { dragging = false; dragStart = null; };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);

  const viewer = {
    mode: isStandee ? 'standee' : 'badge',
    setImage,
    flip() { targetY += Math.PI; },
    reset() { targetX = 0.1; targetY = -0.22; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      ro.disconnect();
      disposeObject(root);
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
  await setImage(options.image || '');
  return viewer;
}
