import { integer, sqliteTable, text, index, primaryKey, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import type { IntakeChecklist } from "../app/intake-checklist";
import type { KpiPlan } from "../app/kpi-plan";
import type { SupportMessage } from "../app/sales-workflow";

export const members = sqliteTable("members", {
  email: text().primaryKey(),
  name: text().notNull(),
  role: text({ enum: ["head", "lead", "sale", "intake"] }).notNull(),
  team: text().notNull(),
});

export const teamDirectory = sqliteTable("team_directory", {
  name: text().primaryKey(),
  active: integer({ mode: "boolean" }).notNull().default(true),
});

export const employeeGoals = sqliteTable("employee_goals", {
  owner: text().notNull().references(() => members.email), period: text().notNull(),
  start: text().notNull(), end: text().notNull(), metric: text().notNull(), target: integer().notNull(), version: integer().notNull(),
}, t => [primaryKey({ columns: [t.owner,t.period,t.start,t.metric] })]);

export const dailyPlans = sqliteTable("daily_plans", {
  owner: text().notNull().references(() => members.email),
  day: text().notNull(),
  tasks: text({ mode: "json" }).$type<import("../app/plan-metrics").PlanTask[]>(),
  content: text().notNull(),
  version: integer().notNull(),
}, (table) => [primaryKey({ columns: [table.owner, table.day] })]);

export const kpiPlans = sqliteTable("kpi_plans", {
  owner: text().notNull().references(() => members.email),
  quarter: text().notNull(),
  version: integer().notNull(),
  actual: text({ mode: "json" }).$type<KpiPlan["actual"]>().notNull(),
  sources: text({ mode: "json" }).$type<KpiPlan["sources"]>().notNull(),
  settings: text({ mode: "json" }).$type<KpiPlan["settings"]>(),
}, (table) => [primaryKey({ columns: [table.owner, table.quarter] })]);

export const records = sqliteTable("records", {
  createdDay: text("created_day"), createdBy: text("created_by"),
  id: text().primaryKey(),
  kind: text().notNull(),
  title: text().notNull(),
  owner: text().notNull().references(() => members.email),
  status: text().notNull(),
  date: text().notNull(),
  partner: text().notNull(),
  phone: text(),
  province: text(),
  partnerType: text("partner_type", { enum: ["student", "collaborator", "organization", "teacher"] }),
  partnerId: text("partner_id").references((): AnySQLiteColumn => records.id, { onDelete: "restrict" }),
  followupDate: text("followup_date"),
  followupAction: text("followup_action"),
  nextOwner: text("next_owner", { enum: ["self", "partner", "support", "none"] }),
  nextParty: text("next_party"),
  loggedAt: text("logged_at"),
  performedBy: text("performed_by"),
  intakeChecklist: text("intake_checklist", { mode: "json" }).$type<IntakeChecklist>(),
  notes: text().notNull(),
  version: integer().notNull().default(1),
}, (table) => [
  index("records_owner_idx").on(table.owner),
  index("records_partner_idx").on(table.partnerId),
]);

export const demoInstalls = sqliteTable("demo_installs", {
  key: text().primaryKey(),
});

export const supportRequests = sqliteTable("support_requests", {
  id: text().primaryKey(),
  centerId: text("center_id").notNull().references(() => records.id),
  requestedBy: text("requested_by").notNull().references(() => members.email),
  assignedTo: text("assigned_to").notNull().references(() => members.email),
  problem: text().notNull(),
  status: text().notNull(),
  messages: text({ mode: "json" }).$type<SupportMessage[]>().notNull(),
  version: integer().notNull().default(1),
  createdAt: text("created_at").notNull(),
}, (table) => [index("support_center_idx").on(table.centerId)]);

export const playbooks = sqliteTable("playbooks", {
  team: text().notNull(),
  key: text().notNull(),
  draft: text().notNull(),
  published: text(),
  approvedAt: text("approved_at"),
  approvedBy: text("approved_by").references(() => members.email),
  version: integer().notNull().default(1),
}, (table) => [primaryKey({ columns: [table.team, table.key] })]);

export const accessCodes = sqliteTable("access_codes", {
  email: text().primaryKey().references(() => members.email, { onDelete: "cascade" }),
  digest: text().notNull().unique(),
});

export const accessSessions = sqliteTable("access_sessions", {
  digest: text().primaryKey(),
  email: text().notNull().references(() => accessCodes.email, { onDelete: "cascade" }),
  codeDigest: text("code_digest").notNull(),
  expiresAt: integer("expires_at").notNull(),
}, (table) => [index("access_sessions_email_idx").on(table.email), index("access_sessions_expiry_idx").on(table.expiresAt)]);

export const accessLimits = sqliteTable("access_limits", {
  key: text().primaryKey(),
  window: integer().notNull(),
  attempts: integer().notNull(),
});

export const adminSessions = sqliteTable("admin_sessions", {
  digest: text().primaryKey(),
  expiresAt: integer("expires_at").notNull(),
  keyDigest: text("key_digest").notNull(),
});
