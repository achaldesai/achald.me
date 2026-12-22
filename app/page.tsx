import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Contact } from "@/components/sections/contact";
import { Experience } from "@/components/sections/experience";
import { Hero } from "@/components/sections/hero";
import { Interpreter } from "@/components/sections/interpreter";
import { LiveModel } from "@/components/sections/live-model";
import { ProjectSection } from "@/components/sections/project-section";
import { Skills } from "@/components/sections/skills";
import { education, experience, profile, site, siteBuild, skillGroups, tradingService } from "@/lib/data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.roleTarget,
    description: profile.positioning,
    url: site.url,
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
    sameAs: [profile.linkedin, profile.github],
    alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
    worksFor: { "@type": "Organization", name: experience[0].company },
    knowsAbout: skillGroups.flatMap((group) =>
      group.items.filter((item) => item.core).map((item) => item.name),
    ),
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <LiveModel />
        <Experience />
        <ProjectSection id="trading-service" project={tradingService} />
        <Interpreter />
        <ProjectSection id="site-build" project={siteBuild} />
        <Skills />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
