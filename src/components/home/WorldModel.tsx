"use client";

/**
 * WorldModel — Nucleus
 * --------------------
 * Scroll-scrubbed cinematic film (four physical-world clips drawn to <canvas>,
 * timeline driven by scroll, no loop). The film is a moody, subordinate
 * backdrop; the design and the grounded copy carry the page. Choreography is
 * written directly to the DOM in one rAF (no per-frame React renders).
 */

import { useEffect, useRef, useState } from "react";

export interface Clip { src: string; poster?: string }

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

function Mark({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
            <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1" opacity="0.8" />
            <circle cx="12" cy="12" r="2.4" fill="currentColor" />
        </svg>
    );
}

export default function WorldModel({ clips }: { clips: Clip[] }) {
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

        const activeIndex = (p: number) => Math.min(n - 1, Math.floor(p * n));
        const localProgress = (p: number, i: number) => clamp01(p * n - i);

        const draw = () => {
            const i = activeIndex(current.current);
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
            } catch { /* not ready */ }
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
        const loadTimeout = setTimeout(() => setLoaded(true), 6000);

        const applyBeat = (
            key: string, p: number,
            inS: number, inE: number, outS: number, outE: number,
            yEnter = 24, yExit = -24, blurMax = 8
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
            const i = activeIndex(p);
            safeSeek(i, localProgress(p, i) * (durations.current[i] || 8));
            draw();

            const chrome = beatRefs.current["chrome"];
            if (chrome) {
                const f = clamp01((p - 0.05) / 0.07);
                chrome.style.opacity = (1 - f * 0.0).toFixed(3); // chrome persists
            }

            applyBeat("hero", p, -1, 0, 0.10, 0.15, 0, -28, 10);
            applyBeat("idea", p, 0.18, 0.23, 0.31, 0.36);
            applyBeat("perception", p, 0.42, 0.47, 0.55, 0.60);
            applyBeat("grounded", p, 0.64, 0.69, 0.76, 0.81);
            applyBeat("close", p, 0.86, 0.91, 1.3, 1.4, 22, -22, 10);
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

    const eyebrow = "t-mono text-[10px] tracking-[0.34em] uppercase text-white/55";
    const beatWrap = "absolute inset-0 flex items-center justify-center px-7 [text-shadow:0_1px_36px_rgba(0,0,0,0.72),0_1px_3px_rgba(0,0,0,0.5)]";
    const headline = "t-display font-normal text-white leading-[1.12] tracking-[0.005em]";
    const body = "t-body font-light text-white/62 leading-[1.65]";

    /* small editorial label with a hairline rule */
    const Label = ({ children }: { children: React.ReactNode }) => (
        <div className="flex items-center justify-center gap-3 mb-6">
            <span className="h-px w-6 bg-white/25" />
            <span className={eyebrow}>{children}</span>
            <span className="h-px w-6 bg-white/25" />
        </div>
    );

    return (
        <div ref={containerRef} className="relative w-full" style={{ height: "620vh", background: "#000" }}>
            <div className="sticky top-0 h-svh w-full overflow-hidden bg-black">
                {/* film — moody, subordinate */}
                <div className="absolute inset-0">
                    {clips.map((c, i) => (
                        <video key={i} ref={(el) => { videoRefs.current[i] = el; }} src={c.src} poster={c.poster} muted playsInline preload="auto" crossOrigin="anonymous" className="absolute w-0 h-0 opacity-0" />
                    ))}
                    <canvas ref={canvasRef} className="block w-full h-full" style={{ filter: "brightness(0.6) contrast(1.06) saturate(0.9)" }} />
                </div>

                {/* cinematic scrim — keeps the film atmospheric and the type legible */}
                <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.15) 60%, rgba(0,0,0,0.72) 100%), radial-gradient(ellipse 70% 60% at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.4) 100%)" }} />
                {/* fine top hairline */}
                <div className="absolute top-0 left-0 right-0 h-px bg-white/8 z-30" />

                {/* chrome */}
                <div ref={setBeat("chrome")} className="absolute top-0 left-0 right-0 z-40 flex items-center justify-between px-6 sm:px-10 py-5">
                    <div className="flex items-center gap-2.5 text-white">
                        <Mark className="w-[18px] h-[18px]" />
                        <span className="t-body text-[15px] font-medium tracking-[0.01em]">Nucleus</span>
                    </div>
                    <a href="mailto:contact@withnucleus.ai" className="t-body text-[12.5px] font-medium px-4 py-2 rounded-full wm-glass text-white/90 hover:text-white transition-colors">
                        Request access
                    </a>
                </div>

                {/* 01 — hero */}
                <div ref={setBeat("hero")} className={beatWrap}>
                    <div className="max-w-2xl text-center">
                        <div className="inline-flex items-center gap-2 mb-8 px-3.5 py-1.5 rounded-full wm-glass">
                            <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                            <span className="t-mono text-[10px] tracking-[0.24em] uppercase text-white/70">The first world model</span>
                        </div>
                        <h1 className={headline + " text-5xl sm:text-7xl mb-7"}>
                            A model of <span className="italic">the world.</span>
                        </h1>
                        <p className={body + " text-base sm:text-[19px] max-w-xl mx-auto"}>
                            Nucleus predicts the next moment of reality — building a continuous, grounded
                            understanding of the physical world it observes.
                        </p>
                        <div className="mt-9 flex items-center justify-center gap-5">
                            <a href="mailto:contact@withnucleus.ai" className="t-body text-[13.5px] font-medium px-6 py-2.5 rounded-full bg-white text-black hover:opacity-90 transition-opacity">Request access</a>
                            <a href="/blog" className="t-body text-[13.5px] text-white/60 hover:text-white transition-colors">Read the research →</a>
                        </div>
                    </div>
                </div>

                {/* 02 — the idea */}
                <div ref={setBeat("idea")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>01 — The idea</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-7"}>
                            Language models predict the next token. Nucleus predicts the next <span className="italic">moment.</span>
                        </h2>
                        <p className={body + " text-base sm:text-lg max-w-xl mx-auto"}>
                            From an unbroken stream of perception, it learns what happens next — and in doing so
                            builds an internal model of the world: its objects, its dynamics, its cause and effect.
                        </p>
                    </div>
                </div>

                {/* 03 — perception */}
                <div ref={setBeat("perception")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>02 — Perception</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-7"}>
                            A live model of its <span className="italic">surroundings.</span>
                        </h2>
                        <p className={body + " text-base sm:text-lg max-w-xl mx-auto"}>
                            Nucleus perceives continuously, holding a persistent representation of the world over
                            time — grounded in what is actually there, not in text describing it.
                        </p>
                    </div>
                </div>

                {/* 04 — grounded intelligence */}
                <div ref={setBeat("grounded")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-2xl text-center">
                        <Label>03 — Grounded intelligence</Label>
                        <h2 className={headline + " text-3xl sm:text-5xl mb-7"}>
                            Reasoning and memory, tied to <span className="italic">reality.</span>
                        </h2>
                        <p className={body + " text-base sm:text-lg max-w-xl mx-auto"}>
                            The capabilities of today&apos;s largest models, anchored to the physical world it
                            observes — and able to act within it.
                        </p>
                    </div>
                </div>

                {/* 05 — close */}
                <div ref={setBeat("close")} className={beatWrap} style={{ opacity: 0 }}>
                    <div className="max-w-xl text-center">
                        <div className="flex justify-center mb-7"><Mark className="w-7 h-7 text-white/85" /></div>
                        <h2 className={headline + " text-4xl sm:text-6xl mb-6"}>
                            The first <span className="italic">world model.</span>
                        </h2>
                        <p className={body + " text-sm sm:text-base mb-9 max-w-md mx-auto"}>
                            We are building it now. If you are a researcher or partner, we would like to talk.
                        </p>
                        <div className="flex items-center justify-center gap-5">
                            <a href="mailto:contact@withnucleus.ai" className="t-body text-[13.5px] font-medium px-6 py-2.5 rounded-full bg-white text-black hover:opacity-90 transition-opacity">Request access</a>
                            <a href="/blog" className="t-body text-[13.5px] text-white/60 hover:text-white transition-colors">Read the research →</a>
                        </div>
                    </div>
                </div>

                {/* loading */}
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-700" style={{ opacity: loaded ? 0 : 1, pointerEvents: loaded ? "none" : "auto" }}>
                    <Mark className="w-7 h-7 text-white/70 animate-pulse" />
                </div>
            </div>
        </div>
    );
}
