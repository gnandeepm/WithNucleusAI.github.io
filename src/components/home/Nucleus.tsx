"use client";

/**
 * Nucleus — premium editorial landing.
 * Fixed scroll-scrubbed canvas film (4 grainy clips, crossfaded by total page
 * scroll) behind normal-flow editorial sections. Corner-anchored nav, uppercase
 * Space Grotesk headlines with Instrument Serif italic accents and JetBrains Mono
 * markers, Reveal stagger. Dark, cinematic, restrained.
 */

import { useEffect, useRef, useState, ReactNode } from "react";
import { ArrowUpRight, ArrowDown, Share2 } from "lucide-react";

export interface Clip { src: string; poster?: string }
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/* ---------- Reveal (IntersectionObserver, replays on re-enter) ---------- */
function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const [vis, setVis] = useState(false);
    useEffect(() => {
        const el = ref.current; if (!el) return;
        const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { threshold: 0.18 });
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return (
        <div ref={ref} className={`transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${vis ? "translate-y-0 opacity-100 blur-0" : "translate-y-6 opacity-0 blur-[6px]"} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
            {children}
        </div>
    );
}

/* ---------- scroll-scrubbed fixed film ---------- */
function ScrollFilm({ clips }: { clips: Clip[] }) {
    const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const stageRef = useRef<HTMLDivElement>(null);
    const rafId = useRef(0);
    const target = useRef(0);
    const current = useRef(0);

    useEffect(() => {
        const n = clips.length;
        // anchors for each clip across total scroll; triangular crossfade between them
        const anchors = clips.map((_, i) => (n === 1 ? 0 : i / (n - 1)));
        const band = n > 1 ? 1 / (n - 1) : 1;

        // kick off muted autoplay (browser-native playback = no seek flicker/lag)
        const playAll = () => videoRefs.current.forEach((v) => { if (v) v.play().catch(() => {}); });
        playAll();
        const playTimer = setTimeout(playAll, 400);

        const computeTarget = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            target.current = max > 0 ? clamp01(window.scrollY / max) : 0;
        };

        const render = (p: number) => {
            const weights = anchors.map((a) => Math.max(0, 1 - Math.abs(p - a) / band));
            const sum = weights.reduce((s, w) => s + w, 0) || 1;
            for (let i = 0; i < n; i++) {
                const layer = layerRefs.current[i];
                if (layer) layer.style.opacity = (weights[i] / sum).toFixed(3);
            }
        };

        const tick = () => {
            rafId.current = requestAnimationFrame(tick);
            current.current += (target.current - current.current) * 0.1;
            if (Math.abs(target.current - current.current) < 0.0004) current.current = target.current;
            render(current.current);
        };

        const onMouse = (e: MouseEvent) => {
            if (window.innerWidth < 768 || !stageRef.current) return;
            const x = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
            const y = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
            stageRef.current.style.transform = `scale(1.06) translate3d(${(-x * 12).toFixed(1)}px, ${(-y * 12).toFixed(1)}px, 0)`;
        };

        computeTarget();
        current.current = target.current;
        render(current.current);
        window.addEventListener("scroll", computeTarget, { passive: true });
        window.addEventListener("mousemove", onMouse);
        // resume autoplay if the tab was throttled / on first interaction
        window.addEventListener("pointerdown", playAll, { once: true });
        rafId.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId.current);
            clearTimeout(playTimer);
            window.removeEventListener("scroll", computeTarget);
            window.removeEventListener("mousemove", onMouse);
            window.removeEventListener("pointerdown", playAll);
        };
    }, [clips]);

    return (
        <div className="fixed inset-0 -z-10 bg-[#0a0a0a] overflow-hidden" aria-hidden>
            <div ref={stageRef} className="absolute inset-0" style={{ transform: "scale(1.06)", transition: "transform 0.5s cubic-bezier(.15,.85,.35,1)", willChange: "transform" }}>
                {clips.map((c, i) => (
                    <div key={i} ref={(el) => { layerRefs.current[i] = el; }} className="absolute inset-0" style={{ opacity: i === 0 ? 1 : 0, willChange: "opacity" }}>
                        <video
                            ref={(el) => { videoRefs.current[i] = el; }}
                            src={c.src}
                            poster={c.poster}
                            muted loop playsInline autoPlay preload="auto"
                            className="absolute inset-0 w-full h-full object-cover"
                            style={{ filter: "brightness(0.9) contrast(1.02) saturate(1.16)" }}
                        />
                    </div>
                ))}
            </div>
            {/* light scrim — only top (nav) + bottom (headline) for contrast; centre stays bright */}
            <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.4) 80%, rgba(0,0,0,0.66) 100%)" }} />
            <div className="grain-overlay" style={{ position: "fixed" }} />
        </div>
    );
}

/* ---------- editorial bits ---------- */
const HEAD = "t-head font-medium uppercase leading-[1.02] tracking-[-0.02em] text-white text-[2.6rem] sm:text-6xl lg:text-7xl [text-shadow:0_2px_40px_rgba(0,0,0,0.6)]";
const ital = "t-display lowercase italic font-normal tracking-[0.01em] text-white/95";
const mono = "t-mono text-white/65";

function Marker({ a, n }: { a: string; n: string }) {
    return (
        <div className="flex items-center justify-between sm:justify-start sm:gap-12 w-full">
            <span className={`${mono} text-lg`}>( {a} )</span>
            <span className={`${mono} text-xs tracking-[0.1em]`}>[ {n} / 004 ]</span>
        </div>
    );
}

function PillCTA({ label, href = "mailto:contact@withnucleus.ai", className = "" }: { label: string; href?: string; className?: string }) {
    return (
        <a href={href} className={`block rounded-full border border-white/55 px-8 py-3 text-center t-mono text-[11px] uppercase tracking-[0.18em] text-white transition-all duration-300 hover:bg-white hover:text-black ${className}`}>{label}</a>
    );
}

const navItems = [
    { label: "approach", href: "/about" },
    { label: "research", href: "/blog" },
    { label: "company", href: "/about" },
    { label: "request access", href: "mailto:contact@withnucleus.ai" },
];

export default function Nucleus({ clips }: { clips: Clip[] }) {
    return (
        <div className="relative w-full text-white selection:bg-white/20">
            <ScrollFilm clips={clips} />

            {/* corner nav */}
            <div className="fixed left-5 top-5 sm:left-8 sm:top-7 md:left-12 z-50">
                <Reveal><a href="/" className="t-mono text-lg sm:text-xl md:text-2xl font-medium tracking-tight text-white drop-shadow-md">(NUCLEUS)</a></Reveal>
                <Reveal delay={150}><div className="mt-5 sm:mt-7 t-mono text-[10px] sm:text-xs text-white/55">[ WORLD MODEL ]</div></Reveal>
            </div>
            <nav className="fixed right-5 top-5 sm:right-8 sm:top-7 md:right-12 z-50">
                <ul className="flex flex-col items-end gap-1.5 sm:gap-2">
                    {navItems.map((it, i) => (
                        <li key={it.label}>
                            <Reveal delay={100 + i * 110}>
                                <a href={it.href} className="group flex items-center gap-1 t-mono text-xs sm:text-sm text-white/80 drop-shadow-md transition-colors duration-300 hover:text-white">
                                    {it.label}
                                    <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                </a>
                            </Reveal>
                        </li>
                    ))}
                </ul>
            </nav>

            {/* ░ HERO ░ */}
            <section className="relative flex min-h-svh flex-col justify-end">
                <div className="relative flex flex-col gap-10 px-5 pb-16 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:px-8 md:px-12 md:pb-20">
                    <h1 className="max-w-2xl">
                        <Reveal delay={100} className="block"><span className={`${HEAD} block pl-6 sm:pl-12`}>Predicting</span></Reveal>
                        <Reveal delay={220} className="block"><span className={`${HEAD} block`}>the next <span className={ital}>moment</span></span></Reveal>
                        <Reveal delay={340} className="block"><span className={`${HEAD} block pl-10 sm:pl-20`}>// of the</span></Reveal>
                        <Reveal delay={460} className="block"><span className={`${HEAD} block pl-16 sm:pl-32`}>physical world</span></Reveal>
                    </h1>

                    <div className="flex w-full max-w-xs flex-col items-start">
                        <Reveal delay={400} className="w-full mb-6 sm:mb-8"><Marker a="N" n="001" /></Reveal>
                        <Reveal delay={520}><p className="mb-6 sm:mb-8 t-body text-sm leading-relaxed text-white/85 drop-shadow-md">Nucleus is a world model. It learns by predicting what happens next — building a continuous, grounded understanding of reality.</p></Reveal>
                        <Reveal delay={640} className="w-full"><PillCTA label="Request access" /></Reveal>
                    </div>
                </div>

                <Reveal delay={760} className="absolute bottom-5 left-5 sm:bottom-6 sm:left-8 md:left-12">
                    <button aria-label="Share" className="text-white/80 hover:text-white transition-colors"><Share2 size={18} /></button>
                </Reveal>
                <Reveal delay={760} className="absolute bottom-5 left-1/2 -translate-x-1/2 sm:bottom-6">
                    <ArrowDown size={18} className="animate-bounce text-white/80" />
                </Reveal>
            </section>

            {/* ░ 02 — grounded ░ */}
            <section className="relative flex min-h-svh flex-col justify-center">
                <div className="flex flex-col gap-10 px-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:px-8 md:px-12">
                    <h2 className="max-w-xl">
                        <Reveal delay={80} className="block"><span className={`${HEAD} block`}>Learned from <span className={ital}>reality</span></span></Reveal>
                        <Reveal delay={200} className="block"><span className={`${HEAD} block pl-10 sm:pl-16`}>not text</span></Reveal>
                    </h2>
                    <div className="flex w-full max-w-xs flex-col items-start">
                        <Reveal delay={120} className="w-full mb-6"><Marker a="B" n="002" /></Reveal>
                        <Reveal delay={260}><p className="t-body text-sm leading-relaxed text-white/85 drop-shadow-md">Its understanding comes from the world itself — objects, motion, cause and effect. Not descriptions of reality, but reality.</p></Reveal>
                    </div>
                </div>
            </section>

            {/* ░ 03 — live model ░ */}
            <section className="relative flex min-h-svh flex-col justify-center">
                <div className="flex flex-col gap-10 px-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:px-8 md:px-12">
                    <h2 className="max-w-xl">
                        <Reveal delay={80} className="block"><span className={`${HEAD} block pl-6 sm:pl-16`}>A live model</span></Reveal>
                        <Reveal delay={200} className="block"><span className={`${HEAD} block`}>of the <span className={ital}>world</span></span></Reveal>
                    </h2>
                    <div className="flex w-full max-w-xs flex-col items-start">
                        <Reveal delay={120} className="w-full mb-6"><Marker a="C" n="003" /></Reveal>
                        <Reveal delay={260}><p className="t-body text-sm leading-relaxed text-white/85 drop-shadow-md">Always perceiving, it holds a persistent representation of its surroundings over time — and the reasoning and memory that follow.</p></Reveal>
                    </div>
                </div>
            </section>

            {/* ░ 04 — close ░ */}
            <section className="relative flex min-h-svh flex-col justify-center">
                <div className="flex flex-col gap-10 px-5 pb-20 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:px-8 md:px-12">
                    <h2 className="max-w-xl">
                        <Reveal delay={80} className="block"><span className={`${HEAD} block`}>The first</span></Reveal>
                        <Reveal delay={200} className="block"><span className={`${HEAD} block pl-10 sm:pl-20`}><span className={ital}>world model</span></span></Reveal>
                    </h2>
                    <div className="flex w-full max-w-xs flex-col items-start">
                        <Reveal delay={120} className="w-full mb-6"><Marker a="D" n="004" /></Reveal>
                        <Reveal delay={260}><p className="mb-6 t-body text-sm leading-relaxed text-white/85 drop-shadow-md">We are building it now. If you are a researcher or partner, we&apos;d like to talk.</p></Reveal>
                        <Reveal delay={380} className="w-full flex flex-col gap-3">
                            <PillCTA label="Request access" />
                            <PillCTA label="Read the research" href="/blog" className="border-white/25 text-white/75" />
                        </Reveal>
                    </div>
                </div>
            </section>
        </div>
    );
}
