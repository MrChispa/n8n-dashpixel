"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type BloodExports = {
  memory: WebAssembly.Memory;
  blood_alloc: (size: number, align: number) => number;
  blood_free: (ptr: number, size: number) => void;
  blood_init: (ptr: number, len: number, width: number, height: number) => void;
  blood_step: (
    ptr: number,
    len: number,
    time: number,
    dt: number,
    width: number,
    height: number,
    mouseX: number,
    mouseY: number,
    mouseActive: number,
  ) => void;
};

const PARTICLE_OPTIONS = [1200, 2500, 5000];
const PALETTE = ["#67e8f9", "#818cf8", "#f472b6", "#fbbf24", "#34d399", "#e2e8f0"];

export default function BloodLabPage() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportsRef = useRef<BloodExports | null>(null);
  const ptrRef = useRef<number>(0);
  const bytesRef = useRef<number>(0);
  const countRef = useRef<number>(2500);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 1 });
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const pausedRef = useRef<boolean>(false);
  const trailsRef = useRef<boolean>(true);
  const rafRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  const [count, setCount] = useState(2500);
  const [paused, setPaused] = useState(false);
  const [trails, setTrails] = useState(true);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [wasmBytes, setWasmBytes] = useState(0);

  const resizeBuffer = useCallback((nextCount: number) => {
    const ex = exportsRef.current;
    if (!ex) return;
    const bytes = nextCount * 4 * 4;
    if (ptrRef.current && bytesRef.current) {
      try {
        ex.blood_free(ptrRef.current, bytesRef.current);
      } catch {}
    }
    const ptr = ex.blood_alloc(bytes, 16) >>> 0;
    ptrRef.current = ptr;
    bytesRef.current = bytes;
    countRef.current = nextCount;
    const { w, h } = sizeRef.current;
    if (w > 0 && h > 0) ex.blood_init(ptr, nextCount * 4, w, h);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let lastFpsAt = performance.now();
    let frames = 0;

    const init = async () => {
      try {
        const res = await fetch("/lab/blood-poc.wasm", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        setWasmBytes(buf.byteLength);
        const { instance } = await WebAssembly.instantiate(buf, {});
        if (cancelled) return;
        const ex = instance.exports as unknown as BloodExports;
        exportsRef.current = ex;
        sizeRef.current = {
          w: wrapRef.current?.clientWidth || 800,
          h: wrapRef.current?.clientHeight || 600,
          dpr: Math.min(2, window.devicePixelRatio || 1),
        };
        resizeBuffer(countRef.current);
        setStatus("ready");
      } catch (e) {
        if (cancelled) return;
        setStatus("error");
        setError(e instanceof Error ? e.message : String(e));
      }
    };

    void init();

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return () => { cancelled = true; };

    const syncSize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w: rect.width, h: rect.height, dpr };
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ex = exportsRef.current;
      if (ex && ptrRef.current) {
        ex.blood_init(ptrRef.current, countRef.current * 4, rect.width, rect.height);
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);

    const onMove = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = { x: ev.clientX - rect.left, y: ev.clientY - rect.top, active: true };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    const onDown = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = { x: ev.clientX - rect.left, y: ev.clientY - rect.top, active: true };
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerleave", onLeave);

    const frame = (now: number) => {
      rafRef.current = requestAnimationFrame(frame);
      frames += 1;
      if (now - lastFpsAt >= 500) {
        setFps(Math.round((frames * 1000) / (now - lastFpsAt)));
        frames = 0;
        lastFpsAt = now;
      }
      const ex = exportsRef.current;
      const ctx = canvas.getContext("2d");
      const ptr = ptrRef.current;
      const n = countRef.current;
      const { w, h, dpr } = sizeRef.current;
      if (!ex || !ctx || !ptr || w <= 0 || h <= 0) return;

      if (!pausedRef.current) {
        const dt = 0.016;
        timeRef.current += dt;
        const p = pointerRef.current;
        ex.blood_step(
          ptr,
          n * 4,
          timeRef.current,
          dt,
          w,
          h,
          p.active ? p.x : 0,
          p.active ? p.y : 0,
          p.active ? 1 : 0,
        );
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (trailsRef.current) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, w, h);
      }
      ctx.globalCompositeOperation = "lighter";
      const data = new Float32Array(ex.memory.buffer, ptr, n * 4);
      const size = n > 4000 ? 1.15 : n > 2000 ? 1.35 : 1.6;
      for (let c = 0; c < PALETTE.length; c++) {
        ctx.fillStyle = PALETTE[c];
        for (let i = c; i < n; i += PALETTE.length) {
          const base = i * 4;
          ctx.fillRect(data[base], data[base + 1], size, size);
        }
      }
      ctx.globalCompositeOperation = "source-over";
    };

    rafRef.current = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerleave", onLeave);
      const ex = exportsRef.current;
      if (ex && ptrRef.current && bytesRef.current) {
        try { ex.blood_free(ptrRef.current, bytesRef.current); } catch {}
      }
      ptrRef.current = 0;
      bytesRef.current = 0;
    };
  }, [resizeBuffer]);

  useEffect(() => { countRef.current = count; }, [count]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { trailsRef.current = trails; }, [trails]);

  const changeCount = (next: number) => {
    setCount(next);
    countRef.current = next;
    resizeBuffer(next);
  };

  const reset = () => {
    const ex = exportsRef.current;
    if (ex && ptrRef.current) {
      const { w, h } = sizeRef.current;
      ex.blood_init(ptrRef.current, countRef.current * 4, w, h);
      timeRef.current = 0;
    }
  };

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-[#020617] text-slate-100 md:h-[100dvh]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.10),transparent_45%),radial-gradient(circle_at_18%_82%,rgba(129,140,248,0.12),transparent_40%),radial-gradient(circle_at_82%_18%,rgba(244,114,182,0.08),transparent_38%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div ref={wrapRef} className="pointer-events-none absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-3 p-4 md:p-6">
        <div className="pointer-events-auto rounded-none border border-cyan-300/20 bg-slate-950/70 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
            <span className="inline-block h-2 w-2 bg-cyan-300 shadow-[0_0_12px_#67e8f9]" />
            Blood Lab
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight md:text-2xl">Particle Field · WASM</h1>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Física en <span className="text-slate-200">Blood 0.0.26</span> compilada a WebAssembly; render en Canvas 2D.
            Mové el mouse para interactuar con el campo.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-none border border-slate-700/60 bg-slate-950/70 p-2 text-xs backdrop-blur-md">
          <span className="border border-cyan-400/25 bg-cyan-400/10 px-2 py-1 font-mono text-cyan-200">
            {status === "ready" ? "WASM READY" : status === "error" ? "WASM ERROR" : "LOADING…"}
          </span>
          <span className="border border-slate-700 px-2 py-1 font-mono text-slate-300">{wasmBytes ? `${(wasmBytes / 1024).toFixed(1)} KB` : "—"}</span>
          <span className="border border-slate-700 px-2 py-1 font-mono text-slate-300">{fps} FPS</span>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 md:p-6">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-none border border-slate-700/60 bg-slate-950/75 p-2 text-xs backdrop-blur-md">
          <span className="px-1 text-slate-400">Partículas</span>
          {PARTICLE_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => changeCount(n)}
              className={`border px-2.5 py-1 font-mono transition-colors ${
                count === n
                  ? "border-cyan-300/50 bg-cyan-300/15 text-cyan-200"
                  : "border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500"
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-none border border-slate-700/60 bg-slate-950/75 p-2 text-xs backdrop-blur-md">
          <button
            onClick={() => setPaused((p) => !p)}
            className={`border px-3 py-1 transition-colors ${
              paused ? "border-amber-300/50 bg-amber-300/10 text-amber-200" : "border-slate-700 text-slate-200 hover:border-slate-500"
            }`}
          >
            {paused ? "Reanudar" : "Pausar"}
          </button>
          <button
            onClick={() => setTrails((t) => !t)}
            className={`border px-3 py-1 transition-colors ${
              trails ? "border-violet-300/50 bg-violet-300/10 text-violet-200" : "border-slate-700 text-slate-200 hover:border-slate-500"
            }`}
          >
            Estelas: {trails ? "ON" : "OFF"}
          </button>
          <button onClick={reset} className="border border-slate-700 px-3 py-1 text-slate-200 transition-colors hover:border-slate-500">
            Reiniciar
          </button>
        </div>
      </div>

      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 p-6">
          <div className="max-w-md border border-rose-400/30 bg-rose-950/30 p-5 text-sm text-rose-100">
            <p className="font-semibold">No se pudo cargar el módulo WASM de Blood</p>
            <p className="mt-2 font-mono text-xs text-rose-200/80">{error}</p>
            <p className="mt-3 text-xs text-rose-200/70">
              Regeneralo con <span className="font-mono">pnpm blood:build</span> y verificá que{" "}
              <span className="font-mono">public/lab/blood-poc.wasm</span> exista.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
