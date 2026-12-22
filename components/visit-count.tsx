"use client";

import { useEffect, useState } from "react";
import { countVisit } from "@/lib/visits";

// Shared, so moving between pages doesn't ask again.
let request: Promise<number | null> | undefined;

/** Shows nothing until the count arrives, or if the counter can't be reached. */
export function VisitCount() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    request ??= countVisit();
    request.then((count) => {
      if (mounted) setVisits(count);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (visits === null) return null;
  return (
    <p>
      {visits.toLocaleString("en")} {visits === 1 ? "visit" : "visits"}
    </p>
  );
}
