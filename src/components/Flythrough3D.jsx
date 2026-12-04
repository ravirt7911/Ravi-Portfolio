import React, { useEffect, useRef } from "react";
import * as THREE from "three";

// A quiet scroll-driven flythrough behind the page. It is the site's own hairline grid
// and diamond motif given depth: every element tagged with data-gate becomes a thin
// diamond down a long corridor, and scrolling glides the camera from one to the next.
// Everything stays near background contrast; only the gate you are approaching picks up
// a faint tint of its Ranger color.
//
// It renders on demand: scrolling, the pointer, a resize or a theme change wakes the loop,
// and it goes back to sleep as soon as the camera settles. An idle page costs nothing.

const SPACING = 34; // world units between gates
const LEAD = 9; // how far in front of a gate the camera rests while its section is centered
const INTRO_FROM = 24; // a short, gentle glide in once the suit-up intro is gone

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

const readRgb = (name) => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parts = raw.split(/[\s,]+/).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return new THREE.Color(1, 1, 1);
  return new THREE.Color().setRGB(parts[0] / 255, parts[1] / 255, parts[2] / 255, THREE.SRGBColorSpace);
};

const gateColorVar = (id) => (id && id !== "accent" ? `--r-${id}` : "--ranger");

// A slow drift so the path doesn't feel like a rail
const swayX = (z) => Math.sin(z * 0.03) * 0.9;
const swayY = (z) => Math.cos(z * 0.025) * 0.4;

const dustMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 1 }, uSize: { value: 1 } },
    vertexShader: `
      uniform float uSize;
      varying float vDepth;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_PointSize = uSize * clamp(40.0 / vDepth, 0.6, 2.2);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying float vDepth;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = 1.0 - smoothstep(0.2, 0.5, d);
        float fade = (1.0 - smoothstep(40.0, 120.0, vDepth)) * smoothstep(2.0, 10.0, vDepth);
        gl_FragColor = vec4(uColor, soft * fade * uAlpha * 0.35);
      }`,
  });

