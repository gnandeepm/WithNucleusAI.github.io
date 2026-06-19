"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { getIntroPlayed, setIntroPlayed } from "./IntroOverlay";

export default function TopNav() {
  const pathname = usePathname();
  const [introDone, setIntroDone] = useState(() => getIntroPlayed());

  const isVisible = useMemo(() => {
    if (typeof window !== "undefined") {
      return pathname !== "/" || introDone;
    }
    return pathname !== "/";
  }, [pathname, introDone]);

  useEffect(() => {
    const handleIntroDone = () => setIntroDone(true);
    window.addEventListener('intro-done', handleIntroDone);

    if (pathname !== '/') {
      setIntroPlayed();
    }

    return () => window.removeEventListener('intro-done', handleIntroDone);
  }, [pathname, introDone]);

  const navItems = [
    { href: '/', label: 'Home' },
    { href: '/blog', label: 'Blog' },
    { href: '/image', label: 'Image' },
  ];

  // The homepage is a full-screen immersive experience with its own chrome.
  if (pathname === "/") return null;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-1000 ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    >
      <div className="backdrop-blur-xl bg-white/[0.015] border-b border-white/[0.07] dark:border-white/[0.07]">
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-7 sm:py-3">
          <Link href="/" className="flex items-center gap-2.5 no-underline transition-opacity duration-200 hover:opacity-60">
            <Image src="/logo.webp" alt="Nucleus" width={40} height={40}
              className="invert dark:invert-0 w-5 h-5 drop-shadow-[0_0_10px_rgba(222,182,122,0.25)]"
            />
            <span className="font-mono-pro text-[13px] font-semibold text-black dark:text-white tracking-[0.16em] uppercase">Nucleus</span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = item.href === pathname;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`font-mono-pro text-[11px] tracking-[0.12em] uppercase px-3.5 py-1.5 rounded-full transition-colors duration-150 ${
                    isActive
                      ? "text-black dark:text-white bg-black/[0.04] dark:bg-white/[0.06]"
                      : "text-black/45 dark:text-white/45 hover:text-black/80 dark:hover:text-white/85"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
