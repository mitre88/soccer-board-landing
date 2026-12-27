"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { StoreLink } from "./StoreLink";

const links = [
  { label: "Español", href: "/" },
  { label: "Features", href: "/en#features" },
  { label: "Formations", href: "/en#formations" },
  { label: "Support", href: "/support" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const onBoard = usePathname() === "/board";

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      aria-label="Main"
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 short:absolute ${
        scrolled || menuOpen ? "bg-black/80 backdrop-blur-xl border-b border-white/5" : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className={`${onBoard ? "max-w-[1480px]" : "max-w-7xl"} mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3`}>
        {/* Logo */}
        <Link href="/en" className="flex items-center gap-3 shrink-0" aria-label="Soccer Board, home">
          <span className="w-8 h-8 relative block">
            <svg viewBox="0 0 32 32" fill="none" className="w-full h-full" aria-hidden="true">
              <circle cx="16" cy="16" r="15" fill="#2E7D32" />
              <circle cx="16" cy="16" r="15" stroke="white" strokeWidth="1" />
              <path d="M16 6 L20 10 L18 15 L14 15 L12 10 Z" fill="white" fillOpacity="0.9" />
              <path d="M16 26 L20 22 L18 17 L14 17 L12 22 Z" fill="white" fillOpacity="0.9" />
              <path d="M7 13 L10 10 L14 12 L13 17 L8 18 Z" fill="white" fillOpacity="0.9" />
              <path d="M25 13 L22 10 L18 12 L19 17 L24 18 Z" fill="white" fillOpacity="0.9" />
              <path d="M9 21 L8 18 L13 17 L15 21 L12 24 Z" fill="white" fillOpacity="0.9" />
              <path d="M23 21 L24 18 L19 17 L17 21 L20 24 Z" fill="white" fillOpacity="0.9" />
            </svg>
          </span>
          <span className="text-white font-bold text-lg tracking-tight">Soccer Board</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            href="/board"
            aria-current={onBoard ? "page" : undefined}
            className={`inline-flex items-center gap-2 text-sm font-semibold transition-colors duration-200 ${
              onBoard ? "text-white" : "text-white/80 hover:text-white"
            }`}
          >
            Free board
            <span className="rounded-full bg-pitch px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Try it</span>
          </Link>
          {links.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-white/70 hover:text-white text-sm font-medium transition-colors duration-200"
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-4">
          <StoreLink
            place="nav"
            className="bg-electric-deep hover:bg-electric-deeper text-white px-5 py-2 rounded-full text-sm font-semibold transition-[background-color,box-shadow] duration-200 hover:shadow-lg hover:shadow-electric/30"
          >
            Get the app
          </StoreLink>
        </div>

        {/* Phones: the board one tap away, then the menu */}
        <div className="md:hidden flex items-center gap-1">
          {onBoard ? null : (
            <Link
              href="/board"
              aria-label="Free board"
              className="whitespace-nowrap rounded-full bg-pitch px-3.5 py-2 text-sm font-semibold text-white transition-transform duration-200 active:scale-95"
            >
              <span className="[@media(min-width:380px)]:hidden">Board</span>
              <span className="hidden [@media(min-width:380px)]:inline">Free board</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-11 w-11 flex-col items-center justify-center gap-1.5"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <span className={`block w-6 h-0.5 bg-white transition-transform duration-200 ${menuOpen ? "rotate-45 translate-y-2" : ""}`} />
            <span className={`block w-6 h-0.5 bg-white transition-opacity duration-200 ${menuOpen ? "opacity-0" : ""}`} />
            <span className={`block w-6 h-0.5 bg-white transition-transform duration-200 ${menuOpen ? "-rotate-45 -translate-y-2" : ""}`} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div id="mobile-menu" className="md:hidden bg-black/95 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex flex-col gap-4">
          <Link
            href="/board"
            aria-current={onBoard ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 text-white text-base font-semibold py-1"
          >
            Free board
            <span className="rounded-full bg-pitch px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Try it</span>
          </Link>
          {links.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="text-white/80 hover:text-white text-base font-medium py-1 transition-colors"
            >
              {item.label}
            </Link>
          ))}
          <StoreLink place="nav-menu" className="bg-electric-deep text-white px-5 py-3 rounded-full text-sm font-semibold text-center mt-2">
            Get the app
          </StoreLink>
        </div>
      )}
    </nav>
  );
}
