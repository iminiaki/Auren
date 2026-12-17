"use client";

import * as React from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------------------------------------
 * Procedural textures. Everything is drawn on canvases so the coin needs no image assets:
 * one drawing routine produces the colour, height (→ normal) and roughness maps of the face.
 * ---------------------------------------------------------------------------------------------- */

const TEX = 1024;
const R = TEX / 2;
const RING_TEXT = "BITCOIN • PEER TO PEER • DIGITAL GOLD • 21M • ";

type Palette = {
  rim: string;
  field: string;
  beads: string;
  text: string;
  line: string;
  symbol: string;
};

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** The ₿ glyph drawn as a path (unit height ≈ 1, centred, tilted like the official mark). */
function drawBitcoinGlyph(ctx: CanvasRenderingContext2D, size: number) {
  ctx.save();
  ctx.translate(R, R);
  ctx.rotate(0.245);
  ctx.scale(size, size);
  ctx.beginPath();
  // Outer B
  ctx.moveTo(-0.38, -0.5);
  ctx.lineTo(0.08, -0.5);
  ctx.bezierCurveTo(0.34, -0.5, 0.34, -0.02, 0.14, -0.02);
  ctx.bezierCurveTo(0.42, 0.02, 0.42, 0.5, 0.12, 0.5);
  ctx.lineTo(-0.38, 0.5);
  ctx.lineTo(-0.38, 0.4);
  ctx.lineTo(-0.3, 0.4);
  ctx.lineTo(-0.3, -0.4);
  ctx.lineTo(-0.38, -0.4);
  ctx.closePath();
  // Counters (holes)
  ctx.moveTo(-0.13, -0.34);
  ctx.lineTo(0.02, -0.34);
  ctx.bezierCurveTo(0.14, -0.34, 0.14, -0.11, 0.02, -0.11);
  ctx.lineTo(-0.13, -0.11);
  ctx.closePath();
  ctx.moveTo(-0.13, 0.05);
  ctx.lineTo(0.04, 0.05);
  ctx.bezierCurveTo(0.2, 0.05, 0.2, 0.34, 0.04, 0.34);
  ctx.lineTo(-0.13, 0.34);
  ctx.closePath();
  ctx.fill("evenodd");
  // The two strokes through the top and bottom
  for (const x of [-0.2, -0.02]) {
    ctx.fillRect(x, -0.66, 0.085, 0.17);
    ctx.fillRect(x, 0.49, 0.085, 0.17);
  }
  ctx.restore();
}

function drawFace(ctx: CanvasRenderingContext2D, p: Palette) {
  ctx.clearRect(0, 0, TEX, TEX);
  ctx.fillStyle = p.rim;
  ctx.fillRect(0, 0, TEX, TEX);

  ctx.fillStyle = p.field;
  ctx.beginPath();
  ctx.arc(R, R, R * 0.905, 0, Math.PI * 2);
  ctx.fill();

  // Beaded border
  ctx.fillStyle = p.beads;
  const beads = 140;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(R + Math.cos(a) * R * 0.868, R + Math.sin(a) * R * 0.868, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ring legend
  ctx.fillStyle = p.text;
  ctx.font = '700 50px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const chars = [...RING_TEXT];
  chars.forEach((ch, i) => {
    const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(R + Math.cos(a) * R * 0.765, R + Math.sin(a) * R * 0.765);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });

  // Inner ring
  ctx.strokeStyle = p.line;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(R, R, R * 0.665, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = p.symbol;
  drawBitcoinGlyph(ctx, R * 0.78);
}

/** Separable box blur on a single-channel buffer, softening relief edges into bevels. */
function blur(src: Float32Array, w: number, h: number, radius: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const span = radius * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -radius; x <= radius; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / span;
      const add = Math.min(w - 1, x + radius + 1);
      const sub = Math.max(0, x - radius);
      acc += src[y * w + add] - src[y * w + sub];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -radius; y <= radius; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / span;
      const add = Math.min(h - 1, y + radius + 1);
      const sub = Math.max(0, y - radius);
      acc += tmp[add * w + x] - tmp[sub * w + x];
    }
  }
  return out;
}

