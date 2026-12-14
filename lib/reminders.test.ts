import assert from "node:assert/strict";
import {
  addDays,
  agingBuckets,
  computeStatus,
  daysBetween,
  dueRemindersForInvoice,
  monthlySummary,
  reminderTypeLabel,
} from "./reminders.ts";

const TODAY = "2026-12-14";

assert.equal(addDays("2026-12-14", -3), "2026-12-11");
assert.equal(addDays("2026-12-14", 7), "2026-12-21");
assert.equal(daysBetween("2026-12-01", "2026-12-14"), 13);
assert.equal(daysBetween("2026-12-14", "2026-12-01"), -13);

// Statuses
assert.equal(computeStatus({ id: "1", due_date: "2026-12-01", status: "unpaid" }, TODAY), "overdue");
assert.equal(computeStatus({ id: "1", due_date: "2026-12-20", status: "unpaid" }, TODAY), "upcoming");
assert.equal(computeStatus({ id: "1", due_date: "2026-12-21", status: "unpaid" }, TODAY), "upcoming");
assert.equal(computeStatus({ id: "1", due_date: "2026-12-22", status: "unpaid" }, TODAY), "unpaid");
assert.equal(computeStatus({ id: "1", due_date: "2026-12-01", status: "paid" }, TODAY), "paid");
assert.equal(computeStatus({ id: "1", due_date: "2026-12-14", status: "unpaid" }, TODAY), "upcoming");

// Due reminders: invoice due 2026-12-10, all four types enabled
const inv = { id: "inv1", due_date: "2026-12-10", status: "unpaid" as const };
const all = { before_3: true, on_due: true, after_3: true, after_7: true };
const due = dueRemindersForInvoice(inv, all, TODAY);
assert.deepEqual(
  due.map((d) => d.type),
  ["before_3", "due", "after_3"],
  "after_7 is scheduled 2026-12-17, not yet due",
);
assert.equal(due[0].scheduledDate, "2026-12-07");
assert.equal(due[1].scheduledDate, "2026-12-10");
assert.equal(due[2].scheduledDate, "2026-12-13");

// Paid invoice: no reminders
assert.deepEqual(
  dueRemindersForInvoice({ ...inv, status: "paid" }, all, TODAY),
  [],
);
// Disabled types are skipped
assert.deepEqual(
  dueRemindersForInvoice(inv, { before_3: false, on_due: true, after_3: false, after_7: false }, TODAY).map(
    (d) => d.type,
  ),
  ["due"],
);
// Future invoice: nothing due yet
assert.deepEqual(
  dueRemindersForInvoice({ id: "x", due_date: "2026-12-30", status: "unpaid" }, all, TODAY),
  [],
);

assert.equal(reminderTypeLabel("before_3"), "3 days before due");
assert.equal(reminderTypeLabel("after_7"), "7 days overdue");

// Aging buckets
const buckets = agingBuckets(
  [
    { id: "a", due_date: "2026-12-20", status: "unpaid", amount: 100 },
    { id: "b", due_date: "2026-12-01", status: "unpaid", amount: 200 },
    { id: "c", due_date: "2026-10-01", status: "unpaid", amount: 300 },
    { id: "d", due_date: "2026-11-01", status: "paid", amount: 400 },
  ],
  TODAY,
);
assert.equal(buckets[0].count, 1); // not yet due
assert.equal(buckets[1].count, 1); // 13 days overdue
assert.equal(buckets[1].total, 200);
assert.equal(buckets[3].count, 1); // 74 days overdue
assert.equal(buckets[3].total, 300);
assert.equal(buckets[4].count, 0);

// Monthly summary
const summary = monthlySummary(
  [
    { amount: 100, issue_date: "2026-11-05", status: "unpaid" },
    { amount: 250, issue_date: "2026-12-02", status: "paid" },
    { amount: 50, issue_date: "2026-12-10", status: "unpaid" },
    { amount: 999, issue_date: "2026-01-01", status: "paid" },
  ],
  TODAY,
  2,
);
assert.equal(summary.length, 2);
assert.equal(summary[0].month, "Nov");
assert.equal(summary[0].invoiced, 100);
assert.equal(summary[1].month, "Dec");
assert.equal(summary[1].invoiced, 300);
assert.equal(summary[1].paid, 250);

console.log("All unit tests passed.");