// The same 56px-ish hairline grid as the flat backdrop, laid down as a floor
const floorMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color() }, uCam: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uCam;
      uniform float uAlpha;
      varying vec3 vWorld;
      float line(float v) {
        float w = fwidth(v);
        float d = abs(fract(v - 0.5) - 0.5);
        return 1.0 - smoothstep(0.0, w * 1.2, d);
      }
      void main() {
        vec2 g = vWorld.xz / 4.0;
        float grid = max(line(g.x), line(g.y));
        float dist = abs(vWorld.z - uCam);
        float fade = (1.0 - smoothstep(8.0, 90.0, dist)) * (1.0 - smoothstep(14.0, 40.0, abs(vWorld.x)));
        gl_FragColor = vec4(uColor, grid * fade * uAlpha * 0.07);
      }`,
  });

const Flythrough3D = ({ ready, onFail }) => {
  const mountRef = useRef(null);
  const readyRef = useRef(ready);
  const wakeRef = useRef(() => {});
  readyRef.current = ready;

  // The intro glide starts when the suit-up overlay goes away
  useEffect(() => {
    if (ready) wakeRef.current();
  }, [ready]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      onFail && onFail();
      return undefined;
    }

    const small = window.matchMedia("(max-width: 768px)").matches;
    // It is a soft background: 1.5x is indistinguishable from 2x here and far cheaper to fill
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    mount.appendChild(renderer.domElement);

    const abort = new AbortController();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);

    // ---- Gates: one hairline diamond per tagged element.
    // A torus with 4 tubular segments is a square ring with corners at 12/3/6/9 o'clock.
    const anchors = Array.from(document.querySelectorAll("[data-gate]"));
    const gateGeo = new THREE.TorusGeometry(6.6, 0.018, 3, 4);
    const gates = anchors.map((el, i) => {
      const m = new THREE.Mesh(gateGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
      m.position.set(swayX(-i * SPACING), swayY(-i * SPACING), -i * SPACING);
      m.userData = { colorVar: gateColorVar(el.dataset.gate), tint: new THREE.Color() };
      scene.add(m);
      return m;
    });
    const depth = Math.max(1, gates.length) * SPACING + 120;

    // ---- Dust: sparse, soft specks that give the glide its sense of motion
    const DUST = small ? 260 : 600;
    const pos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 7 + Math.pow(Math.random(), 0.6) * 40;
      pos.set([Math.cos(a) * r, Math.sin(a) * r * 0.7, 30 - Math.random() * depth], i * 3);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dustMat = dustMaterial();
    dustMat.uniforms.uSize.value = renderer.getPixelRatio() * 2;
    scene.add(new THREE.Points(dustGeo, dustMat));

    // ---- Floor
    const floorMat = floorMaterial();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, depth + 60), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -7, 30 - (depth + 60) / 2);
    scene.add(floor);

    // ---- Theme: colors come from the CSS variables the Ranger picker sets
    const neutral = new THREE.Color();
    let intensity = 1;
    const applyTheme = () => {
      intensity = document.documentElement.dataset.theme === "light" ? 0.75 : 1;
      neutral.copy(readRgb("--line"));
      dustMat.uniforms.uColor.value.copy(neutral);
      dustMat.uniforms.uAlpha.value = intensity;
      floorMat.uniforms.uColor.value.copy(neutral);
      floorMat.uniforms.uAlpha.value = intensity;
      gates.forEach((g) => g.userData.tint.copy(readRgb(g.userData.colorVar)));
    };
    applyTheme();
    const themeObserver = new MutationObserver(() => {
      applyTheme();
      wake();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ranger", "data-theme", "style"] });

    // ---- Scroll mapping: page Y of each anchor's center -> gate depth
    let marks = [];
    const measure = () => {
      marks = anchors.map((el) => {
        const r = el.getBoundingClientRect();
        return window.scrollY + r.top + r.height / 2;
      });
    };
    // Layout reads are batched into one per frame, however many resizes fire
    let measureQueued = false;
    const queueMeasure = () => {
      if (measureQueued) return;
      measureQueued = true;
      requestAnimationFrame(() => {
        measureQueued = false;
        measure();
        wake();
      });
    };
    const targetZ = () => {
      if (!marks.length) return LEAD;
      const y = window.scrollY + window.innerHeight / 2;
      if (y <= marks[0]) return LEAD;
      for (let i = 0; i < marks.length - 1; i++) {
        if (y < marks[i + 1]) {
          const t = (y - marks[i]) / Math.max(1, marks[i + 1] - marks[i]);
          return LEAD - (i + t) * SPACING;
        }
      }
      return LEAD - (marks.length - 1) * SPACING;
    };

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      queueMeasure();
    };
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    measure();
    window.addEventListener("resize", resize, { passive: true });
    const ro = new ResizeObserver(queueMeasure);
    ro.observe(document.body);

    // ---- A touch of pointer parallax
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", () => wake(), { passive: true, signal: abort.signal });

    const hudDots = Array.from(document.querySelectorAll("[data-hud-gate]"));
    let lastActive = -1;

    // ---- Loop
    const timer = new THREE.Timer();
    let camZ = targetZ() + INTRO_FROM;
    let introStart = null;
    let raf = 0;

    const frame = (now) => {
      raf = 0;
      timer.update(now);
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();

      let intro = 1;
      if (readyRef.current) {
        if (introStart === null) introStart = t;
        intro = 1 - easeOutCubic(clamp((t - introStart) / 2.2, 0, 1));
      }
      const goal = targetZ() + intro * INTRO_FROM;
      camZ += (goal - camZ) * (1 - Math.exp(-dt * 3.5));
      if (Math.abs(goal - camZ) < 0.02) camZ = goal; // close enough to be invisible: snap and rest

      pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 2));
      pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 2));
      if (Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) < 0.004) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      camera.position.set(swayX(camZ) + pointer.x * 0.5, swayY(camZ) - pointer.y * 0.3, camZ);
      const ahead = camZ - 14;
      camera.lookAt(swayX(ahead), swayY(ahead), ahead);

      floorMat.uniforms.uCam.value = camZ;

      // Gates rest at a whisper; the one ahead firms up and borrows its Ranger tint,
      // then fades away as you pass through it
      gates.forEach((g, i) => {
        const d = camZ - g.position.z; // >0 while the gate is ahead
        const near = clamp(1 - Math.abs(d - LEAD) / SPACING, 0, 1);
        const behind = d < 0 ? clamp(1 + d / 6, 0, 1) : 1;
        const far = 1 - clamp((d - LEAD) / (SPACING * 3), 0, 1);
        g.material.color.copy(neutral).lerp(g.userData.tint, near);
        g.material.opacity = (0.08 * far + near * 0.22) * behind * intensity;
      });

      const active = clamp(Math.round((LEAD - camZ) / SPACING), 0, gates.length - 1);
      if (active !== lastActive) {
        hudDots.forEach((el, i) => (el.dataset.active = String(i === active)));
        lastActive = active;
      }

      renderer.render(scene, camera);

      // Keep going only while something is still moving
      const moving = goal !== camZ || pointer.x !== pointer.tx || pointer.y !== pointer.ty || (readyRef.current && intro > 0);
      if (moving) raf = requestAnimationFrame(frame);
    };

    function wake() {
      if (raf) return;
      timer.reset(); // so the first frame after a nap doesn't see a huge time step
      raf = requestAnimationFrame(frame);
    }
    wakeRef.current = wake;
    wake();

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      abort.abort();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      ro.disconnect();
      themeObserver.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }, [onFail]);

  return <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />;
};

export default Flythrough3D;
