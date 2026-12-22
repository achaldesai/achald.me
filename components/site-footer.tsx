import { VisitCount } from "@/components/visit-count";
import { profile, site } from "@/lib/data";

export function SiteFooter() {
  return (
    <footer className="type-small border-t-2 border-border py-8 text-muted-foreground print:hidden">
      <div className="page-width flex flex-wrap justify-between gap-x-8 gap-y-2">
        <p>
          © {new Date().getFullYear()} {profile.name}, {profile.location}
        </p>
        <VisitCount />
        <a href={site.repo} className="text-link">
          Source code for this site
        </a>
      </div>
    </footer>
  );
}
