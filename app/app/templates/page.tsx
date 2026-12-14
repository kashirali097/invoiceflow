"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_TEMPLATES, renderTemplate, sampleVars } from "@/lib/templates";
import type { EmailTemplate } from "@/lib/types";
import { Button, Card, ErrorBox, Field, Input, Loading, NoticeBox, TextArea } from "@/components/ui";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("templates")
      .select("*")
      .order("key")
      .then(({ data, error: err }) => {
        if (!alive) return;
        if (err) setError(err.message);
        else setTemplates((data as EmailTemplate[]) ?? []);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function save(t: EmailTemplate) {
    setBusyId(t.id);
    setError(null);
    setSaved(null);
    const { error: err } = await supabase
      .from("templates")
      .update({ subject: t.subject, body: t.body, updated_at: new Date().toISOString() })
      .eq("id", t.id);
    setBusyId(null);
    if (err) setError(err.message);
    else setSaved(`Saved “${t.key}”.`);
  }

  if (loading) return <Loading label="Loading templates…" />;

  const vars = sampleVars();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Email templates</h1>
      <NoticeBox>
        Use placeholders like {"{{customer_name}}"}, {"{{invoice_number}}"},
        {"{{amount}}"}, {"{{currency}}"}, {"{{due_date}}"} and{" "}
        {"{{business_name}}"}. The preview below uses a sample invoice so you
        can see exactly what your customer receives.
      </NoticeBox>
      <ErrorBox message={error} />
      {saved ? <NoticeBox tone="success">{saved}</NoticeBox> : null}

      {templates.length === 0 ? (
        <Card className="p-5">
          <p className="text-sm text-slate-500">
            No templates found. They are created automatically when you sign up.
            If you signed up before templates existed, log out and sign up with
            a new account, or ask support to seed them.
          </p>
        </Card>
      ) : null}

      <div className="space-y-4">
        {templates.map((t) => {
          const def = DEFAULT_TEMPLATES.find((d) => d.key === t.key);
          return (
            <Card key={t.id} className="p-5">
              <h2 className="font-semibold">{def?.name ?? t.key}</h2>
              <div className="mt-4 space-y-4">
                <Field label="Subject">
                  <Input
                    value={t.subject}
                    onChange={(e) =>
                      setTemplates(templates.map((x) => (x.id === t.id ? { ...x, subject: e.target.value } : x)))
                    }
                  />
                </Field>
                <Field label="Body">
                  <TextArea
                    rows={7}
                    value={t.body}
                    onChange={(e) =>
                      setTemplates(templates.map((x) => (x.id === t.id ? { ...x, body: e.target.value } : x)))
                    }
                  />
                </Field>
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-slate-500">Live preview (sample invoice)</p>
                  <p className="mt-2 font-medium">{renderTemplate(t.subject, vars)}</p>
                  <pre className="mt-1 whitespace-pre-wrap text-slate-700">
                    {renderTemplate(t.body, vars)}
                  </pre>
                </div>
                <Button onClick={() => save(t)} disabled={busyId === t.id}>
                  {busyId === t.id ? "Saving…" : "Save template"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
