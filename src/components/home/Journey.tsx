"use client";

/**
 * Journey — Nucleus
 * -----------------
 * One unbroken, scroll-scrubbed journey through spaces — indoors, the world
 * outside, the lab, then space — drawn to a <canvas> with crossfade transitions
 * so it reads as a single uncut shot. The film is grainy and filmic; the design
 * is restrained liquid-glass. Grounded copy. One rAF, no per-frame React renders.
 */

import { useEffect, useRef, useState } from "react";

export interface Clip { src: string; poster?: string }

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const TRANS = 0.16; // fraction of each segment used to crossfade into the next

function Mark({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
            <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1" opacity="0.85" />
            <circle cx="12" cy="12" r="2.4" fill="currentColor" />
        </svg>
    );
}

export default function Journey({ clips }: { clips: Clip[] }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const offscreenRef = useRef<HTMLCanvasElement | null>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const beatRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const setBeat = (k: string) => (el: HTMLDivElement | null) => { beatRefs.current[k] = el; };

    const [loaded, setLoaded] = useState(false);

    const target = useRef(0);
    const current = useRef(0);
    const rafId = useRef(0);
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

        const dur = (i: number) => durations.current[i] || 8;

        const drawClip = (i: number, alpha: number) => {
            const v = videoRefs.current[i];
            if (!v || v.readyState < 2) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const cW = canvas.width / dpr, cH = canvas.height / dpr;
            if (!cW || !cH) return;
            const vW = v.videoWidth || 1920, vH = v.videoHeight || 1080;
            const vA = vW / vH, cA = cW / cH;
            let dW = cW, dH = cH, oX = 0, oY = 0;
            if (vA > cA) { dW = cH * vA; oX = (cW - dW) / 2; } else { dH = cW / vA; oY = (cH - dH) / 2; }
            const ctx = canvas.getContext("2d"); if (!ctx) return;
            ctx.globalAlpha = alpha;
            try { ctx.drawImage(v, oX * dpr, oY * dpr, dW * dpr, dH * dpr); } catch { /* not ready */ }
            ctx.globalAlpha = 1;
        };

        const draw = () => {
            const p = current.current;
            const fpos = p * n;
            let i = Math.min(n - 1, Math.floor(fpos));
            const frac = clamp01(fpos - i);
            const ctx = canvas.getContext("2d"); if (!ctx) return;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // base clip
            drawClip(i, 1);
            // crossfade into next near the end of a segment
            if (i < n - 1 && frac > 1 - TRANS) {
                const a = (frac - (1 - TRANS)) / TRANS;
                drawClip(i + 1, a);
            }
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
            const d = dur(i);
            const clamped = Math.max(0, Math.min(t, d - 0.05));
            if (Math.abs(v.currentTime - clamped) < 0.012) return;
            if (seeking.current[i]) { pending.current[i] = clamped; return; }
            seeking.current[i] = true; pending.current[i] = -1;
            try { v.currentTime = clamped; } catch { seeking.current[i] = false; }
        };

        clips.forEach((_, i) => {
            const v = videoRefs.current[i]; if (!v) return;
            v.addEventListener("seeked", () => {
                seeking.current[i] = false;
                draw();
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
        const loadTimeout = setTimeout(() => setLoaded(true), 6000);

        const applyBeat = (
            key: string, p: number, inS: number, inE: number, outS: number, outE: number,
            yEnter = 22, yExit = -22, blurMax = 8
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
            // scrub the relevant clips
            const fpos = p * n;
            const i = Math.min(n - 1, Math.floor(fpos));
            const frac = clamp01(fpos - i);
            safeSeek(i, frac * dur(i));
            if (i < n - 1 && frac > 1 - TRANS) safeSeek(i + 1, 0.05 * dur(i + 1));
            draw();

            applyBeat("hero", p, -1, 0, 0.07, 0.12, 0, -26, 10);
            applyBeat("perception", p, 0.13, 0.17, 0.20, 0.24);
            applyBeat("grounded", p, 0.31, 0.36, 0.44, 0.48);
            applyBeat("objective", p, 0.56, 0.61, 0.69, 0.73);
            applyBeat("close", p, 0.83, 0.88, 1.3, 1.4, 22, -22, 10);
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

        resize();
        onScroll();
        current.current = target.current;
        render();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", resize);
        rafId.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId.current);
            clearTimeout(loadTimeout);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", resize);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clips]);

    const beatWrap = "absolute inset-0 flex items-center justify-center px-7 [text-shadow:0_1px_40px_rgba(0,0,0,0.72),0_1px_3px_rgba(0,0,0,0.5)]";
    const headline = "t-display font-normal text-white leading-[1.12] tracking-[0.004em]";
    const body = "t-body font-light text-white/64 leading-[1.65]";

    const Label = ({ children }: { children: React.ReactNode }) => (
        <div className="flex items-center justify-center gap-3 mb-6">
            <span className="h-px w-6 bg-white/25" />
            <span className="t-mono text-[10px] tracking-[0.34em] uppercase text-white/55">{children}</span>
            <span className="h-px w-6 bg-white/25" />
        </div>
    );

    return (
        <div ref={containerRef} className="relative w-full" style={{ height: "700vh", background: "#000" }}>
            <div className="sticky top-0 h-svh w-full overflow-hidden bg-black">
                {/* the journey */}
                <div className="absolute inset-0">
                    {clips.map((c, i) => (
                        <video key={i} ref={(el) => { videoRefs.current[i] = el; }} src={c.src} poster={c.poster} muted playsInline preload="auto" crossOrigin="anonymous" className="absolute w-0 h-0 opacity-0" />
                    ))}
                    <canvas ref={canvasRef} className="block w-full h-full" style={{ filter: "brightness(0.66) contrast(1.05) saturate(0.94)" }} />
                </div>

                {/* scrim + grain */}
                <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.12) 24%, rgba(0,0,0,0.12) 60%, rgba(0,0,0,0.7) 100%), radial-gradient(ellipse 72% 62% at 50% 50%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.38) 100%)" }} />
                <div className="grain-overlay" />

                {/* nav — floating glass pill */}
                <div className="absolute top-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl">
                    <div className="liquid-glass rounded-full flex items-center justify-between pl-5 pr-2 py-2">
                        <div className="flex items-center gap-2.5 text-white">
                            <Mark className="w-[17px] h-[17px]" />
                            <span className="t-body text-[14px] font-medium tracking-[0.01em]">Nucleus</span>
                        </div>
                        <div className="hidden sm:flex items-center gap-7 t-body text-[13px] text-white/65">
                            <a href="/blog" className="hover:text-white transition-colors">Research</a>
                            <a href="/about" className="hover:text-white transition-colors">Approach</a>
                            <a href="/about" className="hover:text-white transition-colors">Company</a>
                        </div>
                        <a href="mailto:contact@withnucleus.ai" className="t-body text-[12.5px] font-medium px-4 py-2 rounded-full bg-white text-black hover:opacity-90 transition-opacity">Request access</a>
                    </div>
                </div>

                {/* hero */}
                <div ref={setBeat("hero")} className={beatWrap}>
                    <div className="max-w-2xl text-center">
                        <div className="inline-flex items-center gap-2 mb-8 px-3.5 py-1.5 rounded-full liquid-glass">
                            <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                            <span className="t-mono text-[10px] tracking-[0.24em] uppercase text-white/75">The first world model</span>
                        </div>
                        <h1 className={headline + " text-5xl sm:text-7xl mb-7"}>
                            A model of <span className="italic">the world.</span>
                        </h1>
                        <p className={body + " text-base sm:text-[19px] max-w-xl mx-auto"}>
                            Nucleus predicts the next moment of reality — a continuous, grounded understanding of
                            the physical world.
                        </p>
                        <div className="mt-9 flex items-center justify-center gap-5">
                            <a href="mailto:contact@withnucleus.ai" className="t-body text-[13.5px] font-medium px-6 py-2.5 rounded-full bg-white text-black hover:opacity-90 transition-opacity">Request access</a>
                            <a href="/blog" className="t-body text-[13.5px] text-white/65 hover:text-white transition-colors">Read the research →</a>
                        </div>
                    </div>
                </div>

                {/* 01 perception (indoor) */}
                <div ref={setBeat("perception")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>01 — Perception</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-6"}>It perceives the world as one unbroken <span className="italic">stream.</span></h2>
                        <p className={body + " text-base sm:text-lg max-w-lg mx-auto"}>Moment to moment, without pause — the way perception actually works.</p>
                    </div>
                </div>

                {/* 02 grounded (park) */}
                <div ref={setBeat("grounded")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>02 — Grounded</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-6"}>Learned from reality, <span className="italic">not text.</span></h2>
                        <p className={body + " text-base sm:text-lg max-w-lg mx-auto"}>Its understanding comes from the physical world itself — objects, motion, cause and effect.</p>
                    </div>
                </div>

                {/* 03 objective (lab) */}
                <div ref={setBeat("objective")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>03 — Objective</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-6"}>One objective: predict the next <span className="italic">moment.</span></h2>
                        <p className={body + " text-base sm:text-lg max-w-xl mx-auto"}>From it, an internal model of the world emerges — and with it, reasoning and memory grounded in what is real.</p>
                    </div>
                </div>

                {/* close (space) */}
                <div ref={setBeat("close")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <div className="flex justify-center mb-7"><Mark className="w-7 h-7 text-white/85" /></div>
                        <h2 className={headline + " text-4xl sm:text-6xl mb-6"}>One model — from your room to the <span className="italic">frontier.</span></h2>
                        <p className={body + " text-sm sm:text-base mb-9 max-w-md mx-auto"}>We are building it now. If you are a researcher or partner, we&apos;d like to talk.</p>
                        <div className="flex items-center justify-center gap-5">
                            <a href="mailto:contact@withnucleus.ai" className="t-body text-[13.5px] font-medium px-6 py-2.5 rounded-full bg-white text-black hover:opacity-90 transition-opacity">Request access</a>
                            <a href="/blog" className="t-body text-[13.5px] text-white/65 hover:text-white transition-colors">Read the research →</a>
                        </div>
                    </div>
                </div>

                {/* loading */}
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black transition-opacity duration-700" style={{ opacity: loaded ? 0 : 1, pointerEvents: loaded ? "none" : "auto" }}>
                    <Mark className="w-7 h-7 text-white/70 animate-pulse" />
                </div>
            </div>
        </div>
    );
}
