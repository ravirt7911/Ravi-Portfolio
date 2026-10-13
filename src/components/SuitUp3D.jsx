import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Real-time 3D suit-up: a procedural helmet that is scanned as a hologram,
// assembled from flying parts, locked with a shockwave + sparks, then the
// camera dollies through the visor. All times are in "full speed" ms and are
// divided by the speed factor, so the quick morph plays the same shot faster.

const SUIT = { red: [255, 45, 60], blue: [40, 120, 255], green: [0, 205, 90], white: [245, 245, 250], black: [26, 26, 34] };
const GLOW = { ...SUIT, black: [150, 152, 168] };


const ZS = 0.97; // helmet depth squash

const rgb = (c) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const rad = (d) => (d * Math.PI) / 180;

// Helmet silhouette: sleek and aerodynamic, widest at the brow and tapering to a pointed jaw
const R = (y) => {
  if (y > 0.25) {
    const k = (y - 0.25) / 0.8;
    return 0.84 * Math.sqrt(Math.max(0, 1 - k * k));
  }
  if (y > -0.62) {
    const k = (0.25 - y) / 0.87;
    return 0.84 - 0.18 * Math.pow(k, 1.2);
  }
  const k = (-0.62 - y) / 0.33;
  return 0.66 * Math.sqrt(Math.max(0, 1 - k * k));
};

const shellGeometry = (segments, steps) => {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const y = -0.95 + (i / steps) * 2.0;
    pts.push(new THREE.Vector2(Math.max(R(y), 0.0001), y));
  }
  const g = new THREE.LatheGeometry(pts, segments);
  g.scale(1, 1, ZS);
  return g;
};

// A patch that hugs the shell. u runs across (-1..1, scaled to phiMax), v runs from the
// top edge to the bottom edge, and both edges plus the width can curve freely.
const patchGeometry = ({ phiMax, top, bot, offset, rows = 28, cols = 64, center = 0, widthAt = () => 1 }) => {
  const pos = [];
  const idx = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = (c / cols) * 2 - 1;
      const y = top(u) + (bot(u) - top(u)) * v;
      const phi = center + u * phiMax * widthAt(v);
      const rr = R(y) * offset;
      pos.push(Math.sin(phi) * rr, y, Math.cos(phi) * rr * ZS);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = a + cols + 1;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// Visor: a wide wrap-around shield. The top edge drops into a sharp V at the center (where the
// forehead chevron points down into it) and the bottom is a gentle curve that tapers at the cheeks.
const VISOR_PHI = rad(78);
const visorTop = (u) => 0.02 + 0.3 * Math.abs(u);
const visorBot = (u) => -0.38 + 0.5 * Math.pow(Math.abs(u), 2.2);

const dotTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

// Additive glow that adds light without darkening/boxing the transparent canvas
const ADD = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};

