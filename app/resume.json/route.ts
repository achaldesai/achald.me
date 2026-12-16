import { education, experience, interpreter, otherProjects, profile, skillGroups, site, tradingService } from "@/lib/data";

// The resume in the JSON Resume format (jsonresume.org), built from lib/data.ts.
export const dynamic = "force-static";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Jan 2024" to "2024-01". Anything else, such as "Present", has no date. */
function isoMonth(value: string) {
  const [month, year] = value.split(" ");
  const index = MONTHS.indexOf(month);
  return index < 0 || !year ? undefined : `${year}-${String(index + 1).padStart(2, "0")}`;
}

export function GET() {
  return Response.json({
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: profile.name,
      label: profile.roleTarget,
      email: profile.email,
      url: site.url,
      summary: profile.positioning,
      location: { city: "Mumbai", countryCode: "IN" },
      profiles: [
        { network: "LinkedIn", username: "achal-desai", url: profile.linkedin },
        { network: "GitHub", username: "achaldesai", url: profile.github },
      ],
    },
    work: experience.map((job) => ({
      name: [job.company, job.formerly && `(formerly ${job.formerly})`, job.employer && `(${job.employer})`].filter(Boolean).join(" "),
      position: job.title,
      location: job.location,
      startDate: isoMonth(job.start),
      endDate: isoMonth(job.end),
      summary: job.summary,
      highlights: job.bullets,
    })),
    education: [
      {
        institution: education.school,
        studyType: "Bachelor of Engineering",
        area: "Information Technology",
        startDate: education.start,
        endDate: education.end,
      },
    ],
    skills: skillGroups.map((group) => ({
      name: group.label,
      keywords: group.items.map((item) => item.name),
    })),
    projects: [
      ...[tradingService, interpreter].map(({ title, description, repo }) => ({ name: title, description, url: repo })),
      ...otherProjects.map(({ title, description, link }) => ({ name: title, description, url: link })),
    ],
  });
}
