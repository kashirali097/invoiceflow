export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-navy-900 sm:px-6">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          InvoiceFlow (&quot;we&quot;) provides an automatic invoice reminder
          service. This policy explains what data we collect and how we use it.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Data we collect</h2>
        <p>
          When you create an account, we collect your email address and the
          business name you provide. When you use the service, we store the
          invoices and customer details you enter, your reminder templates and
          settings, and a log of reminders queued or sent on your behalf.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">How we use it</h2>
        <p>
          Your data is used only to run the service for you: to show your
          dashboard, to send payment reminders to the customer email addresses
          you provide, and to keep your account working. We do not sell your
          data, and we do not share it with advertisers.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Who can see it</h2>
        <p>
          Your invoices, customers and templates are visible only to your
          account. Our infrastructure providers (hosting, database and email
          delivery) process data only as needed to deliver the service.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Emails to your customers</h2>
        <p>
          Reminders are sent to the email addresses you enter, using the
          templates you control. You are responsible for having a lawful basis
          to contact those customers about their invoices.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Data retention and deletion</h2>
        <p>
          Your data is kept while your account is active. You can delete
          individual invoices and customers at any time. To delete your whole
          account and all associated data, contact support from your account
          email address.
        </p>
        <h2 className="text-lg font-semibold text-navy-900">Contact</h2>
        <p>
          Questions about this policy can be sent to support@invoiceflow.app.
        </p>
      </div>
    </div>
  );
}