const SuitUp3D = ({ id, speed = 1, startedAt, timeline: T, onFail }) => {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    let raf = 0;
    let disposed = false;
    const disposables = [];
    const track = (o) => {
      disposables.push(o);
      return o;
    };

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (e) {
      onFail && onFail();
      return undefined;
    }

    const size = Math.max(1, mount.clientWidth);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

    // Studio reflections so the clearcoat and metal have something to mirror
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    const env = envRT.texture;
    pmrem.dispose();
    track(envRT);

    const suitCol = rgb(SUIT[id] || SUIT.red);
    const glowCol = rgb(GLOW[id] || GLOW.red);
    const isBlack = id === "black";

    const mat = (params, intensity = 1) =>
      track(
        new THREE.MeshPhysicalMaterial({
          envMap: env,
          envMapIntensity: intensity,
          transparent: true,
          opacity: 0,
          emissive: glowCol,
          emissiveIntensity: 0,
          ...params,
        })
      );

    const shellMat = mat(
      {
        color: suitCol.clone().multiplyScalar(isBlack ? 1 : id === "white" ? 0.85 : 0.62),
        metalness: isBlack ? 0.7 : 0.2,
        roughness: isBlack ? 0.32 : 0.34,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      },
      isBlack ? 1.4 : 0.55
    );
    const visorMat = mat(
      { color: 0x05060b, metalness: 0.95, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, userData: { noFlash: true } },
      1.9
    );
    const frameMat = mat({ color: 0x3a3d4c, metalness: 0.9, roughness: 0.3 }, 1.1);
    const silverMat = mat({ color: 0xdadde8, metalness: 1, roughness: 0.2 }, 1.3);
    const slatMat = mat({ color: 0x0a0a12, metalness: 0, roughness: 0.6 }, 0.4);
    const rimMat = mat({ color: 0xeef0f7, metalness: 0.6, roughness: 0.22, clearcoat: 1 }, 1.0);
    const goldMat = mat({ color: 0xe8b04a, metalness: 1, roughness: 0.24, clearcoat: 0.6 }, 1.5);

    const root = new THREE.Group();
    root.scale.set(0.94, 1.1, 0.95); // taller than wide
    scene.add(root);

    // Every part fades with its own copies of the materials, so shared ones never fight over opacity
    const part = (object, from, rotFrom, start, dur, overshoot = true) => {
      const own = new Map();
      object.traverse((o) => {
        if (!o.isMesh) return;
        if (!own.has(o.material)) own.set(o.material, track(o.material.clone()));
        o.material = own.get(o.material);
      });
      root.add(object);
      return { object, from: new THREE.Vector3(...from), rotFrom: new THREE.Vector3(...rotFrom), start, dur, mats: [...own.values()], overshoot };
    };

    const parts = [];

    // Shell
    const shell = new THREE.Mesh(track(shellGeometry(72, 90)), shellMat);
    parts.push(part(shell, [0, 2.4, 0], [0.5, 2.6, 0.3], T.dome, 550));
    const shellLive = parts[0].mats[0];

    // Brow: a silver V band that drops into the visor
    const crest = new THREE.Group();
    crest.add(
      new THREE.Mesh(
        track(patchGeometry({ phiMax: rad(78), top: (u) => visorTop(u) + 0.14, bot: (u) => visorTop(u) + 0.07, offset: 1.03, rows: 4, cols: 64 })),
        rimMat
      )
    );
    parts.push(part(crest, [0, 1.3, 1.6], [-0.7, 0, 0], T.dome + 300, 450, false));

    // Visor: black wrap-around shield inside a gold trim
    const visorGroup = new THREE.Group();
    visorGroup.add(
      new THREE.Mesh(
        track(patchGeometry({ phiMax: rad(81), top: (u) => visorTop(u) + 0.04, bot: (u) => visorBot(u) - 0.045, offset: 1.012 })),
        goldMat
      )
    );
    visorGroup.add(new THREE.Mesh(track(patchGeometry({ phiMax: VISOR_PHI, top: visorTop, bot: visorBot, offset: 1.026 })), visorMat));
    parts.push(part(visorGroup, [0, 0.5, 2.5], [-0.8, 0, 0], T.visor, 450, false));

    // Chin: an angular silver shield with a V top
    const mouth = new THREE.Group();
    const mouthTop = (u) => -0.58 + 0.1 * Math.abs(u);
    const mouthWidth = (v) => 1 - 0.5 * smooth(0.15, 1, v);
    mouth.add(new THREE.Mesh(track(patchGeometry({ phiMax: rad(42), top: (u) => mouthTop(u) + 0.025, bot: () => -0.915, offset: 1.02, widthAt: mouthWidth, rows: 24, cols: 40 })), frameMat));
    mouth.add(new THREE.Mesh(track(patchGeometry({ phiMax: rad(39), top: mouthTop, bot: () => -0.89, offset: 1.036, widthAt: mouthWidth, rows: 24, cols: 40 })), silverMat));
    parts.push(part(mouth, [0, -2.2, 1.0], [0.8, 0, 0], T.plates, 400, false));

    // Hologram: wireframe shell + a scan ring sweeping up it
    const wireMat = track(
      new THREE.MeshBasicMaterial({ color: glowCol, wireframe: true, transparent: true, opacity: 0, ...ADD, depthWrite: false })
    );
    const wire = new THREE.Mesh(track(shellGeometry(18, 22)), wireMat);
    wire.scale.setScalar(1.015);
    root.add(wire);

    const ringMat = track(new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0, ...ADD, depthWrite: false }));
    const scanRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.98, 0.012, 8, 96)), ringMat);
    scanRing.rotation.x = Math.PI / 2;
    root.add(scanRing);

    // Soft glow behind the helmet + lock shockwave
    const dot = track(dotTexture());
    const glowMat = track(new THREE.SpriteMaterial({ map: dot, color: glowCol, transparent: true, opacity: 0, ...ADD, depthWrite: false }));
    const glow = new THREE.Sprite(glowMat);
    glow.scale.setScalar(3.1);
    glow.position.z = -0.8;
    scene.add(glow);

    const waveMat = track(new THREE.MeshBasicMaterial({ color: glowCol, transparent: true, opacity: 0, ...ADD, depthWrite: false, side: THREE.DoubleSide }));
    const wave = new THREE.Mesh(track(new THREE.RingGeometry(0.94, 1, 96)), waveMat);
    wave.position.z = 0.1;
    scene.add(wave);

    // Sparks
    const N = 70;
    const sparkPos = new Float32Array(N * 3);
    const sparkVel = [];
    const sparkCol = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const sp = 0.8 + Math.random() * 1.8;
      sparkVel.push(new THREE.Vector3(Math.sin(ph) * Math.cos(th) * sp, Math.sin(ph) * Math.sin(th) * sp + 0.4, Math.cos(ph) * sp * 0.8));
      const c = i % 3 === 0 ? new THREE.Color(1, 1, 1) : glowCol;
      sparkCol.set([c.r, c.g, c.b], i * 3);
    }
    const sparkGeo = track(new THREE.BufferGeometry());
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute("color", new THREE.BufferAttribute(sparkCol, 3));
    const sparkMat = track(
      new THREE.PointsMaterial({ size: 0.08, map: dot, vertexColors: true, transparent: true, opacity: 0, ...ADD, depthWrite: false, sizeAttenuation: true })
    );
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    scene.add(sparks);

    // Lights: key, colored rims for silhouette, a flash and a sweeping glint
    const key = new THREE.DirectionalLight(0xffffff, 1.0);
    key.position.set(2.5, 3, 4);
    scene.add(key);
    const rimL = new THREE.PointLight(glowCol, 22, 0, 2);
    rimL.position.set(-3, 1.4, -2);
    const rimR = new THREE.PointLight(glowCol, 16, 0, 2);
    rimR.position.set(3, 0.2, -2);
    scene.add(rimL, rimR);
    const flash = new THREE.PointLight(0xffffff, 0, 0, 2);
    flash.position.set(0, 0.2, 2.2);
    scene.add(flash);
    const sweep = new THREE.PointLight(0xffffff, 0, 0, 2);
    scene.add(sweep);

    let lockSeed = 0;
    let lastNow = performance.now();

    const frame = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const t = (now - startedAt) / speed;

      // Parts fly in and materialize
      parts.forEach((p) => {
        const raw = clamp01((t - p.start) / (p.dur / 1));
        const e = p.overshoot ? easeOutBack(raw) : easeOutCubic(raw);
        const k = 1 - e;
        p.object.position.set(p.from.x * k, p.from.y * k, p.from.z * k);
        p.object.rotation.set(p.rotFrom.x * k, p.rotFrom.y * k, p.rotFrom.z * k);
        p.object.visible = raw > 0;
        const done = raw >= 1;
        p.mats.forEach((m) => {
          m.opacity = done ? 1 : clamp01(raw * 3);
          m.transparent = !done;
          if (m.userData.noFlash) return;
          m.emissiveIntensity = done ? 0 : Math.pow(1 - raw, 2) * 2.4;
        });
      });

      // Lock beat: shockwave, flash, sparks
      const lt = (t - T.lock) / 1000;
      const locked = lt >= 0;
      if (locked && !lockSeed) {
        lockSeed = 1;
        for (let i = 0; i < N; i++) sparkPos.set([0, 0.1, 0.6], i * 3);
      }
      const lp = clamp01(lt / 0.7);
      waveMat.opacity = locked ? (1 - lp) * 0.5 : 0;
      wave.scale.setScalar(0.5 + easeOutCubic(lp) * 0.95);
      flash.intensity = locked ? Math.max(0, 1 - lt / 0.4) * 28 : 0;
            if (locked) shellLive.emissiveIntensity = Math.max(0, 1 - lt / 0.35) * 0.55;
      if (locked) {
        for (let i = 0; i < N; i++) {
          const v = sparkVel[i];
          v.multiplyScalar(0.985);
          v.y -= 0.7 * dt;
          sparkPos[i * 3] += v.x * dt;
          sparkPos[i * 3 + 1] += v.y * dt;
          sparkPos[i * 3 + 2] += v.z * dt;
        }
        sparkGeo.attributes.position.needsUpdate = true;
        sparkMat.opacity = Math.pow(clamp01(1 - lt / 1.0), 1.4);
      }

      // Hologram scan
      const scanP = clamp01((t - T.scanStart) / (T.scanEnd - T.scanStart));
      ringMat.opacity = scanP > 0 && scanP < 1 ? 0.95 * Math.sin(scanP * Math.PI) : 0;
      scanRing.position.y = -0.95 + easeOutCubic(scanP) * 2.1;
      const rr = Math.max(R(scanRing.position.y), 0.05) * 1.04;
      scanRing.scale.set(rr / 0.98, rr / 0.98, 1);
      const wireIn = smooth(T.scanStart, T.scanStart + 400, t);
      const wireOut = 1 - smooth(T.dome + 100, T.dome + 550, t);
      wireMat.opacity = wireIn * wireOut * (0.5 + Math.random() * 0.12);

      // Glow behind the helmet
      glowMat.opacity = 0.1 * smooth(T.scanStart, T.dome + 500, t) + (locked ? Math.max(0, 1 - lt / 0.9) * 0.35 : 0);

      // Glint sweeping across the glossy surfaces
      const gp = clamp01((t - T.glint) / 650);
      sweep.position.set(-3.4 + gp * 6.8, 0.9, 2.3);
      sweep.intensity = gp > 0 && gp < 1 ? Math.sin(gp * Math.PI) * 22 : 0;

      // Turntable settle + idle float, camera push-in, lock shake, exit dolly
      const turn = easeOutCubic(clamp01((t - T.scanStart) / 2100));
      root.rotation.y = -1.05 * (1 - turn) + Math.sin(t * 0.0022) * 0.05 * turn;
      root.rotation.x = 0.1 * (1 - turn);
      root.position.y = Math.sin(t * 0.003) * 0.025;

      let cz = 7.0 - 0.9 * smooth(0, T.exit, t);
      let cy = 0.05;
      const ep = clamp01((t - T.exit) / T.exitLength);
      if (ep > 0) {
        cz = 6.1 - easeOutCubic(ep) * 1.3;
        cy = 0.05;
      }
      const shake = locked ? Math.max(0, 1 - lt / 0.4) * 0.02 : 0;
      camera.position.set((Math.random() - 0.5) * shake, cy + (Math.random() - 0.5) * shake, cz);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    frame();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [id, speed, startedAt, T, onFail]);

  return <div ref={mountRef} className="aspect-square w-[min(88vw,50vh,440px)]" />;
};

export default SuitUp3D;
