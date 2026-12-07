import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

type Stage = "Idea" | "MVP" | "Traction" | "Seed" | "Series A";
const STAGES: Stage[] = ["Idea", "MVP", "Traction", "Seed", "Series A"];

const SECTORS = [
  "E-commerce",
  "AI",
  "Fintech",
  "SaaS",
  "Health",
  "Education",
  "Cybersecurity",
  "Marketplace",
  "Logistics",
];

function clampStep(v: number) {
  if (Number.isNaN(v)) return 1;
  return Math.min(3, Math.max(1, v));
}

export default function EntrepreneurStartupCreatePage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();

  const step = useMemo(() => {
    const raw = Number(sp.get("step") ?? "1");
    return clampStep(raw);
  }, [sp]);

  // Step 1
  const [startupName, setStartupName] = useState("");
  const [tagline, setTagline] = useState("");
  const [stage, setStage] = useState<Stage>("MVP");
  const [location, setLocation] = useState("Istanbul, Turkiye");
  const [website, setWebsite] = useState("");
  const [selectedSectors, setSelectedSectors] = useState<string[]>(["E-commerce", "AI"]);

  // Step 2
  const [users, setUsers] = useState<number>(0);
  const [mrr, setMrr] = useState<number>(0);
  const [growth, setGrowth] = useState<number>(0);
  const [targetRaise, setTargetRaise] = useState<number>(0);
  const [raised, setRaised] = useState<number>(0);

  const [milestones, setMilestones] = useState<Record<string, boolean>>({
    "MVP Development": true,
    "Beta Testing": false,
    "First 100 Users": false,
    "Product-Market Fit": false,
    "Revenue Generation": false,
    "Scale to 1000 Users": false,
  });

  // Step 3 (mock data room)
  const [deckOk, setDeckOk] = useState(false);
  const [demoOk, setDemoOk] = useState(false);
  const [financialOk, setFinancialOk] = useState(false);

  const canGoNextStep1 = startupName.trim().length >= 2 &&
    tagline.trim().length >= 10 &&
    selectedSectors.length >= 1 &&
    location.trim().length >= 3;

  const dataRoomScore = useMemo(() => {
    let score = 0;
    if (deckOk) score += 30;
    if (demoOk) score += 20;
    if (financialOk) score += 25;
    return Math.min(100, score);
  }, [deckOk, demoOk, financialOk]);

  function goToStep(n: number) {
    const next = clampStep(n);
    sp.set("step", String(next));
    setSp(sp, { replace: true });
  }

  function toggleSector(s: string) {
    setSelectedSectors((prev) => {
      const has = prev.includes(s);
      if (has) return prev.filter((x) => x !== s);
      return [...prev, s];
    });
  }

  function submitCreate() {
    // Burada normalde supabase insert yapacaksin.
    // Simdilik demo: dashboard'a git
    nav("/dashboard/entrepreneur", { replace: true });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#0f1629] to-[#0a0f1e] text-white">
      <div className="max-w-5xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Girisimci
          </div>

          <h1 className="mt-4 text-3xl md:text-4xl font-semibold">
            Startup olustur, MatchScore’u hazirla
          </h1>
          <p className="mt-2 text-white/70">
            3 adimda temel profilini kur. Sonra dashboard’da tum bloklar dolu gorunsun.
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between text-sm text-white/70">
            <span>Adim {step} / 3</span>
            <span>{step === 1 ? "Temel" : step === 2 ? "Traction" : "Data Room"}</span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-orange-500"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={() => goToStep(1)}
              className={`flex-1 rounded-xl px-3 py-2 text-sm border ${
                step === 1 ? "bg-white/10 border-white/20" : "bg-transparent border-white/10 hover:bg-white/5"
              }`}
            >
              1) Temel
            </button>
            <button
              onClick={() => (canGoNextStep1 ? goToStep(2) : null)}
              className={`flex-1 rounded-xl px-3 py-2 text-sm border ${
                step === 2 ? "bg-white/10 border-white/20" : "bg-transparent border-white/10 hover:bg-white/5"
              } ${!canGoNextStep1 ? "opacity-50 cursor-not-allowed" : ""}`}
              title={!canGoNextStep1 ? "Once Adim 1'i tamamla" : ""}
            >
              2) Traction
            </button>
            <button
              onClick={() => (canGoNextStep1 ? goToStep(3) : null)}
              className={`flex-1 rounded-xl px-3 py-2 text-sm border ${
                step === 3 ? "bg-white/10 border-white/20" : "bg-transparent border-white/10 hover:bg-white/5"
              } ${!canGoNextStep1 ? "opacity-50 cursor-not-allowed" : ""}`}
              title={!canGoNextStep1 ? "Once Adim 1'i tamamla" : ""}
            >
              3) Data Room
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-3xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Form */}
            <div className="lg:col-span-2">
              {step === 1 && (
                <div>
                  <h2 className="text-xl font-semibold">Temel Bilgiler</h2>
                  <p className="text-white/70 mt-1">
                    Dashboard’daki ust startup karti buradan beslenir.
                  </p>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Startup Adi *</label>
                      <input
                        value={startupName}
                        onChange={(e) => setStartupName(e.target.value)}
                        placeholder="Orn: AI Commerce Pro"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Kisa Aciklama (tagline) *</label>
                      <input
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder="1 cumle ile ne yapiyorsun?"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                      <div className="mt-1 text-xs text-white/50">
                        Min 10 karakter. ({tagline.length}/140)
                      </div>
                    </div>

                    <div>
                      <label className="text-sm text-white/70">Asama *</label>
                      <select
                        value={stage}
                        onChange={(e) => setStage(e.target.value as Stage)}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-sm text-white/70">Konum *</label>
                      <input
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Orn: Istanbul, Turkiye"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Website (opsiyonel)</label>
                      <input
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Sektor Etiketleri *</label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {SECTORS.map((s) => {
                          const active = selectedSectors.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() => toggleSector(s)}
                              className={`rounded-full px-3 py-1.5 text-sm border transition ${
                                active
                                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-100"
                                  : "bg-transparent border-white/10 text-white/70 hover:bg-white/5"
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                      {selectedSectors.length === 0 && (
                        <div className="mt-2 text-sm text-orange-200">
                          En az 1 sektor secmelisin.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="text-xl font-semibold">Traction</h2>
                  <p className="text-white/70 mt-1">
                    Bu bilgiler “Startup Ilerleme” ve metrik kartlarini doldurur.
                  </p>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-white/70">Kullanici Sayisi</label>
                      <input
                        type="number"
                        value={users}
                        onChange={(e) => setUsers(Number(e.target.value))}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70">MRR</label>
                      <input
                        type="number"
                        value={mrr}
                        onChange={(e) => setMrr(Number(e.target.value))}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70">Aylik Buyume (%)</label>
                      <input
                        type="number"
                        value={growth}
                        onChange={(e) => setGrowth(Number(e.target.value))}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white/70">Hedef Yatirim</label>
                      <input
                        type="number"
                        value={targetRaise}
                        onChange={(e) => setTargetRaise(Number(e.target.value))}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-sm text-white/70">Toplanan</label>
                      <input
                        type="number"
                        value={raised}
                        onChange={(e) => setRaised(Number(e.target.value))}
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-white/25"
                      />
                    </div>
                  </div>

                  <div className="mt-8 rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="text-sm text-white/70 mb-3">MVP Tamamlanma</div>
                    <div className="space-y-2">
                      {Object.keys(milestones).map((k) => (
                        <label key={k} className="flex items-center gap-3 text-sm">
                          <input
                            type="checkbox"
                            checked={milestones[k]}
                            onChange={(e) =>
                              setMilestones((p) => ({ ...p, [k]: e.target.checked }))
                            }
                            className="h-4 w-4"
                          />
                          <span className="text-white/80">{k}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="text-xl font-semibold">Data Room</h2>
                  <p className="text-white/70 mt-1">
                    Simdilik demo: kutulari isaretle. Sonra upload baglariz.
                  </p>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className="rounded-2xl border border-white/10 bg-black/20 p-4 cursor-pointer hover:bg-white/5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Pitch Deck</div>
                          <div className="text-xs text-white/60 mt-1">PDF</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={deckOk}
                          onChange={(e) => setDeckOk(e.target.checked)}
                          className="h-5 w-5"
                        />
                      </div>
                    </label>

                    <label className="rounded-2xl border border-white/10 bg-black/20 p-4 cursor-pointer hover:bg-white/5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Demo</div>
                          <div className="text-xs text-white/60 mt-1">Link / MP4</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={demoOk}
                          onChange={(e) => setDemoOk(e.target.checked)}
                          className="h-5 w-5"
                        />
                      </div>
                    </label>

                    <label className="rounded-2xl border border-white/10 bg-black/20 p-4 cursor-pointer hover:bg-white/5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">Financial Model</div>
                          <div className="text-xs text-white/60 mt-1">XLSX / PDF</div>
                        </div>
                        <input
                          type="checkbox"
                          checked={financialOk}
                          onChange={(e) => setFinancialOk(e.target.checked)}
                          className="h-5 w-5"
                        />
                      </div>
                    </label>
                  </div>

                  <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">Data Room Saglik Skoru</div>
                        <div className="text-xs text-white/60 mt-1">
                          (Deck + Demo + Financial)
                        </div>
                      </div>
                      <div className="text-2xl font-semibold">{dataRoomScore}</div>
                    </div>
                    <div className="mt-3 h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-500"
                        style={{ width: `${dataRoomScore}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Preview */}
            <div className="lg:col-span-1">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4 sticky top-6">
                <div className="text-sm text-white/70">Canli Onizleme</div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-black/10 p-4">
                  <div className="text-lg font-semibold">
                    {startupName.trim() ? startupName : "Startup Adi"}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-white/10 px-2 py-1">{stage}</span>
                    {selectedSectors.slice(0, 2).map((s) => (
                      <span key={s} className="rounded-full bg-white/10 px-2 py-1">
                        {s}
                      </span>
                    ))}
                    {selectedSectors.length > 2 && (
                      <span className="rounded-full bg-white/10 px-2 py-1">
                        +{selectedSectors.length - 2}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 text-sm text-white/70">
                    {tagline.trim() ? tagline : "Kisa aciklama burada gorunur."}
                  </div>
                  <div className="mt-3 text-xs text-white/60">
                    {location.trim() ? location : "Konum"}
                    {website.trim() ? ` • ${website}` : ""}
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="text-sm text-white/70">Hizli Not</div>
                  <ul className="mt-2 space-y-2 text-sm text-white/70 list-disc pl-5">
                    <li>Adim 1 tamamlanmadan ileri adimlar kilitli.</li>
                    <li>Son adimda “Olustur” ile dashboard’a gideceksin.</li>
                  </ul>
                </div>

                {/* Actions */}
                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => (step > 1 ? goToStep(step - 1) : null)}
                    className={`flex-1 rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5 ${
                      step === 1 ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    Geri
                  </button>

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (step === 1 && !canGoNextStep1) return;
                        goToStep(step + 1);
                      }}
                      className={`flex-1 rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-blue-600 to-orange-600 hover:opacity-90 ${
                        step === 1 && !canGoNextStep1 ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      title={step === 1 && !canGoNextStep1 ? "Zorunlu alanlari doldur" : ""}
                    >
                      Devam Et
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={submitCreate}
                      className="flex-1 rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-emerald-600 to-blue-600 hover:opacity-90"
                    >
                      Startup’i Olustur
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => nav("/dashboard/entrepreneur", { replace: true })}
                  className="mt-3 w-full rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
                >
                  Dashboard’a Don
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer hint */}
        <div className="mt-6 text-center text-xs text-white/50">
          Not: Bu sayfa demo state ile calisir. Sonra Supabase insert + upload baglariz.
        </div>
      </div>
    </div>
  );
}
