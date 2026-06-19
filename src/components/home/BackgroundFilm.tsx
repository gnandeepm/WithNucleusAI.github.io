"use client";

/**
 * BackgroundFilm
 * --------------
 * A single fixed cinematic backdrop that morphs continuously as you scroll —
 * the visual spine of the homepage story. Each clip is anchored to its matching
 * story section (via [data-film="i"]); as that section reaches viewport centre
 * its clip reaches full strength, crossfading from the previous one. So the
 * film and the scroll are one motion: void → emergence → recursion → resolve.
 *
 * Performance: opacities are written directly in a scroll-driven rAF (no React
 * re-renders); off-frame clips are paused so at most two decoders run at once.
 */

import { useEffect, useRef } from "react";

export interface FilmClip {
    src: string;
    /** poster still shown instantly (and if autoplay is blocked) */
    poster?: string;
}

export default function BackgroundFilm({ clips }: { clips: FilmClip[] }) {
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
    const scrimRef = useRef<HTMLDivElement>(null);
    const rafId = useRef(0);
    const anchors = useRef<number[]>([]);
    const target = useRef(0);
    const current = useRef(0);

    useEffect(() => {
        const n = clips.length;
        if (!n) return;

        const measure = () => {
            const vh = window.innerHeight;
            const max = document.documentElement.scrollHeight - vh;
            const els = Array.from(document.querySelectorAll<HTMLElement>("[data-film]")).sort(
                (a, b) => Number(a.dataset.film) - Number(b.dataset.film)
            );
            const a = els.map((el) => {
                const rect = el.getBoundingClientRect();
                const centerDoc = window.scrollY + rect.top + rect.height / 2;
                return Math.max(0, Math.min(max, centerDoc - vh / 2));
            });
            anchors.current = a.length === n ? a : clips.map((_, i) => (max * i) / Math.max(1, n - 1));
        };

        const computeTarget = () => { target.current = window.scrollY; };

        const weightsFor = (y: number) => {
            const a = anchors.current;
            const w = new Array(a.length).fill(0);
            if (y <= a[0]) { w[0] = 1; return w; }
            if (y >= a[a.length - 1]) { w[a.length - 1] = 1; return w; }
            for (let i = 0; i < a.length - 1; i++) {
                if (y >= a[i] && y <= a[i + 1]) {
                    const t = (y - a[i]) / Math.max(1, a[i + 1] - a[i]);
                    const s = t * t * (3 - 2 * t); // smoothstep
                    w[i] = 1 - s;
                    w[i + 1] = s;
                    break;
                }
            }
            return w;
        };

        const render = (y: number) => {
            const weights = weightsFor(y);
            for (let i = 0; i < n; i++) {
                const o = weights[i];
                const layer = layerRefs.current[i];
                const vid = videoRefs.current[i];
                if (layer) layer.style.opacity = o.toFixed(3);
                if (vid) {
                    if (o < 0.02) {
                        if (!vid.paused) vid.pause();
                    } else if (vid.paused) {
                        vid.play().catch(() => {});
                    }
                }
            }
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const p = max > 0 ? y / max : 0;
            if (scrimRef.current) scrimRef.current.style.opacity = (0.5 + 0.3 * p).toFixed(3);
        };

        const tick = () => {
            rafId.current = requestAnimationFrame(tick);
            current.current += (target.current - current.current) * 0.12;
            if (Math.abs(target.current - current.current) < 0.5) current.current = target.current;
            render(current.current);
        };

        // try hard to start playback (muted autoplay; fall back to first interaction)
        const playAll = () => {
            videoRefs.current.forEach((v, i) => {
                if (!v) return;
                if (i === 0 || !layerRefs.current[i] || Number(layerRefs.current[i]!.style.opacity) > 0.02) {
                    v.play().catch(() => {});
                }
            });
        };
        const onInteract = () => { playAll(); };

        measure();
        computeTarget();
        current.current = target.current;
        render(current.current);
        playAll();
        const t = setTimeout(() => { measure(); playAll(); }, 400);

        const onScroll = () => computeTarget();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure);
        window.addEventListener("pointerdown", onInteract, { once: true });
        window.addEventListener("keydown", onInteract, { once: true });
        rafId.current = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId.current);
            clearTimeout(t);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", measure);
            window.removeEventListener("pointerdown", onInteract);
            window.removeEventListener("keydown", onInteract);
        };
    }, [clips]);

    return (
        <div className="fixed inset-0 -z-10 bg-black pointer-events-none" aria-hidden>
            {clips.map((clip, i) => (
                <div
                    key={i}
                    ref={(el) => { layerRefs.current[i] = el; }}
                    className="absolute inset-0 bg-center bg-cover"
                    style={{
                        opacity: i === 0 ? 1 : 0,
                        willChange: "opacity",
                        backgroundImage: clip.poster ? `url(${clip.poster})` : undefined,
                        filter: "brightness(1.12) saturate(1.12)",
                    }}
                >
                    <video
                        ref={(el) => { videoRefs.current[i] = el; }}
                        className="w-full h-full object-cover"
                        src={clip.src}
                        poster={clip.poster}
                        muted
                        loop
                        playsInline
                        preload="auto"
                        autoPlay
                    />
                </div>
            ))}

            {/* legibility scrim — soft centre vignette for text over the bright core,
                plus top (nav) and bottom (footer) gradients; edges stay vivid */}
            <div
                ref={scrimRef}
                className="absolute inset-0"
                style={{
                    opacity: 0.7,
                    background:
                        "radial-gradient(ellipse 75% 62% at 50% 48%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 45%, rgba(0,0,0,0) 78%), linear-gradient(to bottom, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 64%, rgba(0,0,0,0.4) 90%, rgba(0,0,0,0.72) 100%)",
                }}
            />
        </div>
    );
}
