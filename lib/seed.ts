import { supabase } from "@/lib/supabase";
import { DEFAULT_TEMPLATES } from "@/lib/templates";

/**
 * Seed a brand-new user's rows: profile, default email templates and
 * default reminder schedule. Called once right after sign-up.
 */
export async function seedNewUser(userId: string, businessName: string): Promise<string | null> {
  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    business_name: businessName || null,
    plan: "free",
    trial_ends_at: null,
  });
  if (profileError) return profileError.message;

  const templates = DEFAULT_TEMPLATES.map((t) => ({
    user_id: userId,
    key: t.key,
    subject: t.subject,
    body: t.body,
  }));
  const { error: templateError } = await supabase.from("templates").upsert(templates, {
    onConflict: "user_id,key",
  });
  if (templateError) return templateError.message;

  const { error: settingsError } = await supabase.from("reminder_settings").upsert({
    user_id: userId,
    before_3: true,
    on_due: true,
    after_3: true,
    after_7: true,
  });
  if (settingsError) return settingsError.message;

  return null;
}
