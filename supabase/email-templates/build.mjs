// Supabase auth email templates (bilingual ES/EN, acordes brand).
// Supabase reads these from the dashboard, not from the repo — this is the source of truth
// for editing. Run `node supabase/email-templates/build.mjs` and paste each generated
// .html into Authentication → Emails → <template> → Body (subject in the comment on line 1).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const layout = (o) => `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#f6f4ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#1a1916;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f4ee;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e6e1d3;border-radius:12px;">
<tr><td style="padding:28px 32px 8px;letter-spacing:-0.01em;"><a href="https://acordes.io" style="text-decoration:none;"><img src="https://acordes.io/brand/png/logo-horizontal-light-320w.png" width="120" height="29" alt="acordes" style="display:block;border:0;width:120px;height:auto;"></a></td></tr>
<tr><td style="padding:8px 32px 0;font-size:16px;line-height:1.5;">${o.es}</td></tr>
<tr><td style="padding:20px 32px 8px;">
<a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#c29950;color:#1a1916;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px;">${o.cta}</a>
</td></tr>
<tr><td style="padding:16px 32px 0;font-size:13px;line-height:1.5;color:#6b6553;">${o.esNote}</td></tr>
<tr><td style="padding:20px 32px 0;"><hr style="border:0;border-top:1px solid #e6e1d3;margin:0;"></td></tr>
<tr><td style="padding:16px 32px 0;font-size:14px;line-height:1.5;color:#6b6553;">${o.en} <a href="{{ .ConfirmationURL }}" style="color:#1a1916;">${o.ctaEn}</a>.</td></tr>
<tr><td style="padding:8px 32px 28px;font-size:12px;line-height:1.5;color:#9e947d;">${o.enNote}</td></tr>
</table>
<div style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#9e947d;padding:16px;"><img src="https://acordes.io/brand/png/icon-light-64.png" width="14" height="14" alt="" style="vertical-align:-2px;border:0;"> acordes.io</div>
</td></tr>
</table>
</body>
</html>
`;

export const templates = {
  "confirm-sign-up": {
    subject: "Confirma tu correo · acordes",
    es: "Hola. Solo falta confirmar tu correo para empezar a usar <strong>acordes</strong>.",
    cta: "Confirmar correo",
    esNote: "Si no creaste esta cuenta, puedes ignorar este mensaje.",
    en: "Confirm your email to start using acordes:",
    ctaEn: "confirm email",
    enNote: "If you didn't create this account, you can ignore this message.",
  },
  "invite-user": {
    subject: "Te invitaron a acordes",
    es: "Te invitaron a unirte a <strong>acordes</strong>, los acordes y listas de canciones del grupo. Acepta la invitación para crear tu cuenta.",
    cta: "Aceptar invitación",
    esNote: "Si no esperabas esta invitación, puedes ignorar este mensaje.",
    en: "You've been invited to join acordes, the group's chord sheets and set lists:",
    ctaEn: "accept invitation",
    enNote: "If you weren't expecting this, you can ignore this message.",
  },
  "change-email-address": {
    subject: "Confirma tu nuevo correo · acordes",
    es: "Pediste cambiar el correo de tu cuenta en <strong>acordes</strong> de {{ .Email }} a {{ .NewEmail }}. Confirma el cambio con el botón.",
    cta: "Confirmar nuevo correo",
    esNote: "Si no pediste este cambio, ignora este mensaje y tu correo seguirá igual.",
    en: "You asked to change your acordes email from {{ .Email }} to {{ .NewEmail }}:",
    ctaEn: "confirm new email",
    enNote: "If you didn't request this, ignore this message and your email stays the same.",
  },
  "reset-password": {
    subject: "Restablece tu contraseña · acordes",
    es: "Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>acordes</strong>.",
    cta: "Restablecer contraseña",
    esNote: "Si no pediste cambiar tu contraseña, ignora este mensaje; tu contraseña seguirá igual.",
    en: "We received a request to reset the password for your acordes account:",
    ctaEn: "reset password",
    enNote: "If you didn't ask for this, ignore this message; your password stays the same.",
  },
};

for (const [name, t] of Object.entries(templates)) {
  writeFileSync(join(here, `${name}.html`), `<!-- Subject: ${t.subject} -->\n` + layout(t));
}
console.log("wrote", Object.keys(templates).join(", "));
