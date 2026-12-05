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

// Extract the largest opaque contour from the alpha mask.
function traceMask(mask, w, h) {
  const values = new Float32Array(w * h);
  for (let i = 0; i < values.length; i++) values[i] = mask[i] ? 1 : 0;
  const polygons = makeContours().size([w, h]).thresholds([0.5])(values);
  if (!polygons || !polygons.length || !polygons[0].coordinates.length) return null;
  let best = null, bestArea = 0;
  for (const poly of polygons[0].coordinates) {
    const ring = poly[0];
    if (!ring || ring.length < 4) continue;
    let area = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    area = Math.abs(area / 2);
    if (area > bestArea) { best = ring; bestArea = area; }
  }
  if (!best || bestArea < 4) return null;
  const simplified = [];
  for (const p of best) {
    const last = simplified[simplified.length - 1];
    if (!last || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) >= 0.8) simplified.push(p);
  }
  if (simplified.length < 3) return null;
  return simplified;
}

function makeContourShape(points, scale = 1) {
  if (!points || points.length < 3) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const shape = new THREE.Shape();
  points.forEach((p, i) => {
    const x = ((p[0] - cx) / span) * scale;
    const y = (-(p[1] - cy) / span) * scale;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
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

function makeBackTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 230, 16, 256, 256, 255);
  g.addColorStop(0, '#687580');
  g.addColorStop(0.34, '#87939d');
  g.addColorStop(0.68, '#b9c2ca');
  g.addColorStop(0.88, '#d7dee4');
  g.addColorStop(1, '#8b96a1');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const ring = x.createRadialGradient(256, 256, 196, 256, 256, 250);
  ring.addColorStop(0, 'rgba(255,255,255,0)');
  ring.addColorStop(.72, 'rgba(255,255,255,0)');
  ring.addColorStop(.9, 'rgba(255,255,255,.34)');
  ring.addColorStop(1, 'rgba(35,45,55,.2)');
  x.fillStyle = ring; x.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDishGeometry(shape, rimZ, depression) {
  const pts = shape.getPoints(64);
  if (pts.length > 1 && pts[0].distanceTo(pts[pts.length - 1]) < 0.00001) pts.pop();
  const rings = [0.22, 0.45, 0.68, 0.86, 1];
  const n = pts.length;
  const positions = [0, 0, rimZ + depression];
  for (const s of rings) {
    for (const p of pts) {
      positions.push(p.x * s, p.y * s, rimZ + depression * (1 - s * s));
    }
  }
  const indices = [];
  for (let i = 0; i < n; i++) indices.push(0, 1 + i, 1 + (i + 1) % n);
  for (let r = 0; r < rings.length - 1; r++) {
    const a = 1 + r * n, b = a + n;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      indices.push(a + i, b + i, a + j, a + j, b + i, b + j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length / 3; i++) {
    uvs[i * 2] = positions[i * 3] + 0.5;
    uvs[i * 2 + 1] = positions[i * 3 + 1] + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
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
    const contour = info.hasAlpha ? traceMask(info.mask, info.w, info.h) : null;
    const aspect = img.naturalWidth / img.naturalHeight;
    const shape = contour ? makeContourShape(contour, 0.94) : makeFallbackShape(aspect, 0.94);
    if (!shape) return;

    const old = bodyGroup;
    bodyGroup = new THREE.Group();
    const depth = isStandee ? 0.0325 : 0.065;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.018,
      bevelThickness: 0.014,
      curveSegments: 16
    });
    geo.center();
    const hiddenFace = new THREE.MeshBasicMaterial({ visible: false });
    const body = new THREE.Mesh(geo, isStandee ? [acrylic, acrylicSide] : [hiddenFace, sideMetal]);
    bodyGroup.add(body);

    const frontShape = contour ? makeContourShape(contour, 0.915) : makeFallbackShape(aspect, 0.915);
    const frontGeo = new THREE.ShapeGeometry(frontShape, 24);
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
    front.position.z = depth / 2 + 0.0165;
    bodyGroup.add(front);
    if (!isStandee) {
      const backShape = contour ? makeContourShape(contour, 0.955) : makeFallbackShape(aspect, 0.955);
      const dishMat = new THREE.MeshStandardMaterial({ map: makeBackTexture(), metalness: 0.62, roughness: 0.3, side: THREE.DoubleSide });
      const back = new THREE.Mesh(makeDishGeometry(backShape, -depth / 2 - 0.004, depth * 0.42), dishMat);
      bodyGroup.add(back);
      const frontPlate = new THREE.Mesh(new THREE.ShapeGeometry(frontShape, 24), metal);
      frontPlate.position.z = depth / 2 + 0.004;
      bodyGroup.add(frontPlate);
    }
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
      back.position.z = -(depth / 2 + 0.0165);
      bodyGroup.add(back);
    }
    currentTexture = texture;

    if (!isStandee && !loadedPin) loadedPin = await loadPinGeometry();
    if (!isStandee && loadedPin) {
      const pinGeo = loadedPin.clone();
      pinGeo.computeBoundingBox();
      const size = pinGeo.boundingBox.getSize(new THREE.Vector3());
      const pin = new THREE.Mesh(pinGeo, pinMetal.clone());
      const pinScale = Math.min(0.62 / Math.max(size.x, 0.001), 0.32 / Math.max(size.y, 0.001));
      pin.scale.setScalar(pinScale);
      pin.rotation.x = -Math.PI / 2;
      pin.position.set(0, 0, -depth / 2 - 0.02);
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







