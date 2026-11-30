/** Transactional email via Resend's HTTP API (needs RESEND_API_KEY as a Worker secret). */
export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Email not configured (missing RESEND_API_KEY)");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: "acordes <noreply@acordes.io>",
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok)
    throw new Error(
      `Email failed (${res.status}): ${(await res.text()).slice(0, 200)}`,
    );
}

/** Same look as the Supabase auth templates: Spanish first, gold button, English line under a rule. */
export function emailTemplate(o: {
  es: string;
  cta: string;
  url: string;
  foot: string;
  en: string;
  ctaEn: string;
  footEn: string;
}) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f6f4ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#1a1916;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4ee;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e6e1d3;border-radius:12px;">
<tr><td style="padding:28px 32px 8px;"><a href="https://acordes.io" style="text-decoration:none;"><img src="https://acordes.io/brand/png/logo-horizontal-light-320w.png" width="120" height="29" alt="acordes" style="display:block;border:0;width:120px;height:auto;"></a></td></tr>
<tr><td style="padding:8px 32px 0;font-size:16px;line-height:1.5;">${o.es}</td></tr>
<tr><td style="padding:20px 32px 8px;"><a href="${o.url}" style="display:inline-block;background:#c29950;color:#1a1916;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px;">${o.cta}</a></td></tr>
<tr><td style="padding:16px 32px 0;font-size:13px;line-height:1.5;color:#6b6553;">${o.foot}</td></tr>
<tr><td style="padding:20px 32px 0;"><hr style="border:0;border-top:1px solid #e6e1d3;margin:0;"></td></tr>
<tr><td style="padding:16px 32px 0;font-size:14px;line-height:1.5;color:#6b6553;">${o.en} <a href="${o.url}" style="color:#1a1916;">${o.ctaEn}</a>.</td></tr>
<tr><td style="padding:8px 32px 28px;font-size:12px;line-height:1.5;color:#9e947d;">${o.footEn}</td></tr>
</table><div style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#9e947d;padding:16px;"><img src="https://acordes.io/brand/png/icon-light-64.png" width="14" height="14" alt="" style="vertical-align:-2px;border:0;"> acordes.io</div>
</td></tr></table></body></html>`;
}
