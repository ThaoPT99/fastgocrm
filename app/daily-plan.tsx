"use client";

import { useState } from "react";
import { currentWeek } from "./ai-contract";
import { addDays } from "./plan-monitor";
import { metrics, periods, resultFor, type Evidence, type Goal, type Metric, type PlanTask } from "./plan-metrics";
import type { WorkflowSave } from "./partner-tools";

export type DailyPlan = { owner: string; day: string; content: string; version: number; tasks?: PlanTask[] | null };
const suggestions: Record<string, [string, Metric][]> = {
  student: [["Liên hệ học sinh mới", "first"], ["Hẹn tư vấn", "appointments"], ["Theo dõi hồ sơ học sinh", "intake"]],
  partner: [["Thêm đối tác mới", "created"], ["Trao đổi với đối tác", "contacts"], ["Gặp đối tác", "attended"]],
};
function MetricOptions() {
  return <>{Object.entries(metrics).map(([key,name]) => <option key={key} value={key}>{name}</option>)}</>;
}
export function PlanResults({ plan, rows }: { plan?: DailyPlan; rows: Evidence[] }) {
  if (!plan) return <>Chưa có kế hoạch</>;
  return <>{plan.content && <p>{plan.content}</p>}{plan.tasks?.map(task => {
    const automatic = resultFor(task.metric,rows,plan.owner,plan.day,plan.day,task.link);
    const actual = automatic ?? task.actual;
    const linked = task.link && rows.find(r=>r.id === task.link);
    return <div className="logContact" key={task.id}><b>{task.title}</b>
      {linked && <small>{linked.title}</small>}
      <small>{metrics[task.metric]} · Dự kiến {task.target} · {actual ? "Thực tế " + actual : actual === 0 && automatic === undefined ? "Thực tế 0" : "Chưa có kết quả ghi nhận"}{automatic === undefined && actual !== undefined && " (tự báo cáo)"}</small>
    </div>;
  })}</>;
}
export function DailyPlanEditor({ day, plan, owner, rows, goals, history, busy, save }: {
  day: string; plan?: DailyPlan; owner: string; rows: Evidence[]; goals: Goal[]; history: DailyPlan[]; busy: boolean; save: WorkflowSave;
}) {
  const [content,setContent] = useState(plan?.content ?? "");
  const [tasks,setTasks] = useState<PlanTask[]>(plan?.tasks ?? []);
  const [model,setModel] = useState("student");
  const choices = rows.filter(r=>r.kind === "partner" || r.kind === "intake");
  const active = goals.filter(g=>g.owner === owner && g.start <= day && g.end >= day);
  function append(title: string, metric: Metric) {
    setTasks(previous=>[...previous,{id:crypto.randomUUID(),title,metric,target:1}]);
  }
  function change(id: string, fields: Partial<PlanTask>) {
    setTasks(previous=>previous.map(t=>t.id===id ? {...t,...fields} : t));
  }
  return <section className="panel"><h2>Kế hoạch hôm nay</h2>
    {active.map(g=>{const automatic=resultFor(g.metric,rows,owner,g.start,day);
      const reported=history.filter(p=>p.owner===owner && p.day>=g.start && p.day<=day).flatMap(p=>(p.tasks ?? []).filter(t=>t.metric===g.metric && t.actual!==undefined));
      const n=automatic ?? (reported.length ? reported.reduce((sum,t)=>sum+(t.actual ?? 0),0) : undefined);
      return <p key={[g.period,g.start,g.metric].join("-")}>{periods[g.period]} ({g.start} – {g.end}) · {metrics[g.metric]} · Mục tiêu {g.target}{n !== undefined && (automatic === undefined ? " · Tự báo cáo " : " · Đã ghi nhận ") + n}</p>;
    })}
    <form className="form dailyPlanForm" onSubmit={e=>{e.preventDefault();void save({action:"daily-plan",day,content,tasks,version:plan?.version ?? 0},"Đã lưu kế hoạch hôm nay.");}}>
      <label>Ghi chú kế hoạch<textarea rows={3} maxLength={4000} value={content} onChange={e=>setContent(e.target.value)} /></label>
      <label>Mẫu công việc<select value={model} onChange={e=>setModel(e.target.value)}><option value="student">Tư vấn học sinh</option><option value="partner">Phụ trách đối tác</option></select></label>
      <div className="dailyPlanSuggestions">{suggestions[model].map(([title,metric])=><button type="button" disabled={tasks.length>=50} key={metric} onClick={()=>append(title,metric)}>+ {title}</button>)}
        <button type="button" disabled={tasks.length>=50} onClick={()=>append("","other")}>+ Thêm việc dự kiến</button></div>
      {tasks.map(t=><fieldset key={t.id}><legend>Việc dự kiến</legend>
        <label>Việc cần làm<input required maxLength={180} value={t.title} onChange={e=>change(t.id,{title:e.target.value})}/></label>
        <label>Chỉ số<select value={t.metric} onChange={e=>change(t.id,{metric:e.target.value as Metric,actual:undefined})}><MetricOptions/></select></label>
        <label>Số lượng dự kiến<input type="number" min={1} max={100000} required value={t.target || ""} onChange={e=>change(t.id,{target:Number(e.target.value)})}/></label>
        <label>Khách hàng, đối tác hoặc hồ sơ<select value={t.link ?? ""} onChange={e=>change(t.id,{link:e.target.value || undefined})}><option value="">Tất cả trong phạm vi công việc</option>{choices.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
        {(t.metric==="other" || t.metric==="contracts") && <label>Kết quả tự báo cáo<input type="number" min={0} max={100000} value={t.actual ?? ""} onChange={e=>change(t.id,{actual:e.target.value==="" ? undefined : Number(e.target.value)})}/></label>}
        <button type="button" onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}>Bỏ việc này</button>
      </fieldset>)}
      <button className="primary" disabled={busy || (!tasks.length && !content.trim())}>Lưu kế hoạch</button>
    </form>{!!plan?.tasks?.length && <><h3>Kế hoạch đã lưu và kết quả</h3><PlanResults plan={plan} rows={rows}/></>}
  </section>;
}
export function GoalEditor({day,members,goals,save,busy}:{day:string;members:{email:string;name:string}[];goals:Goal[];save:WorkflowSave;busy:boolean}) {
  const [selected,setOwner]=useState("");
  const owner=members.some(m=>m.email===selected) ? selected : members[0]?.email;
  const [period,setPeriod]=useState<Goal["period"]>("day");
  const [date,setDate]=useState(day);
  const [until,setUntil]=useState(day);
  const [metric,setMetric]=useState<Metric>("contacts");
  const start=period==="week" ? currentWeek(date) : date;
  const goal=goals.find(g=>g.owner===owner && g.period===period && g.start===start && g.metric===metric);
  if (!owner) return null;
  return <details className="panel"><summary>Giao chỉ tiêu theo ngày, tuần hoặc kỳ thử việc</summary>
    <form className="form" key={[owner,period,start,metric,goal?.version].join("-")} onSubmit={e=>{
      e.preventDefault(); const form=new FormData(e.currentTarget);
      const end=period==="day" ? start : period==="week" ? addDays(start,6) : String(form.get("end"));
      void save({action:"employee-goal",owner,period,start,end,metric,target:Number(form.get("target")),version:goal?.version ?? 0},"Đã lưu chỉ tiêu.");
    }}>
      <label>Nhân sự<select value={owner} onChange={e=>setOwner(e.target.value)}>{members.map(m=><option key={m.email} value={m.email}>{m.name}</option>)}</select></label>
      <label>Kỳ mục tiêu<select value={period} onChange={e=>setPeriod(e.target.value as Goal["period"])}>{Object.entries(periods).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>{period==="week" ? "Chọn ngày trong tuần" : "Ngày bắt đầu"}<input type="date" required value={date} onChange={e=>{if(e.target.value)setDate(e.target.value)}}/></label>
      {period==="trial" && <label>Ngày kết thúc<input name="end" type="date" required min={start} defaultValue={goal?.end ?? (until<start ? start : until)} onChange={e=>setUntil(e.target.value)}/></label>}
      <label>Chỉ số<select value={metric} onChange={e=>setMetric(e.target.value as Metric)}><MetricOptions/></select></label>
      <label>Chỉ tiêu<input name="target" type="number" required min={1} max={100000} defaultValue={goal?.target}/></label>
      <button className="primary" disabled={busy}>Lưu chỉ tiêu</button>
    </form>
    {goals.filter(g=>g.owner===owner).map(g=><p key={[g.period,g.start,g.metric].join("-")}>{periods[g.period]} · {g.start} – {g.end} · {metrics[g.metric]}: {g.target}</p>)}
  </details>;
}
