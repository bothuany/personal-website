import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { sample, storyAt, type Span } from "@/lib/track";
import { barFrag, barVert, dieFrag, dieVert, finalFrag, traceFrag } from "./shaders";

const SUB = 4.4, LID = 4, DIE = new THREE.Vector2(2, 1.6), DIE_TOP = 0.12;

// One row per moment of the story; `at` is the section index. Angles in degrees, dist is log-blended,
// sx/sy slide the picture across the screen (fractions of it) so the text has room.
const pose = {
  at: 0, az: 32, el: 17, dist: Math.log(12.5), ty: 0, sx: 0, sy: -0.2,
  lid: 0, apart: 0, rise: 0, glow: 0.7, seam: 1, pulse: 0, ascii: 0, spin: 0, light: 1, env: 1,
};
type Pose = typeof pose;
const desktop: Pose[] = [
  pose,
  { ...pose, at: 0.1, az: 36 },
  { ...pose, at: 0.5, az: 62, el: 34, dist: Math.log(9), sy: -0.1, lid: 3.2, glow: 1.3, seam: 0, pulse: 0.6, spin: 60 },
  { ...pose, at: 0.88, az: 88, el: 11, dist: Math.log(1.25), ty: 0.1, sy: -0.12, lid: 6, rise: 1, seam: 0, spin: 90, light: 0.2, env: 0.25 },
  { ...pose, at: 1.12, az: 112, el: 8, dist: Math.log(1.1), ty: 0.1, sy: -0.12, lid: 6, rise: 1, seam: 0, spin: 110, light: 0.2, env: 0.25 },
  { ...pose, at: 1.45, az: 135, el: 40, dist: Math.log(9), lid: 6, sy: 0, sx: 0.08, glow: 1.2, seam: 0, spin: 150 },
  { ...pose, at: 1.85, az: 146, el: 17, dist: Math.log(15), ty: 0.2, sx: 0.17, sy: -0.03, lid: 7, apart: 1, glow: 1.2, seam: 0, pulse: 0.5, spin: 180, env: 1.8 },
  { ...pose, at: 2.12, az: 166, el: 15, dist: Math.log(15), ty: 0.2, sx: 0.17, sy: -0.03, lid: 7, apart: 1, glow: 1.2, seam: 0, pulse: 0.5, spin: 215, env: 1.8 },
  { ...pose, at: 2.85, az: 214, el: 58, dist: Math.log(10.6), sx: 0.31, sy: 0, lid: 7, glow: 1, seam: 0, pulse: 2, spin: 250, env: 0.5, light: 0.5 },
  { ...pose, at: 3.12, az: 226, el: 52, dist: Math.log(10.4), sx: 0.31, sy: 0, lid: 7, glow: 1, seam: 0, pulse: 2, spin: 265, env: 0.5, light: 0.5 },
  { ...pose, at: 3.55, az: 268, el: 40, dist: Math.log(11.5), sx: 0.23, sy: 0.02, lid: 7, glow: 1.5, seam: 0, pulse: 1, spin: 300 },
  { ...pose, at: 3.95, az: 292, el: 50, dist: Math.log(11.5), sx: 0.23, sy: 0.02, lid: 7, glow: 1.6, seam: 0, pulse: 1, spin: 320, ascii: 1, light: 0.3, env: 1.6 },
  { ...pose, at: 4.12, az: 312, el: 48, dist: Math.log(11.5), sx: 0.23, sy: 0.02, lid: 7, glow: 1.6, seam: 0, pulse: 1, spin: 335, ascii: 1, light: 0.3, env: 1.6 },
  { ...pose, at: 4.5, az: 362, el: 34, dist: Math.log(10.5), sx: 0.05, sy: -0.1, lid: 1.6, glow: 1.2, seam: 0.2, spin: 350, ascii: 0 },
  { ...pose, at: 5, az: 392, el: 20, dist: Math.log(12), sy: -0.22, spin: 360 },
];

// Narrow screens: nothing sits beside the text, so the chip is centred and further away.
const mobileFix: Record<string, Partial<Pose>> = {
  hero: { sy: -0.14 }, stack: { sx: 0, sy: 0.185 }, insilode: { sx: 0, sy: 0.14 }, ascii: { sx: 0, sy: 0.14 },
};
const mobile = desktop.map((f): Pose => {
  if (f.rise) return f;
  const far = { ...f, dist: f.dist + (f.apart ? 0.56 : 0.62) };
  if (f.at < 1) return { ...far, ...mobileFix.hero, dist: far.dist + 0.12 };
  if (f.at < 2.5) return { ...far, ...mobileFix.stack };
  if (f.at < 3.3) return { ...far, ...mobileFix.insilode };
  if (f.at < 4.4) return { ...far, ...mobileFix.ascii };
  return { ...far, sx: 0, dist: far.dist + 0.16 };
});

