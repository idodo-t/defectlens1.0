import type { InspectionRecord } from "@/types/inspection";

export const categoryLabel = (category: string) => ({ bottle: "Bouteille", screw: "Vis", transistor: "Transistor", carpet: "Textile" }[category] || category);
export const formatDate = (value: string, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) => new Intl.DateTimeFormat("fr-FR", options).format(new Date(value));
export const formatDuration = (ms: number) => ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;
export const compliance = (records: InspectionRecord[]) => records.length ? Math.round(records.filter((record) => record.decision === "saine").length / records.length * 100) : null;

export function lastSevenDays(records: InspectionRecord[]) {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));
    const next = new Date(date);
    next.setDate(date.getDate() + 1);
    const dayRecords = records.filter((record) => {
      const timestamp = new Date(record.createdAt).getTime();
      return timestamp >= date.getTime() && timestamp < next.getTime();
    });
    return { day: new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(date).replace(".", ""), inspected: dayRecords.length, anomalies: dayRecords.filter((record) => record.decision === "anomalie").length };
  });
}
