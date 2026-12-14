export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-navy-900 sm:px-6">
      <h1 className="text-3xl font-bold">Terms of Service</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          By using InvoiceFlow you agree to these terms. If you do not agree,
          please do not use the service.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">The service</h2>
        <p>
          InvoiceFlow helps you track invoices and send payment reminders to
          your customers. Reminders are sent on the schedule you configure.
          Email delivery depends on third-party providers; we cannot guarantee
          that every email is delivered or opened.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Your account</h2>
        <p>
          You are responsible for keeping your password safe and for everything
          done with your account. You must provide accurate information and
          must not use the service for unlawful purposes, spam, or harassment.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Plans and billing</h2>
        <p>
          The Free plan allows up to 5 invoices per month. Pro costs $5 per
          month and Business costs $12 per month, with a 14-day free Pro trial
          that needs no card. Paid plans are billed through our payment
          provider; you can cancel at any time and keep access until the end
          of the paid period.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Your customers</h2>
        <p>
          You are responsible for the customer details you enter and for
          having the right to contact those customers about their invoices.
          Reminder wording is controlled by your templates.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Availability and liability</h2>
        <p>
          We aim to keep the service available, but it is provided
          &quot;as is&quot; without warranties. To the extent permitted by law,
          our liability is limited to the fees you paid in the 12 months
          before the claim.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Changes</h2>
        <p>
          We may update these terms from time to time. Continued use of the
          service after a change means you accept the updated terms.
        </p>
      </div>
    </div>
  );
}
