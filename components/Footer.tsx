import Link from "next/link";
import { StoreLink } from "./StoreLink";

export default function Footer() {
  const currentYear = 2026;

  return (
    <footer className="bg-surface border-t border-white/5 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-6">
        {/* Top section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8">
                <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
                  <circle cx="16" cy="16" r="15" fill="#2E7D32" />
                  <path d="M16 6 L20 10 L18 15 L14 15 L12 10 Z" fill="white" fillOpacity="0.9" />
                  <path d="M16 26 L20 22 L18 17 L14 17 L12 22 Z" fill="white" fillOpacity="0.9" />
                  <path d="M7 13 L10 10 L14 12 L13 17 L8 18 Z" fill="white" fillOpacity="0.9" />
                  <path d="M25 13 L22 10 L18 12 L19 17 L24 18 Z" fill="white" fillOpacity="0.9" />
                  <path d="M9 21 L8 18 L13 17 L15 21 L12 24 Z" fill="white" fillOpacity="0.9" />
                  <path d="M23 21 L24 18 L19 17 L17 21 L20 24 Z" fill="white" fillOpacity="0.9" />
                </svg>
              </div>
              <span className="text-white font-bold text-lg">Soccer Board</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed max-w-xs">
              A tactical board for soccer coaches, with an AI coach that runs on your iPhone.
              Plan smarter. Coach better.
            </p>
          </div>

          {/* Product links */}
          <div>
            <h2 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">
              Product
            </h2>
            <ul className="space-y-3">
              {[
                { label: "Free board", href: "/board" },
                { label: "Español", href: "/" },
  { label: "Features", href: "/en#features" },
                { label: "Formations", href: "/en#formations" },
              ].map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-white/60 hover:text-white text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <StoreLink place="footer" className="text-white/60 hover:text-white text-sm transition-colors duration-200">
                  Get the app
                </StoreLink>
              </li>
            </ul>
          </div>

          {/* Legal links */}
          <div>
            <h2 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">
              Legal & Support
            </h2>
            <ul className="space-y-3">
              {[
                { label: "Privacy Policy", href: "/privacy-policy" },
                { label: "Terms of Service", href: "/terms-of-service" },
                { label: "Support", href: "/support" },
                { label: "Contact", href: "mailto:bedr10_capacitacion@hotmail.com" },
              ].map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-white/60 hover:text-white text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/5 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-white/50 text-sm">
            Made by{" "}
            <span className="text-white/70 font-semibold">Nextechia</span> ·
            Not affiliated with FIFA or any football federation
          </p>
          <p className="text-white/50 text-sm">
            © {currentYear} Soccer Board. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
