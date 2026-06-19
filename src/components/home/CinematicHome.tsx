"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Post } from "@/lib/posts";
import Typewriter from "@/components/Typewriter";
import MiniBlogCard from "@/components/MiniBlogCard";

/* ---------- shared motion primitive ---------- */
function Reveal({
    children,
    delay = 0,
    y = 26,
    className,
}: {
    children: ReactNode;
    delay?: number;
    y?: number;
    className?: string;
}) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            className={className}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y, filter: "blur(12px)" }}
            whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            {children}
        </motion.div>
    );
}

const gold = "text-[rgb(222,182,122)]";
const blue = "text-[rgb(150,180,210)]";

/* ---------- chapter kicker ---------- */
function Kicker({ index, label }: { index: string; label: string }) {
    return (
        <div className="flex items-center justify-center gap-3 mb-7 sm:mb-9">
            <span className="font-mono-pro text-[10px] sm:text-[11px] tracking-[0.35em] text-white/40">{index}</span>
            <span className="h-px w-8 bg-white/20" />
            <span className="font-mono-pro text-[10px] sm:text-[11px] tracking-[0.35em] uppercase text-white/55">{label}</span>
        </div>
    );
}

export default function CinematicHome({ posts }: { posts: Post[] }) {
    return (
        <div
            className="relative w-full font-sans-pro text-white"
            style={{ textShadow: "0 1px 26px rgba(0,0,0,0.5), 0 0 2px rgba(0,0,0,0.35)" }}
        >
            {/* ════════ 01 · HERO ════════ */}
            <section data-film="0" className="relative min-h-svh flex flex-col items-center justify-center px-6">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, filter: "blur(8px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                    className="mb-10 sm:mb-14"
                >
                    <div className="relative">
                        <div className="absolute inset-0 blur-2xl opacity-40 bg-[radial-gradient(circle,rgba(222,182,122,0.55),transparent_70%)]" />
                        <Image
                            src="/logo.webp"
                            alt="Nucleus"
                            width={120}
                            height={120}
                            className="relative w-14 h-14 sm:w-20 sm:h-20 opacity-90 drop-shadow-[0_0_24px_rgba(222,182,122,0.35)]"
                            priority
                        />
                    </div>
                </motion.div>

                <div className="[&_*]:drop-shadow-[0_2px_24px_rgba(0,0,0,0.55)]">
                    <Typewriter />
                </div>

                {/* scroll cue */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 2.4, duration: 1.2 }}
                    className="absolute bottom-9 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
                >
                    <span className="font-mono-pro text-[8px] sm:text-[9px] tracking-[0.4em] uppercase text-white/35">Scroll</span>
                    <motion.span
                        animate={{ y: [0, 7, 0], opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                        className="block w-px h-9 bg-gradient-to-b from-white/50 to-transparent"
                    />
                </motion.div>
            </section>

            {/* ════════ 02 · EMERGENCE ════════ */}
            <section data-film="1" className="relative min-h-svh flex items-center justify-center px-6 py-28 sm:py-40">
                <div className="max-w-3xl mx-auto text-center">
                    <Reveal>
                        <Kicker index="01" label="Emergence" />
                    </Reveal>

                    <Reveal delay={0.05}>
                        <p className="text-xl sm:text-3xl leading-[1.5] font-light text-white/85 mb-12 sm:mb-16">
                            Systems with very simple rules can produce unexpectedly complex behavior when scaled.
                        </p>
                    </Reveal>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-14 sm:mb-20">
                        {[
                            { a: "Ants", b: "individually dumb,", c: "colony = intelligent" },
                            { a: "Neurons", b: "individually simple,", c: "brain = consciousness" },
                            { a: "Transformers", b: "simple next-token prediction =", c: "intelligence-like behavior" },
                        ].map((it, i) => (
                            <Reveal key={it.a} delay={0.1 + i * 0.1}>
                                <div className="glass rounded-2xl px-5 py-6 h-full flex flex-col items-center justify-center gap-1.5 text-center">
                                    <span className={`font-mono-pro text-[10px] tracking-[0.3em] uppercase ${i === 1 ? blue : gold}`}>{it.a}</span>
                                    <span className="text-[12px] sm:text-[13px] text-white/50 leading-snug">{it.b}</span>
                                    <span className="text-[13px] sm:text-[14px] text-white/80 leading-snug">{it.c}</span>
                                </div>
                            </Reveal>
                        ))}
                    </div>

                    <Reveal delay={0.15}>
                        <p className="font-display italic text-3xl sm:text-5xl text-white tracking-tight">
                            This is the idea of emergence.
                        </p>
                    </Reveal>
                </div>
            </section>

            {/* ════════ 03 · RECURSION ════════ */}
            <section data-film="2" className="relative min-h-svh flex items-center justify-center px-6 py-28 sm:py-40">
                <div className="max-w-3xl mx-auto text-center">
                    <Reveal>
                        <Kicker index="02" label="Recursion" />
                    </Reveal>
                    <Reveal delay={0.05}>
                        <p className="text-lg sm:text-2xl leading-[1.7] font-light text-white/80">
                            Ada Lovelace saw that a simple computational substrate could represent{" "}
                            <span className={`font-medium ${gold}`}>logic</span> and all forms of{" "}
                            <span className={`font-medium ${blue}`}>memory</span>. Turing and his peers saw that logic
                            itself could construct an <span className={`font-medium ${blue}`}>initial state of mind</span> —
                            and a reward-driven process that enables <span className={`font-medium ${gold}`}>learning</span>.
                        </p>
                    </Reveal>
                </div>
            </section>

            {/* ════════ 04 · THESIS (climax) ════════ */}
            <section data-film="3" className="relative min-h-svh flex items-center justify-center px-6 py-28 sm:py-44">
                <div className="max-w-4xl mx-auto text-center">
                    <Reveal>
                        <Kicker index="03" label="Thesis" />
                    </Reveal>
                    <Reveal delay={0.05}>
                        <p className="text-base sm:text-xl leading-[1.7] font-light text-white/65 mb-8 sm:mb-10">
                            The next step function in general intelligence will not come from a fictional design yet to be
                            found.
                        </p>
                    </Reveal>
                    <Reveal delay={0.12}>
                        <h2 className="font-display text-4xl sm:text-6xl lg:text-7xl leading-[1.05] tracking-tight text-white mb-10 sm:mb-14">
                            It will come from a better arrangement of the building blocks{" "}
                            <span className="italic text-gold">already at hand.</span>
                        </h2>
                    </Reveal>
                    <Reveal delay={0.2}>
                        <p className="max-w-2xl mx-auto text-sm sm:text-lg leading-[1.8] font-light text-white/55">
                            We are engineering a core commodity that scales beautifully on its own — where and how it fits
                            in the world are fundamental factors of its design.
                        </p>
                    </Reveal>
                </div>
            </section>

            {/* ════════ 05 · RESEARCH ════════ */}
            <section className="relative px-6 py-24 sm:py-32">
                <div className="max-w-2xl mx-auto">
                    <Reveal>
                        <div className="flex items-center justify-center gap-3 mb-12 sm:mb-16">
                            <span className="font-mono-pro text-[10px] tracking-[0.35em] text-white/40">04</span>
                            <span className="h-px w-8 bg-white/20" />
                            <span className="font-mono-pro text-[10px] tracking-[0.35em] uppercase text-white/55">Research</span>
                        </div>
                    </Reveal>
                    <div className="flex flex-col gap-1">
                        {posts.map((post, i) => (
                            <Reveal key={post.slug} delay={i * 0.08}>
                                <MiniBlogCard post={post} index={i} />
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* ════════ 06 · SIGN-OFF ════════ */}
            <section className="relative px-6 pb-28 sm:pb-40 pt-4">
                <Reveal>
                    <div className="glass-strong rounded-[1.75rem] max-w-3xl mx-auto px-8 py-14 sm:px-14 sm:py-20 text-center">
                        <p className="font-display italic text-2xl sm:text-4xl text-white/95 leading-tight mb-8">
                            Building the next generation of General Intelligence.
                        </p>
                        <div className="flex items-center justify-center gap-4">
                            <Link
                                href="mailto:contact@withnucleus.ai"
                                className="glass-strong rounded-full px-6 py-2.5 text-[13px] font-medium text-white hover:text-gold transition-colors"
                            >
                                Get in touch
                            </Link>
                            <Link
                                href="/about"
                                className="text-[13px] font-medium text-white/70 hover:text-white transition-colors"
                            >
                                About Nucleus →
                            </Link>
                        </div>
                    </div>
                </Reveal>
            </section>
        </div>
    );
}
