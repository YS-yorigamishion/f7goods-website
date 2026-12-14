import * as THREE from '/js/vendor/three.module.min.js';
import { contours as makeContours } from '/js/vendor/d3-contour.js';
import { makeBadgeModel } from '/js/badge-model.js?v=2';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function sampleMask(img, maxSide, minSide, alphaThreshold = 32) {
  const aspect = img.naturalWidth / img.naturalHeight;
  let w, h;
  if (aspect >= 1) { w = maxSide; h = Math.max(minSide, Math.round(maxSide / aspect)); }
  else { h = maxSide; w = Math.max(minSide, Math.round(maxSide * aspect)); }
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  const mask = new Uint8Array(w * h);
  let transparent = 0;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const a = data[i * 4 + 3];
      alpha[i] = a;
      if (a < alphaThreshold) { transparent++; continue; }
      mask[i] = 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return {
    w, h, alpha, alphaThreshold, mask,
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

function makeStandee(info, image, texture) {
  const model = new THREE.Group();
  const contours = info.hasAlpha ? traceMask(info.mask, info.w, info.h) : [];
  const aspect = image.naturalWidth / image.naturalHeight;
  const shapes = contours.length ? makeContourShapes(contours, 0.94) : [makeFallbackShape(aspect, 0.94)];
  const body = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.0325, bevelEnabled: true, bevelSegments: 2,
    bevelSize: 0.018, bevelThickness: 0.014, curveSegments: 16
  });
  body.center();
  body.computeBoundingBox();
  const bounds = body.boundingBox;
  const size = bounds.getSize(new THREE.Vector3());
  model.add(new THREE.Mesh(body, [
    new THREE.MeshBasicMaterial({
      color: 0xeafcff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false
    }),
    new THREE.MeshBasicMaterial({
      color: 0xbdeef6, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false
    })
  ]));

  const faceShapes = contours.length ? makeContourShapes(contours, 0.915) : [makeFallbackShape(aspect, 0.915)];
  const face = new THREE.ShapeGeometry(faceShapes, 24);
  face.computeBoundingBox();
  const faceSize = face.boundingBox.getSize(new THREE.Vector3());
  const { position, uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i,
      (position.getX(i) - face.boundingBox.min.x) / Math.max(0.0001, faceSize.x),
      (position.getY(i) - face.boundingBox.min.y) / Math.max(0.0001, faceSize.y)
    );
  }
  const front = new THREE.Mesh(face, new THREE.MeshBasicMaterial({
    map: texture, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  }));
  front.position.z = bounds.max.z + 0.004;
  model.add(front);

  const backTexture = texture.clone();
  backTexture.wrapS = THREE.RepeatWrapping;
  backTexture.repeat.x = -1;
  backTexture.offset.x = 1;
  backTexture.needsUpdate = true;
  const back = new THREE.Mesh(face.clone(), new THREE.MeshBasicMaterial({
    map: backTexture, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false
  }));
  back.rotation.y = Math.PI;
  back.position.z = bounds.min.z - 0.004;
  model.add(back);

  const baseHeight = 0.06;
  const baseTop = new THREE.MeshBasicMaterial({
    color: 0xeafcff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), [
    new THREE.MeshBasicMaterial({
      color: 0xbdeef6, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false
    }),
    baseTop,
    baseTop
  ]);
  base.scale.set(Math.max(0.38, size.x * 0.58), baseHeight, Math.max(0.18, size.z * 0.55));
  base.position.set(0, bounds.min.y - baseHeight / 2 - 0.012, 0);
  model.add(base);
  return model;
}

function disposeModel(model) {
  const materials = new Set();
  model.traverse(child => {
    child.geometry?.dispose();
    if (child.material) {
      for (const material of [].concat(child.material)) materials.add(material);
    }
  });
  for (const material of materials) {
    material.map?.dispose();
    material.dispose();
  }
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

  let bodyGroup = null;
  let currentSrc = '';
  let imageRequest = 0;
  let disposed = false;
  let targetX = 0.1, targetY = -0.22;
  let currentX = targetX, currentY = targetY;
  let dragStart = null;
  let animationFrame = 0;

  function requestRender() {
    if (!disposed && !animationFrame) animationFrame = requestAnimationFrame(render);
  }

  function render() {
    animationFrame = 0;
    const moving = Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001;
    currentX = moving ? currentX + (targetX - currentX) * 0.14 : targetX;
    currentY = moving ? currentY + (targetY - currentY) * 0.14 : targetY;
    root.rotation.set(currentX, currentY, 0);
    renderer.render(scene, camera);
    if (moving) requestRender();
  }

  function resize() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 3.35 / Math.min(1, camera.aspect / 0.65);
    camera.updateProjectionMatrix();
    requestRender();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  async function updateImage(src) {
    if (!src || disposed) return;
    const request = ++imageRequest;
    if (src === currentSrc) return;
    const image = await loadImage(src);
    if (request !== imageRequest || disposed) return;

    const info = isStandee ? sampleMask(image, 180, 24) : sampleMask(image, 240, 1, 64);
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    texture.needsUpdate = true;

    let next;
    try {
      next = isStandee ? makeStandee(info, image, texture) : await makeBadgeModel(info, texture);
    } catch (error) {
      texture.dispose();
      throw error;
    }
    if (request !== imageRequest || disposed) {
      disposeModel(next);
      return;
    }
    if (bodyGroup) {
      root.remove(bodyGroup);
      disposeModel(bodyGroup);
    }
    bodyGroup = next;
    currentSrc = src;
    root.add(bodyGroup);
    requestRender();
  }

  const dom = renderer.domElement;
  dom.style.touchAction = 'none';
  dom.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragStart = { x: e.clientX, y: e.clientY, rx: targetX, ry: targetY };
    dom.setPointerCapture(e.pointerId);
  });
  dom.addEventListener('pointermove', (e) => {
    if (!dragStart) return;
    targetY = dragStart.ry + (e.clientX - dragStart.x) * 0.012;
    targetX = Math.max(-0.9, Math.min(0.9, dragStart.rx + (e.clientY - dragStart.y) * 0.008));
    requestRender();
  });
  const endDrag = () => { dragStart = null; };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);

  const viewer = {
    mode: isStandee ? 'standee' : 'badge',
    async setImage(src) {
      try { await updateImage(src); }
      catch (error) { console.warn('3D preview image failed', error); }
    },
    flip() {
      targetY += Math.PI;
      requestRender();
    },
    reset() {
      targetX = 0.1;
      targetY = -0.22;
      requestRender();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      disposeModel(root);
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
  try {
    await updateImage(options.image);
  } catch (error) {
    viewer.dispose();
    throw error;
  }
  return viewer;
}
