"use client";

import { motion } from "framer-motion";
import Image from "next/image";

/**
 * Retro Mac-window banner for the /image page.
 *
 * Adapted from the Figma "Create Nucleus-Image Header" design. Just the
 * window itself (title bar, logo tile, title + tagline) — floats on whatever
 * background the parent page provides.
 */
export default function NucleusImageBanner() {
    return (
        <div className="w-full flex justify-center px-4 sm:px-6">
            <motion.div
                initial={{ y: -30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block max-w-full"
            >
                {/* Mac-style window */}
                <div
                    className="bg-[#FAFAFA] relative text-left"
                    style={{
                        boxShadow: `
                            0 0 0 1px rgba(0,0,0,0.08),
                            0 0 0 2px #000,
                            0 1px 2px rgba(0,0,0,0.08),
                            0 2px 4px rgba(0,0,0,0.08),
                            0 4px 8px rgba(0,0,0,0.08),
                            0 8px 16px rgba(0,0,0,0.12),
                            0 16px 32px rgba(0,0,0,0.1)
                        `,
                    }}
                >
                    {/* Title bar */}
                    <div className="h-9 bg-gradient-to-b from-[#EBEBEB] via-[#DCDCDC] to-[#CECECE] border-b-2 border-black flex items-center px-4 gap-2 relative">
                        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent opacity-60" />
                        <div className="flex gap-2">
                            {[
                                { fill: "#FF5F57", border: "#D84942" },
                                { fill: "#FFBD2E", border: "#DFA123" },
                                { fill: "#28CA41", border: "#1FA733" },
                            ].map((c, i) => (
                                <motion.div
                                    key={i}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="w-[13px] h-[13px] rounded-full shadow-sm cursor-pointer"
                                    style={{
                                        backgroundColor: c.fill,
                                        border: `1px solid ${c.border}`,
                                        boxShadow:
                                            "inset 0 1px 0 rgba(255,255,255,0.3), 0 1px 2px rgba(0,0,0,0.2)",
                                    }}
                                />
                            ))}
                        </div>
                        <div className="flex-1 flex justify-center">
                            <span
                                className="text-[10px] tracking-[0.15em] opacity-50 select-none"
                                style={{
                                    fontFamily: "var(--font-space-mono), monospace",
                                    fontWeight: 700,
                                }}
                            >
                                NUCLEUS_IMG
                            </span>
                        </div>
                        <div className="w-[72px]" />
                    </div>

                    {/* Content area */}
                    <div className="p-6 sm:p-8 lg:p-10 flex items-center gap-5 sm:gap-7 lg:gap-8">
                        {/* Icon tile */}
                        <motion.div
                            whileHover={{ scale: 1.02, rotateY: 3, rotateX: -2 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="relative group shrink-0"
                            style={{ perspective: "1200px" }}
                        >
                            <div
                                className="relative bg-gradient-to-br from-[#0F0F0F] via-[#0A0A0A] to-[#000] p-4 sm:p-5 lg:p-6"
                                style={{
                                    boxShadow: `
                                        inset 0 1px 0 rgba(255,255,255,0.08),
                                        inset 0 2px 12px rgba(255,255,255,0.06),
                                        inset 0 -2px 8px rgba(0,0,0,0.5),
                                        0 0 0 1.5px #1A1A1A,
                                        0 0 0 3px #000,
                                        0 6px 0 #0F0F0F,
                                        0 6px 0 #000,
                                        0 8px 16px rgba(0,0,0,0.35),
                                        0 12px 24px rgba(0,0,0,0.2)
                                    `,
                                    transformStyle: "preserve-3d",
                                }}
                            >
                                <motion.div
                                    initial={{ scale: 0.85, opacity: 0, rotateZ: -10 }}
                                    animate={{ scale: 1, opacity: 1, rotateZ: 0 }}
                                    transition={{
                                        duration: 0.7,
                                        delay: 0.3,
                                        ease: [0.34, 1.56, 0.64, 1],
                                    }}
                                    className="relative w-[48px] h-[48px] sm:w-[60px] sm:h-[60px] lg:w-[72px] lg:h-[72px]"
                                    style={{
                                        filter:
                                            "drop-shadow(0 4px 12px rgba(255,255,255,0.25)) drop-shadow(0 2px 4px rgba(255,255,255,0.15))",
                                    }}
                                >
                                    <Image
                                        src="/logo.webp"
                                        alt="Nucleus"
                                        fill
                                        sizes="72px"
                                        className="object-contain"
                                        priority
                                    />
                                </motion.div>
                            </div>
                            {/* Pixel accent */}
                            <motion.div
                                initial={{ scale: 0, rotate: -90 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{
                                    duration: 0.5,
                                    delay: 0.55,
                                    type: "spring",
                                    stiffness: 400,
                                }}
                                className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#00FF41] border-[2.5px] border-black"
                                style={{
                                    boxShadow:
                                        "0 0 16px rgba(0,255,65,0.7), 0 0 4px rgba(0,255,65,1), inset 0 0 6px rgba(255,255,255,0.4)",
                                }}
                            />
                            <div className="absolute -inset-2 bg-[#00FF41] opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-[0.15] pointer-events-none" />
                        </motion.div>

                        {/* Text */}
                        <div className="flex flex-col gap-2 sm:gap-3 min-w-0">
                            <motion.h1
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                transition={{
                                    duration: 0.8,
                                    delay: 0.25,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                                className="tracking-[-0.03em] leading-[0.88] select-none whitespace-nowrap"
                                style={{
                                    fontFamily: "var(--font-syne), sans-serif",
                                    fontWeight: 800,
                                    color: "#0A0A0A",
                                    fontSize: "clamp(1.5rem, 5vw, 4.5rem)",
                                    textShadow:
                                        "3.5px 3.5px 0 #00FF41, 3.5px 3.5px 20px rgba(0,255,65,0.35), 0 0 40px rgba(0,255,65,0.1)",
                                    WebkitTextStroke: "0.5px rgba(0,0,0,0.08)",
                                }}
                            >
                                Nucleus-Image
                            </motion.h1>
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.7,
                                    delay: 0.52,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                                className="flex items-center gap-2 sm:gap-3 ml-0.5"
                            >
                                <motion.div
                                    animate={{
                                        opacity: [0.35, 1, 0.35],
                                        scale: [0.95, 1.2, 0.95],
                                    }}
                                    transition={{
                                        duration: 2.8,
                                        repeat: Infinity,
                                        ease: "easeInOut",
                                        times: [0, 0.5, 1],
                                    }}
                                    className="w-[5px] h-[5px] bg-[#00FF41] rounded-full shrink-0"
                                    style={{
                                        boxShadow:
                                            "0 0 8px #00FF41, 0 0 16px rgba(0,255,65,0.5), 0 0 24px rgba(0,255,65,0.2)",
                                    }}
                                />
                                <span
                                    className="text-[9px] sm:text-[10px] opacity-30 select-none uppercase"
                                    style={{
                                        fontFamily: "var(--font-space-mono), monospace",
                                        fontWeight: 400,
                                        letterSpacing: "0.8px",
                                    }}
                                >
                                    1st Sparse MOE Diffusion Transformer
                                </span>
                            </motion.div>
                        </div>
                    </div>

                    {/* Bottom shimmer stripe */}
                    <div className="h-3 bg-gradient-to-b from-transparent to-black/5 relative overflow-hidden">
                        <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: "200%" }}
                            transition={{
                                duration: 3,
                                delay: 0.8,
                                ease: "easeInOut",
                            }}
                            className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-black/10 to-transparent"
                        />
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
