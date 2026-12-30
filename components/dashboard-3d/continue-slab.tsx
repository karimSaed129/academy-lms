"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type * as ThreeTypes from "three";

type SlabProps = {
  moduleTitle: string;
  lessonTitle: string;
  courseTitle: string;
  progressPct: number;
  positionLabel: string;
  dueLabel: string;
  href: string;
};

// كارت «كمّل من» مجسّم: بلاطة زجاج بانكسار حقيقي (transmission) على الديسكتوب.
// على الموبايل أو لو WebGL مش متاح أو reduced-motion: نفس الكارت بتدرّج وميل CSS.
export function ContinueSlab(props: SlabProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"pending" | "webgl" | "css">("pending");
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.innerWidth < 768;
    let probe: WebGLRenderingContext | null = null;
    try {
      const test = document.createElement("canvas");
      probe = (test.getContext("webgl2") || test.getContext("webgl")) as unknown as WebGLRenderingContext | null;
    } catch {
      probe = null;
    }

    if (reduced || narrow || !probe) {
      setMode("css");
      return;
    }

    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
      camera.position.set(0, 0.35, 5.4);
      camera.lookAt(0, 0, 0);

      // خلفية جوه المشهد — الزجاج محتاج حاجة وراه يعكسها ويكسرها
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 14),
        new THREE.MeshBasicMaterial({ color: 0x0a1220 }),
      );
      back.position.z = -4.2;
      scene.add(back);

      const glowCanvas = document.createElement("canvas");
      glowCanvas.width = 256;
      glowCanvas.height = 256;
      const ctx = glowCanvas.getContext("2d");
      if (ctx) {
        const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
        gradient.addColorStop(0, "rgba(216,180,95,0.55)");
        gradient.addColorStop(0.45, "rgba(216,180,95,0.16)");
        gradient.addColorStop(1, "rgba(216,180,95,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
      }
      const glowTexture = new THREE.CanvasTexture(glowCanvas);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 9),
        new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }),
      );
      glow.position.set(-2.6, 1.9, -3.4);
      scene.add(glow);

      const grid = new THREE.GridHelper(18, 26, 0x2a3b57, 0x1b2942);
      grid.position.set(0, -2.1, -1.6);
      grid.rotation.x = Math.PI / 2.6;
      scene.add(grid);

      const shape = new THREE.Shape();
      const w = 4.9;
      const h = 2.6;
      const r = 0.24;
      shape.moveTo(-w / 2 + r, -h / 2);
      shape.lineTo(w / 2 - r, -h / 2);
      shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      shape.lineTo(w / 2, h / 2 - r);
      shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      shape.lineTo(-w / 2 + r, h / 2);
      shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      shape.lineTo(-w / 2, -h / 2 + r);
      shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 3,
        curveSegments: 16,
      });
      geometry.center();

      const material = new THREE.MeshPhysicalMaterial({
        color: 0x24344f,
        metalness: 0.25,
        roughness: 0.07,
        ior: 1.45,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.42,
      });

      const slab = new THREE.Mesh(geometry, material);
      const group = new THREE.Group();
      group.add(slab);

      // طبقة تانية أعمق ورا البلاطة — عمق مش زخرفة
      const backPlate = new THREE.Mesh(
        geometry,
        new THREE.MeshPhysicalMaterial({
          color: 0x18243a,
          roughness: 0.3,
          metalness: 0.1,
          transparent: true,
          opacity: 0.5,
        }),
      );
      backPlate.position.set(0.06, -0.06, -0.42);
      backPlate.scale.setScalar(0.985);
      group.add(backPlate);

      // حرف جولد رفيع حوالين البلاطة
      const rim = new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({ color: 0xd8b45f, transparent: true, opacity: 0.55 }),
      );
      group.add(rim);
      scene.add(group);

      scene.add(new THREE.AmbientLight(0x8fa4c8, 0.7));
      const key = new THREE.DirectionalLight(0xffe6b0, 2.1);
      key.position.set(-3, 4, 4);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0x6f8bd6, 1.1);
      fill.position.set(4, -2, 3);
      scene.add(fill);
      const edge = new THREE.PointLight(0xd8b45f, 12, 9);
      edge.position.set(2.6, 1.8, 2.2);
      scene.add(edge);

      const state = { rx: 0, ry: 0, tx: 0, ty: 0 };
      const onMove = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        state.tx = py * 0.07;
        state.ty = px * 0.11;
      };
      const onLeave = () => {
        state.tx = 0;
        state.ty = 0;
      };
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);

      const resize = () => {
        const rect = host.getBoundingClientRect();
        const width = Math.max(1, rect.width);
        const height = Math.max(1, rect.height);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        // نخلي البلاطة تملا الكارت (مع هامش صغير) بدل ما تبقى مستطيل صغير في النص
        const visibleHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
        const visibleWidth = visibleHeight * camera.aspect;
        const k = Math.min((visibleWidth * 0.95) / w, (visibleHeight * 0.88) / h);
        group.scale.setScalar(k);
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      let visible = true;
      const io = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      });
      io.observe(host);

      const clock = new THREE.Clock();
      let lastPaint = 0;
      const render = () => {
        raf = requestAnimationFrame(render);
        if (!visible || document.hidden) return;
        const now = performance.now();
        if (now - lastPaint < 32) return;
        lastPaint = now;
        const t = clock.getElapsedTime();
        state.rx += (state.tx - state.rx) * 0.08;
        state.ry += (state.ty - state.ry) * 0.08;
        group.rotation.x = state.rx + Math.sin(t * 0.5) * 0.02;
        group.rotation.y = state.ry;
        group.position.y = Math.sin(t * 0.7) * 0.05;
        renderer.render(scene, camera);
      };
      render();
      setMode("webgl");

      cleanup = () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
        io.disconnect();
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerleave", onLeave);
        geometry.dispose();
        material.dispose();
        rim.geometry.dispose();
        (rim.material as ThreeTypes.Material).dispose();
        glowTexture.dispose();
        renderer.dispose();
      };
    })().catch(() => {
      if (!disposed) setMode("css");
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  // ميل الموبايل: CSS 3D خفيف، لو الجهاز بيدعمه من غير طلب إذن
  useEffect(() => {
    if (mode !== "css") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onOrient = (event: DeviceOrientationEvent) => {
      const beta = event.beta ?? 0;
      const gamma = event.gamma ?? 0;
      setTilt({ x: Math.max(-12, Math.min(12, (beta - 45) * 0.25)), y: Math.max(-14, Math.min(14, gamma * 0.3)) });
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [mode]);

  return (
    <section
      ref={hostRef}
      className="relative overflow-hidden rounded-[14px] border border-[#e7e9ee]/10 bg-[#0b1220]"
      style={{ minHeight: 240 }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* بديل CSS: يظهر لو WebGL مش متاح أو الموبايل */}
      {mode !== "webgl" ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-200 ease-out"
          style={{
            transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            background:
              "radial-gradient(120% 90% at 12% 0%, rgba(216,180,95,0.16), transparent 55%), linear-gradient(152deg, rgba(24,34,52,0.95), rgba(11,17,29,0.98))",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.4)",
          }}
        />
      ) : null}

      <div className="relative flex min-h-[240px] flex-col justify-between p-5 sm:p-6">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] tracking-[0.18em] text-[#e7e9ee]/40">CONTINUE</span>
          <span className="font-mono text-[10px] text-[#e7e9ee]/45 tnum">{props.progressPct}%</span>
        </div>

        <div className="mt-4">
          <p className="text-[11px] text-[#e7e9ee]/45">{props.moduleTitle}</p>
          <h2 className="mt-1 max-w-lg text-[20px] font-bold leading-snug text-[#e7e9ee] sm:text-[24px]">
            {props.lessonTitle}
          </h2>
        </div>

        <div className="mt-4">
          <div className="h-px w-full bg-[#e7e9ee]/15">
            <div className="h-px bg-[#e7e9ee]/75" style={{ width: `${props.progressPct}%` }} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={props.href}
              className="bg-brand px-4 py-2 text-[12px] font-bold text-[#111726] transition hover:bg-brand-dark"
            >
              كمّل من <span className="font-mono tnum">{props.positionLabel}</span>
            </Link>
            <span className="text-[11px] text-[#e7e9ee]/45">{props.courseTitle}</span>
          </div>
          <p className="mt-3 font-mono text-[10px] tracking-[0.08em] text-[#e7e9ee]/35">{props.dueLabel}</p>
        </div>
      </div>
    </section>
  );
}
