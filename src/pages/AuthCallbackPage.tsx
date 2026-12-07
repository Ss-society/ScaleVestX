import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";

type UserType = "investor" | "entrepreneur" | "advisor";

function safeStr(v: any) {
  return typeof v === "string" ? v.trim() : "";
}

function isUserType(v: string): v is UserType {
  return v === "investor" || v === "entrepreneur" || v === "advisor";
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Trigger profiles row'u oluşturuyor.
 * Burada sadece update + retry yapıyoruz.
 */
async function updateProfileWithRetry(payload: any, userId: string, tries = 8) {
  let lastErr: any = null;

  for (let i = 0; i < tries; i++) {
    const { error } = await supabase
      .from("profiles")
      .update(payload)
      .eq("user_id", userId);

    if (!error) return;

    lastErr = error;
    const msg = (error as any)?.message?.toLowerCase?.() || "";

    if (
      msg.includes("policy") ||
      msg.includes("permission") ||
      msg.includes("row level security")
    ) {
      throw error;
    }

    await sleep(180);
  }

  throw lastErr || new Error("profiles update retry limit reached");
}

/**
 * Advisor domain provisioning
 * advisor dashboard'ın veri kaynağı advisor_profiles olduğu için
 * callback aşamasında bu satırı garanti ediyoruz.
 */
async function ensureAdvisorProfile(params: {
  userId: string;
  email: string;
  fullName: string;
  position: string;
  company: string;
  location: string;
  website: string;
  phone: string;
}) {
  const { userId, email, fullName, position, company } = params;

  console.log("ensureAdvisorProfile:start", {
    userId,
    email,
    fullName,
    position,
    company,
  });

  const { data: existing, error: existingErr } = await supabase
    .from("advisor_profiles")
    .select(
      "id, user_id, display_name, contact_email, title, is_premium, public_slug, plan_code, is_active"
    )
    .eq("user_id", userId)
    .maybeSingle();

  console.log("ensureAdvisorProfile:existing", { existing, existingErr });

  if (existingErr) throw existingErr;

  const displayName = fullName || "Danışman";
  const title =
    position || (company ? `${company} • Danışman` : "Danışman & Mentor");

  const generatedSlug =
    (fullName || "danisman")
      .toLocaleLowerCase("tr-TR")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-") || `advisor-${userId.slice(0, 8)}`;

  if (!existing) {
    const insertPayload: any = {
      user_id: userId,
      public_slug: generatedSlug,
      display_name: displayName,
      contact_email: email || null,
      title: title || null,
      avatar_url: null,
      is_verified: false,
      is_premium: false,
      is_active: true,
      plan_code: "free",
      short_bio: fullName || null,
      about_text: null,
      location_text: null,
      hourly_rate: 0,
      years_experience_text: null,
      response_time_text: "24 saat içinde",
      total_sessions: 0,
      success_rate: 0,
      rating_avg: 0,
      rating_count: 0,
      total_funding_helped_text: null,
      featured_badge_text: null,
      linkedin_url: null,
      website_url: null,
    };

    const { data: inserted, error: insertErr } = await supabase
      .from("advisor_profiles")
      .insert(insertPayload)
      .select("*")
      .single();

    console.log("ensureAdvisorProfile:insert", {
      insertPayload,
      inserted,
      insertErr,
    });

    if (insertErr) throw insertErr;
  } else {
    const updatePayload: any = {
      display_name: existing.display_name || displayName,
      contact_email: existing.contact_email || email || null,
      title: existing.title || title || null,
      public_slug: existing.public_slug || generatedSlug,
      plan_code: existing.plan_code || "free",
      is_active: existing.is_active ?? true,
    };

    const { data: updated, error: updateErr } = await supabase
      .from("advisor_profiles")
      .update(updatePayload)
      .eq("id", existing.id)
      .select("*")
      .single();

    console.log("ensureAdvisorProfile:update", {
      updatePayload,
      updated,
      updateErr,
    });

    if (updateErr) throw updateErr;
  }

  const { data: verifyRow, error: verifyErr } = await supabase
    .from("advisor_profiles")
    .select(
      "id, user_id, display_name, contact_email, title, is_premium, plan_code, public_slug, is_active"
    )
    .eq("user_id", userId)
    .single();

  console.log("ensureAdvisorProfile:verify", { verifyRow, verifyErr });

  if (verifyErr || !verifyRow) {
    throw verifyErr || new Error("advisor_profiles verification failed");
  }
}

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const typeParam = useMemo(() => {
    const rawType = safeStr(searchParams.get("type"));
    return isUserType(rawType) ? rawType : "";
  }, [searchParams]);

  const [msg, setMsg] = useState("Hesabınız doğrulanıyor...");

  useEffect(() => {
    let cancelled = false;

    const goLogin = (t: UserType | "") => {
      const final = isUserType(t) ? t : "investor";
      setTimeout(() => {
        if (cancelled) return;
        navigate(
          final === "investor" ? "/investor-login" : `/login?type=${final}`,
          { replace: true }
        );
      }, 700);
    };

    const run = async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");

        if (code) {
          const { error: exErr } = await supabase.auth.exchangeCodeForSession(
            window.location.href
          );

          if (exErr) {
            if (!cancelled) {
              setMsg("Doğrulama başarısız. Giriş sayfasına yönlendiriliyorsunuz...");
              goLogin(typeParam);
            }
            return;
          }

          url.searchParams.delete("code");
          window.history.replaceState(
            {},
            document.title,
            url.pathname + (url.search ? url.search : "")
          );
        }

        const { data, error } = await supabase.auth.getSession();

        if (error) {
          if (!cancelled) {
            setMsg("Doğrulama başarısız. Giriş sayfasına yönlendiriliyorsunuz...");
            goLogin(typeParam);
          }
          return;
        }

        const sessionUser = data.session?.user;
        if (!sessionUser) {
          if (!cancelled) {
            setMsg("Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...");
            goLogin(typeParam);
          }
          return;
        }

        const user = sessionUser;
        const userId = user.id;
        const email = user.email || "";

        const md: any = user.user_metadata || {};
        const roleFromMd = safeStr(md.role);

        const finalRole: UserType = isUserType(roleFromMd)
          ? roleFromMd
          : ((typeParam || "investor") as UserType);

        console.log("AuthCallback:session", {
          userId,
          email,
          roleFromMd,
          typeParam,
          finalRole,
          md,
        });

        if (finalRole === "investor") {
          if (!cancelled) {
            setMsg("Doğrulama tamamlandı. KYC sayfasına yönlendiriliyorsunuz...");
            setTimeout(() => {
              if (!cancelled) navigate("/investor/kyc", { replace: true });
            }, 500);
          }
          return;
        }

        if (!cancelled) setMsg("Profiliniz hazırlanıyor...");

        const fullName = safeStr(md.full_name);
        const phone = safeStr(md.phone);
        const position = safeStr(md.position);
        const location = safeStr(md.location);

        const company = safeStr(md.company);
        const website = safeStr(md.website);

        const oneLiner = safeStr(md.one_liner);
        const sector = safeStr(md.sector) || safeStr(md.industry);
        const stage = safeStr(md.stage);
        const fundraisingTargetUsd =
          typeof md.fundraising_target_usd === "number"
            ? md.fundraising_target_usd
            : safeStr(md.fundraising_target_usd)
            ? Number(md.fundraising_target_usd)
            : null;

        const profileUpdatePayload: any = {
          role: finalRole,
          email: email || null,
          full_name: fullName || null,
          phone: phone || null,
          headline: position || null,
          location: location || null,
        };

        console.log("AuthCallback:profileUpdatePayload", profileUpdatePayload);

        await updateProfileWithRetry(profileUpdatePayload, userId);

        if (finalRole === "entrepreneur" && company) {
          const { data: existing, error: exErr } = await supabase
            .from("startups")
            .select("id")
            .eq("owner_id", userId)
            .limit(1);

          console.log("AuthCallback:startupExisting", { existing, exErr });

          if (!exErr && (!existing || existing.length === 0)) {
            const startupPayload: any = {
              owner_id: userId,
              name: company,
              website: website || null,
              sector: sector || null,
              stage: stage || null,
              one_liner: oneLiner || null,
              fundraising_target_usd: Number.isFinite(fundraisingTargetUsd as any)
                ? fundraisingTargetUsd
                : null,
              location: location || null,
              visibility_status: "draft",
            };

            const { data: startupInserted, error: stErr } = await supabase
              .from("startups")
              .insert(startupPayload)
              .select("*");

            console.log("AuthCallback:startupInsert", {
              startupPayload,
              startupInserted,
              stErr,
            });

            if (stErr) {
              console.warn("startups insert failed:", stErr.message);
            }
          }
        }

        if (finalRole === "advisor") {
          if (!cancelled) setMsg("Danışman profiliniz hazırlanıyor...");

          await ensureAdvisorProfile({
            userId,
            email,
            fullName,
            position,
            company,
            location,
            website,
            phone,
          });
        }

        if (!cancelled) setMsg("Doğrulama tamamlandı. Devam ediyorsunuz...");

        if (finalRole === "entrepreneur") {
          setTimeout(() => {
            if (!cancelled) {
              navigate(
                `/phone-verification?email=${encodeURIComponent(email)}&type=entrepreneur`,
                { replace: true }
              );
            }
          }, 650);
          return;
        }

        setTimeout(() => {
          if (!cancelled) navigate("/dashboard/advisor", { replace: true });
        }, 650);
      } catch (e: any) {
        console.warn("AuthCallback unexpected error:", e);
        if (!cancelled) {
          setMsg(`Beklenmeyen hata: ${e?.message || "unknown error"}`);
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [navigate, typeParam]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center">
        <div className="text-lg font-semibold">ScaleVestX</div>
        <div className="mt-3 text-sm text-slate-300">{msg}</div>

        <div className="mt-6 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full w-1/2 bg-emerald-600 animate-pulse" />
        </div>

        <div className="mt-4 text-xs text-slate-500">
          Bu sayfa doğrulama için otomatik kullanılır.
        </div>
      </div>
    </div>
  );
}