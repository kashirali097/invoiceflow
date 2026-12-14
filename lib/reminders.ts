/**
 * Pure reminder/invoice logic. No imports, erasable TypeScript only, so it
 * can be executed directly with `node` for unit tests
 * (`npm run test:unit`).
 */

export type InvoiceStatus = "paid" | "unpaid" | "overdue" | "upcoming";
export type ReminderType = "before_3" | "due" | "after_3" | "after_7" | "manual";

export interface InvoiceLike {
  id: string;
  due_date: string;
  status: "paid" | "unpaid";
}

export interface ReminderSettingsLike {
  before_3: boolean;
  on_due: boolean;
  after_3: boolean;
  after_7: boolean;
}

export const REMINDER_OFFSETS: Record<Exclude<ReminderType, "manual">, number> = {
  before_3: -3,
  due: 0,
  after_3: 3,
  after_7: 7,
};

export function parseDate(value: string): Date {
  // Dates are stored as YYYY-MM-DD; parse as UTC noon to avoid TZ shifts.
  return new Date(`${value}T12:00:00Z`);
}

export function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateString: string, days: number): string {
  const d = parseDate(dateString);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateString(d);
}

export function daysBetween(from: string, to: string): number {
  const ms = parseDate(to).getTime() - parseDate(from).getTime();
  return Math.round(ms / 86400000);
}

/** Display status: paid, overdue (past due), upcoming (due within 7 days), else unpaid. */
export function computeStatus(invoice: InvoiceLike, today: string): InvoiceStatus {
  if (invoice.status === "paid") return "paid";
  const diff = daysBetween(today, invoice.due_date);
  if (diff < 0) return "overdue";
  if (diff <= 7) return "upcoming";
  return "unpaid";
}

export interface DueReminder {
  invoiceId: string;
  type: Exclude<ReminderType, "manual">;
  scheduledDate: string;
}

/**
 * Which automatic reminders are due for one invoice as of `today`.
 * A reminder is due when its scheduled date has arrived (or passed) and
 * the invoice is still unpaid. Already-logged reminders are excluded by
 * the caller (see `isAlreadyLogged` / DB unique constraint).
 */
export function dueRemindersForInvoice(
  invoice: InvoiceLike,
  settings: ReminderSettingsLike,
  today: string,
): DueReminder[] {
  if (invoice.status === "paid") return [];
  const out: DueReminder[] = [];
  const types: Exclude<ReminderType, "manual">[] = [
    "before_3",
    "due",
    "after_3",
    "after_7",
  ];
  for (const type of types) {
    const enabled =
      type === "before_3"
        ? settings.before_3
        : type === "due"
          ? settings.on_due
          : type === "after_3"
            ? settings.after_3
            : settings.after_7;
    if (!enabled) continue;
    const scheduledDate = addDays(invoice.due_date, REMINDER_OFFSETS[type]);
    if (scheduledDate <= today) {
      out.push({ invoiceId: invoice.id, type, scheduledDate });
    }
  }
  return out;
}

export function reminderTypeLabel(type: ReminderType): string {
  switch (type) {
    case "before_3":
      return "3 days before due";
    case "due":
      return "Due today";
    case "after_3":
      return "3 days overdue";
    case "after_7":
      return "7 days overdue";
    case "manual":
      return "Manual reminder";
  }
}

export interface AgingBucket {
  label: string;
  count: number;
  total: number;
}

/** Aging buckets for unpaid invoices, by days overdue. */
export function agingBuckets(
  invoices: (InvoiceLike & { amount: number })[],
  today: string,
): AgingBucket[] {
  const buckets: AgingBucket[] = [
    { label: "Not yet due", count: 0, total: 0 },
    { label: "1–30 days overdue", count: 0, total: 0 },
    { label: "31–60 days overdue", count: 0, total: 0 },
    { label: "61–90 days overdue", count: 0, total: 0 },
    { label: "90+ days overdue", count: 0, total: 0 },
  ];
  for (const inv of invoices) {
    if (inv.status === "paid") continue;
    const overdueDays = daysBetween(inv.due_date, today);
    let idx = 0;
    if (overdueDays >= 1 && overdueDays <= 30) idx = 1;
    else if (overdueDays >= 31 && overdueDays <= 60) idx = 2;
    else if (overdueDays >= 61 && overdueDays <= 90) idx = 3;
    else if (overdueDays > 90) idx = 4;
    buckets[idx].count += 1;
    buckets[idx].total += inv.amount;
  }
  return buckets;
}

export interface MonthlyPoint {
  month: string;
  invoiced: number;
  paid: number;
}

/**
 * Invoiced vs paid per month for the last `months` months.
 * `invoices` carry amount + issue_date + status; `today` is YYYY-MM-DD.
 */
export function monthlySummary(
  invoices: { amount: number; issue_date: string; status: "paid" | "unpaid" }[],
  today: string,
  months = 6,
): MonthlyPoint[] {
  const base = parseDate(today);
  const points: MonthlyPoint[] = [];
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    keys.push(key);
    points.push({
      month: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      invoiced: 0,
      paid: 0,
    });
  }
  for (const inv of invoices) {
    const idx = keys.indexOf(inv.issue_date.slice(0, 7));
    if (idx === -1) continue;
    points[idx].invoiced += inv.amount;
    if (inv.status === "paid") points[idx].paid += inv.amount;
  }
  return points;
}
