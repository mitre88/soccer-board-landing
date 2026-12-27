import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import PlaysSection from "@/components/PlaysSection";
import FeatureSection from "@/components/FeatureSection";
import FormationShowcase from "@/components/FormationShowcase";
import AppPreview from "@/components/AppPreview";
import LanguageSupport from "@/components/LanguageSupport";
import { GetApp } from "@/components/GetApp";
import Footer from "@/components/Footer";

export const metadata = { alternates: { canonical: "/en", languages: { en: "/en", es: "/" } } };

export default function Home() {
  return (
    <main lang="en" className="relative overflow-hidden">
      <Navbar />
      <Hero />
      <PlaysSection />
      <FeatureSection />
      <FormationShowcase />
      <AppPreview />
      <LanguageSupport />
      <GetApp place="home" boardLink />
      <Footer />
    </main>
  );
}
