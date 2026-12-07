// supabase/functions/career-application-review-notify/index.ts

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const MAIL_FROM = Deno.env.get("MAIL_FROM") || "ScaleVestX <noreply@anilkus.site>";

serve(async (req) => {
  try {
    const body = await req.json();

    const {
      email,
      full_name,
      status,
      position_title,
      decision_reason,
    } = body;

    if (!email || !status) {
      return new Response(JSON.stringify({ error: "Missing data" }), { status: 400 });
    }

    let subject = "";
    let html = "";

    // 🎯 STATUS BASED MAIL
    if (status === "approved") {
      subject = "Başvurunuz Onaylandı 🎉";
      html = `
        <h2>Merhaba ${full_name},</h2>
        <p><strong>${position_title}</strong> başvurunuz onaylandı.</p>
        <p>Ekibimiz en kısa sürede sizinle iletişime geçecektir.</p>
        <br/>
        <p>ScaleVestX</p>
      `;
    } else if (status === "rejected") {
      subject = "Başvurunuz Hakkında Bilgilendirme";
      html = `
        <h2>Merhaba ${full_name},</h2>
        <p><strong>${position_title}</strong> başvurunuz bu aşamada olumlu değerlendirilememiştir.</p>
        ${
          decision_reason
            ? `<p><strong>Gerekçe:</strong> ${decision_reason}</p>`
            : ""
        }
        <br/>
        <p>İlginiz için teşekkür ederiz.</p>
        <p>ScaleVestX</p>
      `;
    } else {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        status: 200,
      });
    }

    // 📩 RESEND API
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: email,
        subject,
        html,
      }),
    });

    const data = await res.json();

    return new Response(JSON.stringify({ ok: true, data }), {
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
    });
  }
});