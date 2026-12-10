import { education } from "@/data/portfolio";

/** Fraction of the degree completed today (computed live from the dates in the data file). */
export function degreeProgress(now = new Date()) {
  const start = new Date(education.startYear, education.startMonth, 1).getTime();
  const end = new Date(education.endYear, education.endMonth, 30).getTime();
  return Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)));
}