/** Converts a grayscale height canvas into a tangent-space normal map. */
function heightToNormal(heightCanvas: HTMLCanvasElement, strength: number) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  let hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) hgt[i] = src[i * 4] / 255;
  hgt = blur(blur(hgt, w, h, 2), w, h, 1);

  const out = canvas(w, h);
  const octx = out.getContext("2d")!;
  const img = octx.createImageData(w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = hgt[y * w + Math.max(0, x - 1)];
      const r = hgt[y * w + Math.min(w - 1, x + 1)];
      const t = hgt[Math.max(0, y - 1) * w + x];
      const b = hgt[Math.min(h - 1, y + 1) * w + x];
      // Canvas rows grow downwards while texture v grows upwards (flipY), hence the sign on ny.
      let nx = -(r - l) * strength;
      let ny = (b - t) * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      d[i] = (nx * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * 0.5 + 0.5) * 255;
      d[i + 2] = (nz * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function makeFaceTextures(maxAnisotropy: number) {
  const color = canvas(TEX, TEX);
  const cctx = color.getContext("2d")!;
  drawFace(cctx, {
    rim: "#f7c25e",
    field: "#e8871e",
    beads: "#ffd27c",
    text: "#ffd27c",
    line: "#f5b748",
    symbol: "#ffe199",
  });
  // A soft sheen across the field so the albedo is not perfectly flat.
  const sheen = cctx.createRadialGradient(R * 0.7, R * 0.6, 0, R, R, R);
  sheen.addColorStop(0, "rgba(255,220,140,0.22)");
  sheen.addColorStop(1, "rgba(120,50,0,0.12)");
  cctx.fillStyle = sheen;
  cctx.fillRect(0, 0, TEX, TEX);

  const height = canvas(TEX, TEX);
  drawFace(height.getContext("2d")!, {
    rim: "#e0e0e0",
    field: "#5a5a5a",
    beads: "#d0d0d0",
    text: "#c4c4c4",
    line: "#b0b0b0",
    symbol: "#f2f2f2",
  });
  const normal = heightToNormal(height, 7);

  const rough = canvas(TEX, TEX);
  const rctx = rough.getContext("2d")!;
  drawFace(rctx, {
    rim: "#3a3a3a",
    field: "#7a7a7a",
    beads: "#303030",
    text: "#383838",
    line: "#383838",
    symbol: "#4a4a4a",
  });
  // Fine concentric "brushed" lines in the field.
  rctx.globalCompositeOperation = "source-atop";
  for (let r = 6; r < R * 0.66; r += 3) {
    rctx.strokeStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${0.04 + Math.random() * 0.06})`;
    rctx.lineWidth = 1.5;
    rctx.beginPath();
    rctx.arc(R, R, r, 0, Math.PI * 2);
    rctx.stroke();
  }

  const mk = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAnisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  };
  return { map: mk(color, true), normalMap: mk(normal, false), roughnessMap: mk(rough, false) };
}

/** Reeded edge: a tiling normal map of vertical grooves. */
function makeReedTexture(maxAnisotropy: number) {
  const w = 64;
  const h = 4;
  const c = canvas(w, h);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let x = 0; x < w; x++) {
    const nx = -Math.cos((x / w) * Math.PI * 2) * 0.75;
    const len = Math.hypot(nx, 1);
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      img.data[i] = (nx / len) * 127.5 + 127.5;
      img.data[i + 1] = 127.5;
      img.data[i + 2] = (1 / len) * 127.5 + 127.5;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(220, 1);
  t.anisotropy = maxAnisotropy;
  return t;
}

/* ------------------------------------------------------------------------------------------------
 * Component
 * ---------------------------------------------------------------------------------------------- */

const THICKNESS = 0.15;
const FACE_R = 0.962;

export default function HeroCoin({ className }: { className?: string }) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      // No WebGL: show the flat fallback coin instead.
      const id = requestAnimationFrame(() => setFailed(true));
      return () => cancelAnimationFrame(id);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const el = renderer.domElement;
    el.style.width = "100%";
    el.style.height = "100%";
    el.style.display = "block";
    el.style.touchAction = "pan-y";
    el.style.cursor = "grab";
    el.setAttribute("aria-hidden", "true");
    mount.appendChild(el);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTexture = pmrem.fromScene(room, 0.035).texture;
    scene.environment = envTexture;
    room.dispose();

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, 5.6);

    // Lights: neutral key plus brand-coloured rims that tie the gold into the page palette.
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 3.5, 5);
    const rimA = new THREE.PointLight(0xa855f7, 28, 0, 2);
    rimA.position.set(-3, 1.6, 1.2);
    const rimB = new THREE.PointLight(0x7c3aed, 22, 0, 2);
    rimB.position.set(3, -2, 1.4);
    scene.add(key, rimA, rimB);

    const aniso = renderer.capabilities.getMaxAnisotropy();
    const face = makeFaceTextures(aniso);
    const reeds = makeReedTexture(aniso);

    const faceMat = new THREE.MeshPhysicalMaterial({
      map: face.map,
      normalMap: face.normalMap,
      roughnessMap: face.roughnessMap,
      metalness: 1,
      roughness: 0.85,
      clearcoat: 0.25,
      clearcoatRoughness: 0.25,
      envMapIntensity: 1.25,
    });
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2b44d,
      normalMap: reeds,
      metalness: 1,
      roughness: 0.3,
      clearcoat: 0.2,
      envMapIntensity: 1.2,
    });

    // Faces
    const faceGeo = new THREE.CircleGeometry(FACE_R, 160);
    const front = new THREE.Mesh(faceGeo, faceMat);
    front.position.z = THICKNESS / 2;
    const back = new THREE.Mesh(faceGeo, faceMat);
    back.rotation.y = Math.PI;
    back.position.z = -THICKNESS / 2;

    // Rounded, reeded edge as a lathe profile (bottom → top), revolved and turned to face the camera.
    const h = THICKNESS / 2;
    const profile = [
      new THREE.Vector2(FACE_R, -h),
      new THREE.Vector2(0.982, -h + 0.006),
      new THREE.Vector2(0.996, -h + 0.02),
      new THREE.Vector2(1, -h + 0.035),
      new THREE.Vector2(1, h - 0.035),
      new THREE.Vector2(0.996, h - 0.02),
      new THREE.Vector2(0.982, h - 0.006),
      new THREE.Vector2(FACE_R, h),
    ];
    const edgeGeo = new THREE.LatheGeometry(profile, 220);
    edgeGeo.rotateX(Math.PI / 2);
    const edge = new THREE.Mesh(edgeGeo, edgeMat);

    const spin = new THREE.Group();
    spin.add(front, back, edge);
    const tilt = new THREE.Group();
    tilt.add(spin);
    tilt.rotation.z = -0.06;
    scene.add(tilt);

    /* ---------- interaction state ---------- */
    const BASE = reduceMotion ? 0.12 : 0.55; // rad/s idle spin
    let angle = -0.6;
    let vel = BASE;
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let downX = 0;
    let downT = 0;
    let target = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = downX = e.clientX;
      lastT = downT = performance.now();
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onPointerMoveCanvas = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(1, now - lastT) / 1000;
      angle += dx * 0.011;
      vel = 0.55 * ((dx * 0.011) / dt) + 0.45 * vel;
      lastX = e.clientX;
      lastT = now;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.style.cursor = "grab";
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      const isClick = Math.abs(e.clientX - downX) < 5 && performance.now() - downT < 300;
      if (isClick) vel += (vel >= 0 ? 1 : -1) * 18; // flip
      if (performance.now() - lastT > 80) vel = BASE; // held still before releasing
      vel = THREE.MathUtils.clamp(vel, -40, 40);
    };
    const onPointerMoveWindow = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2);
      const ny = (e.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2);
      target = {
        x: THREE.MathUtils.clamp(ny, -1, 1) * 0.38,
        y: THREE.MathUtils.clamp(nx, -1, 1) * 0.5,
      };
    };
    let lastScroll = window.scrollY;
    const onScroll = () => {
      const d = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!reduceMotion && !dragging) vel = THREE.MathUtils.clamp(vel + d * 0.012, -30, 30);
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMoveCanvas);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    if (!reduceMotion) window.addEventListener("pointermove", onPointerMoveWindow, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    /* ---------- loop ---------- */
    const clock = new THREE.Clock();
    let first = true;
    const frame = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (!dragging) {
        vel += (BASE - vel) * (1 - Math.exp(-dt * 1.3));
        angle += vel * dt;
      }
      spin.rotation.y = angle;
      const k = 1 - Math.exp(-dt * 4);
      tilt.rotation.x += (target.x - tilt.rotation.x) * k;
      tilt.rotation.y += (target.y - tilt.rotation.y) * k;
      tilt.position.y = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.055;
      renderer.render(scene, camera);
      if (first) {
        first = false;
        setReady(true);
      }
    };

    const resize = () => {
      const { width, height } = mount.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Only animate while on screen and the tab is visible.
    let onScreen = true;
    const sync = () => {
      const run = onScreen && document.visibilityState === "visible";
      if (run) clock.getDelta();
      renderer.setAnimationLoop(run ? frame : null);
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(mount);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onPointerMoveWindow);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMoveCanvas);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      faceGeo.dispose();
      edgeGeo.dispose();
      faceMat.dispose();
      edgeMat.dispose();
      Object.values(face).forEach((t) => t.dispose());
      reeds.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      el.remove();
    };
  }, []);

  if (failed) {
    return (
      <div className={cn("grid place-items-center", className)} aria-hidden>
        <div className="grid aspect-square w-3/5 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffd77f,#e8871e_60%,#a8520c)] text-[9rem] font-black text-[#ffe3a3] shadow-2xl">
          ₿
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={cn(
        "transition-[opacity,scale] duration-1000 ease-out",
        ready ? "scale-100 opacity-100" : "scale-90 opacity-0",
        className
      )}
    />
  );
}
