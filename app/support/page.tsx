import type { Metadata } from "next";
import Link from "next/link";
import { StoreLink } from "@/components/StoreLink";

export const metadata: Metadata = {
  title: "Support — Soccer Board",
  description: "Get help with Soccer Board. FAQ, contact support, and troubleshooting.",
};

const faqs = [
  {
    q: "How do I draw on the pitch?",
    a: "Pick a drawing tool on the board and drag on the pitch. You can draw arrows, curves and zones, and undo or redo each drawing.",
  },
  {
    q: "How do I set a formation?",
    a: "Pick your team and format, then tell the coach your plan with quick options or in your own words. Tap Apply to board and your players move into place. After that, drag players to fine-tune the lineup.",
  },
  {
    q: "How does the AI coach work?",
    a: "Build my lineup turns your plan into a formation: the tactics engine places each player by position and the on-device AI explains why. Analyze my setup gives you up to 3 concrete adjustments, each naming the player to move, and you apply each one with a single tap.",
  },
  {
    q: "Which devices can run the AI?",
    a: "The on-device AI needs a compatible iPhone or iPad, with on-device AI turned on in Settings and a supported language. Without it the coach still works: the tactics engine builds lineups and checks your setup, and the explanations are rule-based and labeled that way.",
  },
  {
    q: "Can I use the app offline?",
    a: "Yes. The coach is private, works offline and runs on your iPhone.",
  },
  {
    q: "Is there a subscription?",
    a: "No. You pay once on the App Store and there are no in-app purchases.",
  },
  {
    q: "Is the free board on this site the same as the app?",
    a: "It is a part of it. On the free board you move players and the ball, pick a formation for each team, draw lines and arrows and save the picture. The app adds the AI coach, the 3D-style board with its cameras, saved teams and setups, and 7-a-side and futsal.",
  },
  {
    q: "Is the app available on iPad?",
    a: "Yes. It runs on iPhone and iPad and requires iOS 26.4 or iPadOS 26.4 or later.",
  },
];

export default function Support() {
  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <header className="border-b border-white/5">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white/60 hover:text-white transition-colors text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Soccer Board
          </Link>
        </div>
      </header>

      <main lang="en" className="max-w-4xl mx-auto px-6 py-16">
        {/* Hero */}
        <div className="text-center mb-16">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-electric/10 border border-electric/20 flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-electric-light" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="text-4xl font-black text-white mb-4">How can we help?</h1>
          <p className="text-white/50 text-lg max-w-xl mx-auto">
            Find answers to common questions or get in touch.
          </p>
        </div>

        {/* Contact cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-16">
          <a
            href="mailto:bedr10_capacitacion@hotmail.com"
            className="bg-gradient-to-br from-blue-900/40 to-blue-950/20 border-blue-600/30 rounded-2xl p-6 border hover:-translate-y-1 transition-all duration-200"
          >
            <div className="text-white/70 mb-3">
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </div>
            <h2 className="text-white font-bold mb-1">Email Support</h2>
            <p className="text-white/60 text-xs mb-3">Write to us about the app</p>
            <span className="text-electric-light text-sm font-semibold break-all">bedr10_capacitacion@hotmail.com</span>
          </a>
          <StoreLink
            place="support"
            className="bg-gradient-to-br from-pitch-dark/40 to-pitch-dark/20 border-pitch/30 rounded-2xl p-6 border hover:-translate-y-1 transition-all duration-200"
          >
            <div className="text-white/70 mb-3">
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </div>
            <h2 className="text-white font-bold mb-1">App Store</h2>
            <p className="text-white/60 text-xs mb-3">Rate the app and leave feedback</p>
            <span className="text-electric-light text-sm font-semibold">Open the listing</span>
          </StoreLink>
        </div>

        {/* FAQ */}
        <div>
          <h2 className="text-2xl font-black text-white mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-surface-card border border-white/5 rounded-xl p-6 hover:border-white/10 transition-colors"
              >
                <h3 className="text-white font-semibold mb-3 flex items-start gap-3">
                  <span className="text-pitch-bright text-sm font-black mt-0.5 flex-shrink-0">
                    Q
                  </span>
                  {faq.q}
                </h3>
                <p className="text-white/60 text-sm leading-relaxed ml-6">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center bg-surface-card rounded-2xl border border-white/5 p-10">
          <p className="text-white/50 mb-2">Still need help?</p>
          <h2 className="text-2xl font-black text-white mb-4">
            Write to us
          </h2>
          <a
            href="mailto:bedr10_capacitacion@hotmail.com"
            className="inline-flex items-center gap-2 bg-electric-deep hover:bg-electric-deeper text-white font-semibold px-6 py-3 rounded-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-electric/30"
          >
            <svg viewBox="0 0 20 20" className="w-4 h-4" fill="currentColor">
              <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
              <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
            </svg>
            Email Support
          </a>
        </div>
      </main>
    </div>
  );
}
