import { z } from "zod";

export const metrics = {
  created: "Khách hàng / đối tác mới thêm", contacts: "Lượt liên hệ đã ghi",
  first: "Khách liên hệ lần đầu theo lịch sử CRM", unique: "Khách hàng / đối tác đã liên hệ", appointments: "Lịch hẹn",
  attended: "Lịch hẹn hoàn tất", intake: "Hồ sơ tiếp nhận", contracts: "Hợp đồng đã ký", other: "Công việc khác",
} as const;
export const metricInput = z.enum(["created","contacts","unique","first","appointments","attended","intake","contracts","other"]);
export type Metric = keyof typeof metrics;
export const taskInput = z.object({
  id: z.string().uuid(), title: z.string().trim().min(1).max(180), metric: metricInput,
  target: z.number().int().min(1).max(100000), link: z.string().uuid().optional(),
  actual: z.number().int().nonnegative().max(100000).optional(),
});
export type PlanTask = z.infer<typeof taskInput>;
export type Evidence = { id?: string; kind: string; title: string; status: string; date: string; owner: string; performedBy?: string | null; partnerId?: string | null; createdDay?: string | null; createdBy?: string | null };
export type Goal = { owner: string; period: "day" | "week" | "trial"; start: string; end: string; metric: Metric; target: number; version: number };
export const periods = { day: "Ngày", week: "Tuần", trial: "Kỳ thử việc" };
export function resultFor(metric: Metric, rows: Evidence[], owner: string, from: string, to: string, link?: string): number | undefined {
  if (metric === "other" || metric === "contracts") return undefined;
  if (metric === "first") {
    const firstDays = new Map<string,string>();
    for (const r of rows) {
      if (r.kind !== "activity" || !r.partnerId || (r.performedBy ?? r.owner) !== owner || (link && link !== r.partnerId)) continue;
      const first = firstDays.get(r.partnerId);
      if (!first || r.date < first) firstDays.set(r.partnerId,r.date);
    }
    return [...firstDays.values()].filter(date=>date >= from && date <= to).length;
  }
  const hits = rows.filter(r => {
    if (link && r.id !== link && r.partnerId !== link) return false;
    const contact = metric === "unique" || metric === "contacts";
    const date = metric === "created" ? r.createdDay : r.date;
    const actor = metric === "created" ? r.createdBy : contact ? r.performedBy ?? r.owner : r.owner;
    if (!date || date < from || date > to || actor !== owner) return false;
    if (contact) return r.kind === "activity";
    if (metric === "created") return r.kind === "partner";
    if (metric === "intake") return r.kind === "intake";
    return r.kind === "meeting" && (metric === "attended" ? r.status === "Hoàn tất" : r.status !== "Đã hủy");
  });
  return metric === "unique" ? new Set(hits.map(r=>r.partnerId).filter(Boolean)).size : hits.length;
}
