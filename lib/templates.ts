export interface TemplateDef {
  key: string;
  name: string;
  subject: string;
  body: string;
}

export const DEFAULT_TEMPLATES: TemplateDef[] = [
  {
    key: "friendly",
    name: "Friendly payment reminder",
    subject: "Friendly reminder: Invoice {{invoice_number}} is due soon",
    body: "Hi {{customer_name}},\n\nJust a friendly reminder that invoice {{invoice_number}} for {{amount}} {{currency}} is due on {{due_date}}.\n\nYou can pay at your convenience. If you have already paid, please ignore this message.\n\nThank you,\n{{business_name}}",
  },
  {
    key: "due_today",
    name: "Payment due today",
    subject: "Invoice {{invoice_number}} is due today",
    body: "Hi {{customer_name}},\n\nInvoice {{invoice_number}} for {{amount}} {{currency}} is due today ({{due_date}}).\n\nPlease arrange payment when you get a moment. Reply to this email if you have any questions.\n\nThank you,\n{{business_name}}",
  },
  {
    key: "overdue",
    name: "Overdue payment reminder",
    subject: "Overdue: Invoice {{invoice_number}} for {{amount}} {{currency}}",
    body: "Hi {{customer_name}},\n\nInvoice {{invoice_number}} for {{amount}} {{currency}} was due on {{due_date}} and is now overdue.\n\nPlease arrange payment as soon as possible. If there is an issue with the invoice, let us know and we will help.\n\nThank you,\n{{business_name}}",
  },
  {
    key: "final",
    name: "Final payment reminder",
    subject: "Final reminder: Invoice {{invoice_number}} is overdue",
    body: "Hi {{customer_name}},\n\nThis is a final reminder that invoice {{invoice_number}} for {{amount}} {{currency}}, due on {{due_date}}, is still unpaid.\n\nPlease pay within the next 7 days to avoid further action. If you have already paid, please send us the payment confirmation.\n\nThank you,\n{{business_name}}",
  },
];

export interface TemplateVars {
  customer_name: string;
  invoice_number: string;
  amount: string;
  currency: string;
  due_date: string;
  business_name: string;
}

/** Replace {{placeholders}} in a template string. Unknown placeholders are left as-is. */
export function renderTemplate(text: string, vars: TemplateVars): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = (vars as unknown as Record<string, string>)[key];
    return value !== undefined ? value : match;
  });
}

export function templateKeyForReminder(
  type: "before_3" | "due" | "after_3" | "after_7" | "manual",
): string {
  switch (type) {
    case "before_3":
      return "friendly";
    case "due":
      return "due_today";
    case "after_3":
      return "overdue";
    case "after_7":
      return "final";
    case "manual":
      return "friendly";
  }
}

export function sampleVars(): TemplateVars {
  return {
    customer_name: "Alex Morgan",
    invoice_number: "INV-001",
    amount: "750.00",
    currency: "USD",
    due_date: "2026-12-20",
    business_name: "Your Business",
  };
}