// Small phones: the text takes more of the height, so the chip gives way.
const short = mobile.map((f): Pose => f.rise ? { ...f, sy: -0.2 } : f.apart ? { ...f, dist: f.dist + 0.42, sy: 0.195 } : f);

function random(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function plate(w: number, d: number, h: number, r: number, bevel: number) {
  const x = w / 2 - bevel, y = d / 2 - bevel, k = r - bevel;
  const s = new THREE.Shape();
  s.moveTo(-x + k, -y).lineTo(x - k, -y).absarc(x - k, -y + k, k, -Math.PI / 2, 0)
    .lineTo(x, y - k).absarc(x - k, y - k, k, 0, Math.PI / 2)
    .lineTo(-x + k, y).absarc(-x + k, y - k, k, Math.PI / 2, Math.PI)
    .lineTo(-x, -y + k).absarc(-x + k, -y + k, k, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  return g.translate(0, 0, bevel).rotateX(-Math.PI / 2);
}

function draw(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  paint(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.anisotropy = 8;
  return t;
}

/** Fit a texture to the caps of an extruded plate, whose UVs are plain world units. */
function onPlate(t: THREE.Texture, size: number) {
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.setScalar(1 / size);
  t.offset.setScalar(0.5);
  return t;
}

/** Fan-out routing: straight, one 45° jog, straight. The same routes feed the gold and the pulses. */
function routes() {
  const rnd = random(11), out: { pts: number[][]; phase: number }[] = [];
  const N = 34;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1;
      const a = u * (side % 2 ? 0.17 : 0.2), b = u * 0.44;
      const from = side % 2 ? 0.19 : 0.27, end = 0.455 - rnd() * 0.05;
      const jog = from + 0.012 + (1 - Math.abs(u)) * 0.05, stop = Math.min(jog + Math.abs(b - a), end);
      const bb = a + Math.sign(b - a) * (stop - jog);
      const local = [[from, a], [jog, a], [stop, bb], [end, bb]];
      const pts = local.map(([p, q]) => side === 0 ? [p, q] : side === 1 ? [q, p] : side === 2 ? [-p, q] : [q, -p]);
      out.push({ pts, phase: rnd() });
    }
  }
  return out;
}

export function start(canvas: HTMLCanvasElement) {
  const root = document.documentElement;
  const wide = matchMedia("(min-width: 801px) and (min-aspect-ratio: 1/1) and (min-height: 560px)"); // same query as globals.css
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.02, 60);

  // Studio: a few softboxes in a black room, baked into reflections.
  const studio = new THREE.Scene();
  const box = (w: number, h: number, power: number, pos: [number, number, number], tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  box(9, 1.3, 16, [0, 5, -7]);
  box(1.2, 8, 9, [-8, 3, 1], 0xdfe9ff);
  box(5, 0.8, 7, [6, 2.2, 5], 0xffeedd);
  box(3, 3, 1.6, [2, 9, 2]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.015);
  scene.environment = env.texture;
  pmrem.dispose();

  const u = {
    uTime: { value: 0 }, uGlow: { value: 1 }, uRise: { value: 0 }, uPulse: { value: 0 },
    uSize: { value: DIE }, uPointer: { value: new THREE.Vector2(-9, -9) },
  };

  // Substrate: black board, gold routing, pads, a ring of capacitors.
  const paths = routes();
  const strokeAll = (c: CanvasRenderingContext2D, S: number, each: (t0: number, t1: number, phase: number) => string) => {
    c.lineWidth = S * 0.0016; c.lineCap = "round";
    for (const { pts, phase } of paths) {
      const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      const total = len.reduce((a, b) => a + b, 0);
      let done = 0;
      len.forEach((l, i) => {
        const n = Math.max(1, Math.round(l * 90));
        for (let k = 0; k < n; k++) {
          const at = (f: number) => [0, 1].map((x) => (pts[i][x] + (pts[i + 1][x] - pts[i][x]) * f + 0.5) * S);
          const [x0, y0] = at(k / n), [x1, y1] = at((k + 1) / n);
          c.strokeStyle = each((done + l * k / n) / total, (done + l * (k + 1) / n) / total, phase);
          c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        }
        done += l;
      });
    }
  };
  const board = (ground: string, gold: string) => draw(2048, 2048, (c) => {
    c.fillStyle = ground; c.fillRect(0, 0, 2048, 2048);
    strokeAll(c, 2048, () => gold);
    c.fillStyle = gold;
    for (const { pts } of paths) { const [x, y] = pts[3]; c.beginPath(); c.arc((x + 0.5) * 2048, (y + 0.5) * 2048, 9, 0, 7); c.fill(); }
  });
  const boardMap = onPlate(board("#0b0c0e", "#b98a4e"), SUB);
  boardMap.colorSpace = THREE.SRGBColorSpace;
  const goldMask = onPlate(board("#000", "#fff"), SUB);
  const substrate = new THREE.Group();
  const boardMat = new THREE.MeshPhysicalMaterial({ map: boardMap, metalnessMap: goldMask, metalness: 1, roughness: 0.45, specularIntensity: 0.3 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x131417, roughness: 0.4, metalness: 0.6 });
  substrate.add(new THREE.Mesh(plate(SUB, SUB, 0.16, 0.22, 0.025).translate(0, -0.16, 0), [boardMat, edgeMat]));
  const traces = draw(2048, 2048, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, 2048, 2048);
    strokeAll(c, 2048, (a, b, phase) => `rgb(255 ${Math.round(((a + b) / 2) * 255)} ${Math.round(phase * 255)})`);
  });
  const pulses = new THREE.Mesh(new THREE.PlaneGeometry(SUB, SUB).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    vertexShader: dieVert, fragmentShader: traceFrag, uniforms: { ...u, uTraces: { value: traces } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  pulses.position.y = 0.004;
  substrate.add(pulses);
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.05, 0.04), new THREE.MeshStandardMaterial({ color: 0x8d8f94, metalness: 0.9, roughness: 0.35 }), 40);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) caps.setMatrixAt(i, m4.makeTranslation(-1.4 + (i % 20) * 0.147, 0.025, i < 20 ? 1.36 : -1.36));
  substrate.add(caps);

  // Interposer: smoked glass between the board and the silicon.
  const interposer = new THREE.Mesh(plate(3.6, 2.3, 0.045, 0.1, 0.012), new THREE.MeshPhysicalMaterial({
    color: 0x1a1e26, metalness: 0, roughness: 0.22, specularIntensity: 0.55,
  }));

  const memory = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.42, metalness: 0, specularIntensity: 0.6 });
  for (const x of [-1.38, 1.38]) for (const z of [-0.5, 0.5]) {
    memory.add(new THREE.Mesh(plate(0.52, 0.92, 0.1, 0.05, 0.014).translate(x, 0.046, z), black));
  }

  const die = new THREE.Group();
  die.add(new THREE.Mesh(plate(DIE.x + 0.03, DIE.y + 0.03, 0.072, 0.035, 0.008).translate(0, 0.046, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: 0.2, metalness: 0.8 })));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(DIE.x, DIE.y).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ vertexShader: dieVert, fragmentShader: dieFrag, uniforms: u }));
  face.position.y = DIE_TOP;
  die.add(face);

  // 250 x 200 = 50,000 bars, one per TAG learner.
  const barGeo = new THREE.InstancedBufferGeometry();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  barGeo.index = cube.index;
  barGeo.setAttribute("position", cube.getAttribute("position"));
  barGeo.setAttribute("normal", cube.getAttribute("normal"));
  const cells = new Float32Array(100_000);
  for (let i = 0; i < 50_000; i++) { cells[i * 2] = i % 250; cells[i * 2 + 1] = Math.floor(i / 250); }
  barGeo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
  barGeo.instanceCount = 50_000;
  const bars = new THREE.Mesh(barGeo, new THREE.ShaderMaterial({ vertexShader: barVert, fragmentShader: barFrag, uniforms: u }));
  bars.position.y = DIE_TOP;
  bars.frustumCulled = false;
  die.add(bars);

  // Lid: dark anodised metal with an etched mark. The seam under it is where the light gets out.
  const family = getComputedStyle(document.body).fontFamily;
  const etch = (ground: string, ink: string) => draw(1024, 1024, (c) => {
    c.fillStyle = ground; c.fillRect(0, 0, 1024, 1024);
    c.fillStyle = ink; c.textBaseline = "alphabetic";
    c.fontStretch = "expanded";
    c.font = `700 150px ${family}`; c.fillText("RBD", 84, 214);
    c.font = `500 31px ${family}`;
    c.fillText("Recep Batuhan Dikmen", 90, 880);
    c.fillText("İstanbul", 90, 926);
  });
  const lid = new THREE.Group();
  const lidMat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 1 });
  const etchLid = () => {
    lidMat.map?.dispose(); lidMat.roughnessMap?.dispose();
    lidMat.map = onPlate(etch("#141518", "#8d9198"), LID);
    lidMat.map.colorSpace = THREE.SRGBColorSpace;
    lidMat.roughnessMap = onPlate(etch("#565656", "#b0b0b0"), LID);
    lidMat.needsUpdate = true;
  };
  etchLid();
  lid.add(new THREE.Mesh(plate(LID, LID, 0.2, 0.3, 0.04).translate(0, 0.2, 0),
    [lidMat, new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 1, roughness: 0.25 })]));
  const seamMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const seam = new THREE.Mesh(plate(3.7, 3.7, 0.1, 0.24, 0.01).translate(0, 0.08, 0), seamMat);
  scene.add(substrate, interposer, memory, die, lid, seam);

  // Bloom, tone mapping, then the finishing pass.
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.7, 0.75);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const glyphs = draw(16 * 40, 72, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, 640, 72);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "600 54px ui-monospace, Menlo, Consolas, monospace";
    [..." .:-~=+*oakdbRBD"].forEach((g, i) => c.fillText(g, i * 40 + 20, 38));
  });
  glyphs.generateMipmaps = false;
  glyphs.minFilter = THREE.LinearFilter;
  const finish = new ShaderPass(new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: finalFrag,
    uniforms: {
      tDiffuse: { value: null }, uGlyphs: { value: glyphs }, uRes: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2() },
      uTime: u.uTime, uAscii: { value: 0 }, uLight: { value: 1 },
    },
  }));
  composer.addPass(finish);

  const sections = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
  const drifting = sections.map((s) => [...s.querySelectorAll<HTMLElement>("[data-depth]")]);
  const pins = sections.map((s) => s.querySelector<HTMLElement>(".pin")!);
  const labels = [...document.querySelectorAll<HTMLElement>("[data-layer]")];
  const layers = [
    { obj: die, y: 0.1, half: 1 }, { obj: memory, y: 0.1, half: 1.64 },
    { obj: interposer, y: 0.02, half: 1.8 }, { obj: substrate, y: -0.08, half: 2.2 },
  ];

  let W = 1, H = 1, spans: Span[] = [], frames = desktop, ratio = Math.min(devicePixelRatio, 2);
  const layout = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    frames = wide.matches ? desktop : H < 740 ? short : mobile;
    ratio = Math.min(ratio, devicePixelRatio, W > 800 ? 2 : 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(ratio);
    composer.setSize(W, H);
    finish.uniforms.uRes.value.set(W * ratio, H * ratio);
    finish.uniforms.uCell.value.set((W > 800 ? 8 : 6) * ratio, (W > 800 ? 14 : 10.5) * ratio);
    spans = sections.map((s) => ({ top: s.offsetTop, height: s.offsetHeight }));
  };

  const pointer = new THREE.Vector2(), eased = new THREE.Vector2();
  let hovering = false;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    hovering = true;
    pointer.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
  };
  const ray = new THREE.Raycaster(), top = new THREE.Plane(new THREE.Vector3(0, 1, 0), -DIE_TOP - 0.03);
  const hit = new THREE.Vector3(), right = new THREE.Vector3(), point = new THREE.Vector3(), target = new THREE.Vector3();

  let p = -1, time = 0, last = 0, raf = 0, slow = 0, age = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const gap = (now - last) / 1000, dt = Math.min(gap, 0.05);
    last = now;
    const calm = still.matches;

    let goal = storyAt(scrollY, spans, innerHeight);
    if (calm) goal = Math.round(goal);
    if (calm && goal === p) return; // nothing moves, nothing to draw
    p = p < 0 || calm ? goal : p + (goal - p) * (1 - Math.exp(-dt * 7));
    if (Math.abs(goal - p) < 1e-4) p = goal;
    if (!calm) { time += dt; age += dt; }
    eased.lerp(calm ? eased : pointer, 1 - Math.exp(-dt * 4));

    const k = sample(frames, p);
    // On load the light finds the chip.
    const wake = calm ? 1 : 1 - Math.pow(1 - Math.min(age / 2.6, 1), 3);

    const az = THREE.MathUtils.degToRad(k.az + eased.x * 5 + (calm ? 0 : Math.sin(time * 0.25) * 1.5));
    const el = THREE.MathUtils.degToRad(k.el - eased.y * 2.5);
    const dist = Math.exp(k.dist) * (1 + (1 - wake) * 0.12);
    target.set(0, k.ty, 0);
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(target);
    camera.lookAt(target);
    camera.aspect = W / H;
    camera.near = dist * 0.02; // depth precision for the thin layers in the far shots
    camera.setViewOffset(W, H, -k.sx * W, k.sy * H, W, H); // also refreshes the projection

    substrate.position.y = -1.9 * k.apart;
    interposer.position.y = -0.75 * k.apart;
    memory.position.y = 0.4 * k.apart;
    die.position.y = 1.6 * k.apart;
    lid.position.y = k.lid;
    lid.visible = k.lid < 5.9;
    seam.visible = k.lid < 0.5;
    const breath = (0.94 + 0.06 * Math.sin(time * 0.9)) * k.seam * wake * Math.max(0, 1 - k.lid * 3);
    seamMat.color.setRGB(0.8 * breath, 1.1 * breath, 1.6 * breath);
    bars.visible = k.rise > 0.01;
    scene.environmentIntensity = k.env * wake;
    scene.environmentRotation.y = THREE.MathUtils.degToRad(k.spin + eased.x * 14 - (1 - wake) * 150);

    u.uTime.value = time;
    u.uGlow.value = k.glow;
    u.uRise.value = k.rise;
    u.uPulse.value = k.pulse * 2.2;
    finish.uniforms.uAscii.value = k.ascii;
    finish.uniforms.uLight.value = k.light * wake;
    if (bars.visible && hovering && !calm) {
      camera.updateMatrixWorld();
      ray.setFromCamera(eased, camera);
      if (ray.ray.intersectPlane(top, hit)) u.uPointer.value.set(hit.x / DIE.x + 0.5, 0.5 - hit.z / DIE.y);
      else u.uPointer.value.set(-9, -9);
    }
    composer.render(dt);

    pins.forEach((pin, i) => {
      const d = p - i, o = Math.max(0, Math.min(1, d < 0 ? 1.9 + d * 6 : 1.55 - d * 3.2));
      pin.style.opacity = String(o);
      if (o > 0 && !calm) for (const e of drifting[i]) e.style.transform = `translate3d(0, ${(-d * Number(e.dataset.depth) * H).toFixed(1)}px, 0)`;
    });
    if (Math.abs(p - 2) < 0.6 && wide.matches) {
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      layers.forEach(({ obj, y, half }, i) => {
        point.set(0, obj.position.y + y, 0).addScaledVector(right, -half * 1.12).project(camera);
        labels[i].style.setProperty("--shown", String(Math.max(0, k.apart * 3 - 2)));
        labels[i].style.setProperty("--x", `${((point.x + 1) / 2) * W}px`);
        labels[i].style.setProperty("--y", `${((1 - point.y) / 2) * H}px`);
      });
    }

    // A machine that cannot keep up gets fewer pixels, once per second and a half of slow frames.
    if (!calm && age > 3) {
      slow = gap > 0.028 && gap < 0.25 ? slow + gap : Math.max(0, slow - gap);
      if (slow > 1.5 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); slow = 0; layout(); }
    }
  };

  const redraw = () => { layout(); p = still.matches ? -1 : p; };
  const watcher = new ResizeObserver(redraw);
  watcher.observe(canvas);
  watcher.observe(document.body);
  layout();
  root.classList.add("live");
  canvas.classList.add("on");
  addEventListener("pointermove", onMove, { passive: true });
  still.addEventListener("change", redraw);
  document.fonts.load(`700 150px ${family}`).then(etchLid, () => {});
  raf = requestAnimationFrame((t) => { last = t; frame(t); });

  return () => {
    cancelAnimationFrame(raf);
    watcher.disconnect();
    removeEventListener("pointermove", onMove);
    still.removeEventListener("change", redraw);
    root.classList.remove("live");
    composer.dispose();
    env.dispose();
    renderer.dispose();
  };
}
