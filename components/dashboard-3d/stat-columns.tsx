"use client";

import { useEffect, useRef, useState } from "react";
import type * as ThreeTypes from "three";

type Stat = { key: string; label: string; value: string; scale: string };

// الأرقام الأربعة كأعمدة مجسّمة: ارتفاع كل عمود = نسبة الرقم الحقيقي من الداتابيز.
// الأرقام نفسها نص فوق الكانفس — عشان القراية تفضل واضحة في كل الحالات.
export function StatColumns({ stats }: { stats: Stat[] }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"pending" | "webgl" | "css">("pending");

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let probe: WebGLRenderingContext | null = null;
    try {
      const test = document.createElement("canvas");
      probe = (test.getContext("webgl2") || test.getContext("webgl")) as unknown as WebGLRenderingContext | null;
    } catch {
      probe = null;
    }
    if (!probe) {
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-2, 2, 1.25, -1.25, 0.1, 20);
      camera.position.set(0, 0, 6);

      const group = new THREE.Group();
      scene.add(group);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.06, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x18243a, roughness: 0.6, metalness: 0.2 }),
      );
      base.position.y = -1.02;
      group.add(base);

      const values = stats.map((stat) => {
        const raw = Number(String(stat.value).replace(/[^\d.-]/g, ""));
        if (!Number.isFinite(raw)) return 0.25;
        if (stat.key === "watch") return Math.min(1, Math.max(0.08, raw / 12));
        return Math.min(1, Math.max(0.04, raw / 100));
      });

      const columns: { mesh: ThreeTypes.Mesh; cap: ThreeTypes.Mesh; target: number }[] = [];
      const columnMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x1b2a44,
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.8,
        clearcoatRoughness: 0.25,
      });
      const capMaterial = new THREE.MeshStandardMaterial({
        color: 0xd8b45f,
        emissive: new THREE.Color(0xd8b45f),
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.6,
      });

      stats.forEach((_, index) => {
        const x = 1.5 - index * 1.0;
        const geometry = new THREE.BoxGeometry(0.44, 1, 0.44);
        const mesh = new THREE.Mesh(geometry, columnMaterial);
        mesh.position.set(x, -0.99, 0);
        mesh.scale.y = 0.001;
        group.add(mesh);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.045, 0.5), capMaterial);
        cap.position.set(x, -0.99, 0);
        group.add(cap);

        columns.push({ mesh, cap, target: values[index] * 1.9 });
      });

      scene.add(new THREE.AmbientLight(0x9fb2d0, 0.9));
      const key = new THREE.DirectionalLight(0xffe9c4, 2.2);
      key.position.set(1.6, 3.4, 3.2);
      scene.add(key);
      const rimLight = new THREE.DirectionalLight(0x6f8bd6, 1.2);
      rimLight.position.set(-2.4, 1.2, 2);
      scene.add(rimLight);

      const resize = () => {
        const rect = host.getBoundingClientRect();
        renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      let visible = true;
      const io = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      });
      io.observe(host);

      const start = performance.now();
      const duration = reduced ? 1 : 900;
      const clock = new THREE.Clock();

      const render = () => {
        raf = requestAnimationFrame(render);
        if (!visible || document.hidden) return;
        const elapsed = performance.now() - start;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const idle = Math.sin(clock.getElapsedTime() * 0.6) * 0.02;

        for (const column of columns) {
          const height = Math.max(0.001, column.target * eased);
          column.mesh.scale.y = height;
          column.mesh.position.y = -0.99 + height / 2;
          column.cap.position.y = -0.99 + height;
        }
        group.rotation.y = idle * 0.6;
        renderer.render(scene, camera);
      };
      render();
      setMode("webgl");

      cleanup = () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
        io.disconnect();
        renderer.dispose();
      };
    })().catch(() => {
      if (!disposed) setMode("css");
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [stats]);

  return (
    <div>
      <p className="label-mono border-b border-line pb-2">NUMBERS</p>

      <div ref={hostRef} className="relative mt-2" style={{ height: 150 }}>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        {/* بديل CSS: أعمدة بسيطة بنفس النسب */}
        {mode === "css" ? (
          <div className="absolute inset-x-0 bottom-0 flex h-full items-end justify-between gap-2 px-1">
            {stats.map((stat) => {
              const raw = Number(String(stat.value).replace(/[^\d.-]/g, ""));
              const ratio = stat.key === "watch" ? Math.min(1, raw / 12) : Math.min(1, Math.max(0.04, (raw || 0) / 100));
              return (
                <div key={stat.key} className="flex-1">
                  <div className="mx-auto w-full max-w-[44px] bg-[#1b2a44]" style={{ height: `${Math.max(6, ratio * 120)}px` }}>
                    <div className="h-[3px] w-full bg-brand" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* الأرقام والتسميات — نص حقيقي فوق الرسم */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-4 gap-1">
          {stats.map((stat) => (
            <div key={stat.key} className="text-center">
              <p className="font-mono text-[13px] font-medium leading-none text-ink tnum">
                {stat.value}
                <span className="ms-0.5 text-[9px] text-muted">{stat.key === "watch" ? "س" : "%"}</span>
              </p>
              <p className="mt-1 truncate text-[9px] leading-tight text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 space-y-2 border-t border-line pt-3">
        {stats.map((stat) => (
          <p key={stat.key} className="text-[10px] leading-relaxed text-muted">
            <span className="text-ink/60">{stat.label}:</span> {stat.scale}
          </p>
        ))}
      </div>
    </div>
  );
}
