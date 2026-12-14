export type Plan = "free" | "pro" | "business";

export type InvoiceStatus = "paid" | "unpaid" | "overdue" | "upcoming";

export interface Profile {
  id: string;
  business_name: string | null;
  plan: Plan;
  trial_ends_at: string | null;
  created_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  name: string;
  email: string;
  notes: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  user_id: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  number: string;
  amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  description: string | null;
  status: "paid" | "unpaid";
  created_at: string;
}

export type ReminderType = "before_3" | "due" | "after_3" | "after_7" | "manual";

export interface ReminderSettings {
  user_id: string;
  before_3: boolean;
  on_due: boolean;
  after_3: boolean;
  after_7: boolean;
  from_name: string | null;
  from_email: string | null;
}

export interface ReminderLog {
  id: string;
  user_id: string;
  invoice_id: string;
  customer_email: string;
  type: ReminderType;
  scheduled_date: string;
  status: "queued" | "sent" | "failed";
  subject: string;
  body: string;
  error: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface EmailTemplate {
  id: string;
  user_id: string;
  key: string;
  subject: string;
  body: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  user_id: string;
  email: string;
  role: string;
  status: "invited" | "active";
  created_at: string;
}

export const PLANS: Record<
  Plan,
  {
    name: string;
    price: string;
    monthlyInvoices: number | null;
    features: string[];
  }
> = {
  free: {
    name: "Free",
    price: "$0",
    monthlyInvoices: 5,
    features: [
      "5 invoices per month",
      "Basic invoice tracking",
      "Manual reminders",
      "Dashboard",
    ],
  },
  pro: {
    name: "Pro",
    price: "$5",
    monthlyInvoices: null,
    features: [
      "Unlimited invoices",
      "Automatic email reminders",
      "Custom email templates",
      "Payment tracking",
      "14-day free trial, no card",
    ],
  },
  business: {
    name: "Business",
    price: "$12",
    monthlyInvoices: null,
    features: [
      "Everything in Pro",
      "Multiple team members",
      "Advanced reports",
      "Customer management",
    ],
  },
};

export const CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "PKR"] as const;

export function isProOrBetter(plan: Plan, trialEndsAt: string | null): boolean {
  if (plan === "pro" || plan === "business") return true;
  if (trialEndsAt && new Date(trialEndsAt).getTime() > Date.now()) return true;
  return false;
}
