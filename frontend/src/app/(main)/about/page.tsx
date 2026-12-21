import AboutHero from "@/components/about/about-hero";
import WhoWeAre from "@/components/about/who-we-are";
import MissionVision from "@/components/about/mission-vision";
import WhatWeDo from "@/components/about/what-we-do";
import WhoWeServe from "@/components/about/who-we-serve";
import WhyChoose from "@/components/about/why-choose";
import CommitmentToTrust from "@/components/about/commitment-to-trust";
import AboutFinalCta from "@/components/about/about-final-cta";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      <AboutHero />
      <WhoWeAre />
      <MissionVision />
      <WhatWeDo />
      <WhoWeServe />
      <WhyChoose />
      <CommitmentToTrust />
      <AboutFinalCta />
    </main>
  );
}
