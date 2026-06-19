"use client";

/**
 * ScrollStory — Nucleus
 * ---------------------
 * A pinned, scroll-SCRUBBED cinematic experience. Three ultra clips
 * (perception → latent → always-on) are drawn to a <canvas>; scroll position
 * drives video.currentTime (no autoplay loop), so the film advances and reverses
 * with the scroll and holds on chosen frames at each story beat. Content beats
 * are choreographed by scroll progress (opacity / translate / blur), written
 * directly to the DOM in a single rAF (no per-frame React renders).
 *
 * Technique adapted from a scroll-scrubbed canvas reference; theme + story are
 * original to Nucleus: an intelligence that learns from continuous perception.
 */

import { useEffect, useRef, useState } from "react";

export interface Clip { src: string; poster?: string }

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export default function ScrollStory({ clips }: { clips: Clip[] }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const offscreenRef = useRef<HTMLCanvasElement | null>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const bgRef = useRef<HTMLDivElement>(null);

    // beat refs
    const beatRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const setBeat = (k: string) => (el: HTMLDivElement | null) => { beatRefs.current[k] = el; };

    const [loaded, setLoaded] = useState(false);

    // progress
    const target = useRef(0);
    const current = useRef(0);
    const rafId = useRef(0);

    // seek bookkeeping
    const durations = useRef<number[]>([]);
    const seeking = useRef<boolean[]>([]);
    const pending = useRef<number[]>([]);

    useEffect(() => {
        const n = clips.length;
        durations.current = new Array(n).fill(0);
        seeking.current = new Array(n).fill(false);
        pending.current = new Array(n).fill(-1);

        const canvas = canvasRef.current!;
        const meta = new Array(n).fill(false);

        const activeIndex = (p: number) => Math.min(n - 1, Math.floor(p * n));
        const localProgress = (p: number, i: number) => clamp01(p * n - i);

        const draw = () => {
            const p = current.current;
            const i = activeIndex(p);
            const v = videoRefs.current[i];
            if (!v || v.readyState < 2) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const cW = canvas.width / dpr, cH = canvas.height / dpr;
            if (!cW || !cH) return;
            const vW = v.videoWidth || 1920, vH = v.videoHeight || 1080;
            const vA = vW / vH, cA = cW / cH;
            let dW = cW, dH = cH, oX = 0, oY = 0;
            if (vA > cA) { dW = cH * vA; oX = (cW - dW) / 2; } else { dH = cW / vA; oY = (cH - dH) / 2; }
            if (!offscreenRef.current) offscreenRef.current = document.createElement("canvas");
            const off = offscreenRef.current;
            if (off.width !== canvas.width || off.height !== canvas.height) { off.width = canvas.width; off.height = canvas.height; }
            const oc = off.getContext("2d"); if (!oc) return;
            try {
                oc.setTransform(dpr, 0, 0, dpr, 0, 0);
                oc.clearRect(0, 0, cW, cH);
                oc.drawImage(v, oX, oY, dW, dH);
                const ctx = canvas.getContext("2d"); if (!ctx) return;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(off, 0, 0);
            } catch { /* frame not ready */ }
        };

        const resize = () => {
            const parent = canvas.parentElement; if (!parent) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = parent.clientWidth * dpr;
            canvas.height = parent.clientHeight * dpr;
            canvas.style.width = parent.clientWidth + "px";
            canvas.style.height = parent.clientHeight + "px";
            draw();
        };

        const safeSeek = (i: number, t: number) => {
            const v = videoRefs.current[i]; if (!v) return;
            const dur = durations.current[i] || v.duration || 8;
            const clamped = Math.max(0, Math.min(t, dur - 0.05));
            if (Math.abs(v.currentTime - clamped) < 0.012) return;
            if (seeking.current[i]) { pending.current[i] = clamped; return; }
            seeking.current[i] = true; pending.current[i] = -1;
            try { v.currentTime = clamped; } catch { seeking.current[i] = false; }
        };

        clips.forEach((_, i) => {
            const v = videoRefs.current[i]; if (!v) return;
            v.addEventListener("seeked", () => {
                seeking.current[i] = false;
                if (i === activeIndex(current.current)) draw();
                if (pending.current[i] >= 0) { const t = pending.current[i]; pending.current[i] = -1; safeSeek(i, t); }
            });
            const onMeta = () => {
                const d = v.duration;
                if (d && !isNaN(d) && d !== Infinity && d > 0) {
                    durations.current[i] = d;
                    if (!meta[i]) { meta[i] = true; if (meta.every(Boolean)) setLoaded(true); }
                }
            };
            v.addEventListener("loadedmetadata", onMeta);
            v.addEventListener("canplay", onMeta);
            if (v.readyState >= 1) onMeta();
        });
        // fallback: never hang on the loader
        const loadTimeout = setTimeout(() => setLoaded(true), 6000);

        // ── choreography ──
        const applyBeat = (
            key: string, p: number,
            inS: number, inE: number, outS: number, outE: number,
            yEnter = 40, yExit = -40, blurMax = 12
        ) => {
            const el = beatRefs.current[key]; if (!el) return;
            let op: number, ty: number, bl: number;
            if (p < inS) { op = 0; ty = yEnter; bl = blurMax; }
            else if (p < inE) { const r = (p - inS) / (inE - inS); op = r; ty = yEnter * (1 - r); bl = blurMax * (1 - r); }
            else if (p <= outS) { op = 1; ty = 0; bl = 0; }
            else if (p < outE) { const r = (p - outS) / (outE - outS); op = 1 - r; ty = yExit * r; bl = blurMax * r; }
            else { op = 0; ty = yExit; bl = blurMax; }
            el.style.opacity = op.toFixed(3);
            el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
            el.style.filter = bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : "none";
            el.style.pointerEvents = op > 0.6 ? "auto" : "none";
            el.style.visibility = op > 0.004 ? "visible" : "hidden";
        };

        const render = () => {
            const p = current.current;
            // scrub the active clip to its local progress
            const i = activeIndex(p);
            safeSeek(i, localProgress(p, i) * (durations.current[i] || 8));
            draw();

            // top chrome fades out after the hero
            const chrome = beatRefs.current["chrome"];
            if (chrome) {
                const f = clamp01((p - 0.04) / 0.08);
                chrome.style.opacity = (1 - f).toFixed(3);
                chrome.style.pointerEvents = f > 0.9 ? "none" : "auto";
            }

            applyBeat("hero", p, -1, 0, 0.08, 0.14, 0, -50, 14);
            applyBeat("perception", p, 0.16, 0.22, 0.29, 0.34);
            applyBeat("prediction", p, 0.37, 0.43, 0.50, 0.55);
            applyBeat("always", p, 0.57, 0.62, 0.65, 0.70);

            // applications: container + staggered cards
            applyBeat("apps", p, 0.71, 0.75, 0.88, 0.92, 30, -30, 10);
            applyBeat("app1", p, 0.73, 0.78, 0.88, 0.92, 36, -20, 12);
            applyBeat("app2", p, 0.76, 0.81, 0.88, 0.92, 36, -20, 12);
            applyBeat("app3", p, 0.79, 0.84, 0.88, 0.92, 36, -20, 12);

            applyBeat("signoff", p, 0.92, 0.96, 1.2, 1.3, 40, -40, 14);
        };

        const tick = () => {
            rafId.current = requestAnimationFrame(tick);
            current.current += (target.current - current.current) * 0.09;
            if (Math.abs(target.current - current.current) < 0.0004) current.current = target.current;
            render();
        };

        const onScroll = () => {
            const el = containerRef.current; if (!el) return;
            const max = el.scrollHeight - window.innerHeight;
            target.current = max > 0 ? clamp01(window.scrollY / max) : 0;
        };

        const onMouse = (e: MouseEvent) => {
            const x = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
            const y = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
            if (bgRef.current) bgRef.current.style.transform = `translate3d(${(-x * 18).toFixed(1)}px, ${(-y * 18).toFixed(1)}px, 0)`;
        };

        resize();
        onScroll();
        current.current = target.current;
        render();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", resize);
        window.addEventListener("mousemove", onMouse);
        rafId.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId.current);
            clearTimeout(loadTimeout);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", resize);
            window.removeEventListener("mousemove", onMouse);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clips]);

    const eyebrow = "t-mono text-[10px] sm:text-[11px] tracking-[0.4em] uppercase text-white/45";
    const beatWrap = "absolute inset-0 flex items-center justify-center px-6 will-change-[transform,opacity,filter]";

    return (
        <div ref={containerRef} className="relative w-full" style={{ height: "560vh", background: "#000" }}>
            <div className="sticky top-0 h-svh w-full overflow-hidden bg-black">
                {/* scrubbed film */}
                <div ref={bgRef} className="absolute inset-[-4%] w-[108%] h-[108%]" style={{ transition: "transform 0.4s cubic-bezier(.15,.85,.35,1)" }}>
                    {clips.map((c, i) => (
                        <video key={i} ref={(el) => { videoRefs.current[i] = el; }} src={c.src} poster={c.poster} muted playsInline preload="auto" crossOrigin="anonymous" className="absolute w-0 h-0 opacity-0" />
                    ))}
                    <canvas ref={canvasRef} className="block w-full h-full" />
                </div>

                {/* legibility scrim */}
                <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 78% 64% at 50% 50%, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.12) 46%, rgba(0,0,0,0) 78%), linear-gradient(to bottom, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.55) 100%)" }} />

                {/* top chrome */}
                <div ref={setBeat("chrome")} className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 sm:px-10 py-5 sm:py-7">
                    <div className="flex items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logo.webp" alt="" className="w-5 h-5 opacity-90 drop-shadow-[0_0_10px_rgba(150,196,255,0.4)]" />
                        <span className="t-display text-[17px] font-semibold tracking-[-0.01em] text-white">Nucleus</span>
                    </div>
                    <a href="mailto:contact@withnucleus.ai" className="t-mono text-[11px] tracking-[0.12em] uppercase px-4 py-2 rounded-full glass text-white hover:text-[rgb(150,196,255)] transition-colors">
                        Request access
                    </a>
                </div>

                {/* ── BEATS ── */}

                {/* hero */}
                <div ref={setBeat("hero")} className={beatWrap}>
                    <div className="max-w-4xl text-center" style={{ textShadow: "0 2px 40px rgba(0,0,0,0.6)" }}>
                        <p className={eyebrow + " mb-6"}>General Intelligence</p>
                        <h1 className="t-display font-semibold text-white leading-[1.03] tracking-[-0.03em] text-[2.6rem] sm:text-6xl lg:text-7xl">
                            Intelligence that learns by<br className="hidden sm:block" /> living alongside you.
                        </h1>
                        <p className="t-body mt-7 text-base sm:text-xl text-white/65 max-w-xl mx-auto leading-relaxed">
                            Nucleus perceives your world continuously — and gets better every moment.
                        </p>
                    </div>
                </div>

                {/* perception */}
                <div ref={setBeat("perception")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-3xl text-center" style={{ textShadow: "0 2px 40px rgba(0,0,0,0.6)" }}>
                        <p className={eyebrow + " mb-6"}>01 — Perception</p>
                        <h2 className="t-display font-semibold text-white leading-[1.08] tracking-[-0.02em] text-[2rem] sm:text-5xl">
                            It perceives the world the way you do.
                        </h2>
                        <p className="t-body mt-6 text-base sm:text-lg text-white/60 max-w-xl mx-auto leading-relaxed">
                            A continuous stream of sight, sound, and context — never paused, never forgotten.
                        </p>
                    </div>
                </div>

                {/* prediction */}
                <div ref={setBeat("prediction")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-3xl text-center" style={{ textShadow: "0 2px 40px rgba(0,0,0,0.6)" }}>
                        <p className={eyebrow + " mb-6"}>02 — How it learns</p>
                        <h2 className="t-display font-semibold text-white leading-[1.08] tracking-[-0.02em] text-[2rem] sm:text-5xl">
                            It learns by predicting<br className="hidden sm:block" /> what comes next.
                        </h2>
                        <p className="t-body mt-6 text-base sm:text-lg text-white/60 max-w-xl mx-auto leading-relaxed">
                            Moment to moment, Nucleus anticipates the next — building a deep, lifelong understanding of your world.
                        </p>
                    </div>
                </div>

                {/* always-on */}
                <div ref={setBeat("always")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-3xl text-center" style={{ textShadow: "0 2px 40px rgba(0,0,0,0.6)" }}>
                        <p className={eyebrow + " mb-6"}>03 — Always on</p>
                        <h2 className="t-display font-semibold text-white leading-[1.08] tracking-[-0.02em] text-[2rem] sm:text-5xl">
                            It keeps learning<br className="hidden sm:block" /> while you sleep.
                        </h2>
                        <p className="t-body mt-6 text-base sm:text-lg text-white/60 max-w-xl mx-auto leading-relaxed">
                            Always with you, always improving — an intelligence that never switches off.
                        </p>
                    </div>
                </div>

                {/* applications */}
                <div ref={setBeat("apps")} className="absolute inset-0 flex flex-col items-center justify-center px-6 will-change-[transform,opacity,filter]" style={{ opacity: 0 }}>
                    <p className={eyebrow + " mb-10"}>04 — In your day</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl w-full">
                        {[
                            { k: "app1", t: "Anticipates", d: "Your morning, prepared before you ask — schedule, messages, the day ahead." },
                            { k: "app2", t: "Remembers", d: "Total recall of everything you've seen, read, and said." },
                            { k: "app3", t: "Acts", d: "Quietly handles the busywork across your apps, in the background." },
                        ].map((a) => (
                            <div key={a.k} ref={setBeat(a.k)} className="glass rounded-2xl p-7 text-left" style={{ opacity: 0 }}>
                                <div className="w-9 h-9 rounded-lg glass flex items-center justify-center mb-6">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[rgb(150,196,255)] shadow-[0_0_12px_rgba(150,196,255,0.9)]" />
                                </div>
                                <h3 className="t-display text-xl font-semibold text-white mb-2">{a.t}</h3>
                                <p className="t-body text-[13.5px] text-white/55 leading-relaxed">{a.d}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* sign-off */}
                <div ref={setBeat("signoff")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-3xl text-center" style={{ textShadow: "0 2px 40px rgba(0,0,0,0.6)" }}>
                        <h2 className="t-display font-semibold text-white leading-[1.05] tracking-[-0.025em] text-[2.3rem] sm:text-6xl">
                            It knows all that you know.<br /><span className="c-accent">And much more.</span>
                        </h2>
                        <div className="mt-10 flex items-center justify-center gap-4">
                            <a href="mailto:contact@withnucleus.ai" className="t-body text-[14px] font-medium px-7 py-3 rounded-full bg-white text-black hover:scale-[1.03] transition-transform">
                                Request access
                            </a>
                            <a href="/about" className="t-body text-[14px] text-white/65 hover:text-white transition-colors">About →</a>
                        </div>
                        <p className="t-mono text-[10px] tracking-[0.35em] uppercase text-white/30 mt-14">Nucleus — General Intelligence</p>
                    </div>
                </div>

                {/* loading */}
                <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black transition-opacity duration-700" style={{ opacity: loaded ? 0 : 1, pointerEvents: loaded ? "none" : "auto" }}>
                    <div className="w-10 h-10 rounded-full border border-white/15 border-t-white/70 animate-spin" />
                    <p className="t-mono text-[10px] tracking-[0.35em] uppercase text-white/35 mt-5">Nucleus</p>
                </div>
            </div>
        </div>
    );
}
