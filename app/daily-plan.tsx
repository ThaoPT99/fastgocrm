"use client";

import { useState } from "react";
import type { WorkflowSave } from "./partner-tools";

export type DailyPlan = { owner: string; day: string; content: string; version: number };

export function DailyPlanEditor({ day, plan, busy, save }: {
  day: string; plan?: DailyPlan; busy: boolean; save: WorkflowSave;
}) {
  const [content, setContent] = useState(plan?.content ?? "");
  return <section className="panel">
    <h2>Kế hoạch hôm nay</h2>
    <form className="form" onSubmit={(event) => {
      event.preventDefault();
      void save({ action: "daily-plan", day, content: content.trim(), version: plan?.version ?? 0 }, "Đã lưu kế hoạch hôm nay.");
    }}>
      <label>Hôm nay bạn dự định làm gì?<textarea required maxLength={4000} rows={4} value={content}
        onChange={(event) => setContent(event.target.value)} /></label>
      <div className="actions"><button className="primary" disabled={busy || !content.trim() || content.trim() === plan?.content}>Lưu kế hoạch</button></div>
    </form>
  </section>;
}
