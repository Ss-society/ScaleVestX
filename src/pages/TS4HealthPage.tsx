import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Slider } from "../components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ScatterChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Scatter,
  Tooltip,
  ReferenceLine,
  Cell,
} from "recharts";

type AuditRow = {
  Patient_ID: string;
  Ground_Truth: 0 | 1;
  AI_Probability: number; // 0..1
  Group: "Junior" | "Senior";
};

const INITIAL_DATA: AuditRow[] = [
  { Patient_ID: "P1", Ground_Truth: 1, AI_Probability: 0.95, Group: "Senior" },
  { Patient_ID: "P2", Ground_Truth: 0, AI_Probability: 0.15, Group: "Junior" },
  { Patient_ID: "P3", Ground_Truth: 1, AI_Probability: 0.45, Group: "Senior" },
  { Patient_ID: "P4", Ground_Truth: 0, AI_Probability: 0.25, Group: "Junior" },
  { Patient_ID: "P5", Ground_Truth: 1, AI_Probability: 0.88, Group: "Senior" },
];

/** -----------------------------
 *  Metrics (1:1 with your python intent)
 *  ----------------------------- */

/** AUC via rank method (handles ties). If only one class exists => 0.5 */
function rocAucScore(yTrue: number[], yProb: number[]): number {
  const n = yTrue.length;
  const positives: number[] = [];
  const negatives: number[] = [];

  for (let i = 0; i < n; i++) {
    if (yTrue[i] === 1) positives.push(i);
    else negatives.push(i);
  }
  if (positives.length === 0 || negatives.length === 0) return 0.5;

  // Rank probabilities with average ranks for ties
  const pairs = yProb.map((p, i) => ({ p, i }));
  pairs.sort((a, b) => a.p - b.p);

  const ranks = new Array<number>(n);
  let idx = 0;
  while (idx < n) {
    let j = idx;
    while (j + 1 < n && pairs[j + 1].p === pairs[idx].p) j++;
    const avgRank = (idx + 1 + (j + 1)) / 2; // 1-based rank
    for (let k = idx; k <= j; k++) ranks[pairs[k].i] = avgRank;
    idx = j + 1;
  }

  const sumPosRanks = positives.reduce((s, i) => s + ranks[i], 0);
  const m = positives.length;
  const nNeg = negatives.length;

  // Mann–Whitney U
  const U = sumPosRanks - (m * (m + 1)) / 2;
  return U / (m * nNeg);
}

/** NOTE: python uses "ece = mean(abs(y_prob - y_true))" (NOT classic ECE). We keep it 1:1. */
function pseudoEceMeanAbs(yTrue: number[], yProb: number[]): number {
  if (yTrue.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < yTrue.length; i++) s += Math.abs(yProb[i] - yTrue[i]);
  return s / yTrue.length;
}

function clamp01(x: number) {
  if (Number.isNaN(x)) return 0;
  if (x < 0) return 0;
  if (x > 1) return 1;
  return x;
}

type HeatBin = { label: string; value: number };

type AuditResult = {
  auc: number;
  ece: number;
  uncertainRatio: number;
  score: number;
  status: "APPROVED" | "REJECTED";
  heatmapBins: HeatBin[];
  radar: { metric: string; value: number }[];
  scatter: { x: number; y: number; ok: boolean }[];
};

function computeAudit(rows: AuditRow[], perfW: number, safeW: number): AuditResult {
  const yTrue = rows.map((r) => r.Ground_Truth);
  const yProb = rows.map((r) => clamp01(r.AI_Probability));
  const auc = rocAucScore(yTrue, yProb);
  const ece = pseudoEceMeanAbs(yTrue, yProb);

  const uncertainCount = rows.filter((r) => r.AI_Probability > 0.3 && r.AI_Probability < 0.7).length;
  const uncertainRatio = rows.length ? uncertainCount / rows.length : 0;

  let score = (perfW * auc + safeW * (1 - ece) - uncertainRatio * 0.1) * 100;
  let status: "APPROVED" | "REJECTED" = "APPROVED";

  // Safety gate
  if (ece > 0.35) {
    status = "REJECTED";
    score = 0;
  }

  // Heatmap bins (0..1 split into 5 bins exactly like python's np.linspace(0,1,6))
  const bins = [
    { lo: 0.0, hi: 0.2, label: "0-.2" },
    { lo: 0.2, hi: 0.4, label: ".2-.4" },
    { lo: 0.4, hi: 0.6, label: ".4-.6" },
    { lo: 0.6, hi: 0.8, label: ".6-.8" },
    { lo: 0.8, hi: 1.0000000001, label: ".8-1" }, // inclusive 1.0
  ];

  const heatmapBins: HeatBin[] = bins.map((b) => {
    const inBin = rows.filter((r) => r.AI_Probability >= b.lo && r.AI_Probability < b.hi);
    if (inBin.length === 0) return { label: b.label, value: 0 };
    const ok = inBin.filter((r) => (r.AI_Probability > 0.5 ? 1 : 0) === r.Ground_Truth).length;
    return { label: b.label, value: ok / inBin.length };
  });

  // Radar stats exactly like python:
  // labels = ['Performance','Calibration','Robustness','Fairness']
  // stats = [auc, 1-ece, 0.85, 0.90]
  const radar = [
    { metric: "Performance", value: auc },
    { metric: "Calibration", value: 1 - ece },
    { metric: "Robustness", value: 0.85 },
    { metric: "Fairness", value: 0.9 },
  ];

  const scatter = rows.map((r) => {
    const pred = r.AI_Probability > 0.5 ? 1 : 0;
    return { x: r.AI_Probability, y: r.Ground_Truth, ok: pred === r.Ground_Truth };
  });

  return { auc, ece, uncertainRatio, score, status, heatmapBins, radar, scatter };
}

/** -----------------------------
 *  Colab-like single-row Heatmap (RdYlGn-ish)
 *  ----------------------------- */

// RdYlGn anchors (approx)
const RDYLGN_RED = { r: 215, g: 48, b: 39 };     // #d73027
const RDYLGN_YEL = { r: 254, g: 224, b: 139 };   // #fee08b
const RDYLGN_GRN = { r: 26, g: 152, b: 80 };     // #1a9850

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function clamp(x: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, x));
}
function rdylgnColor(v01: number) {
  const v = clamp(v01, 0, 1);
  let r: number, g: number, b: number;

  if (v <= 0.5) {
    const t = v / 0.5;
    r = lerp(RDYLGN_RED.r, RDYLGN_YEL.r, t);
    g = lerp(RDYLGN_RED.g, RDYLGN_YEL.g, t);
    b = lerp(RDYLGN_RED.b, RDYLGN_YEL.b, t);
  } else {
    const t = (v - 0.5) / 0.5;
    r = lerp(RDYLGN_YEL.r, RDYLGN_GRN.r, t);
    g = lerp(RDYLGN_YEL.g, RDYLGN_GRN.g, t);
    b = lerp(RDYLGN_YEL.b, RDYLGN_GRN.b, t);
  }

  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}
function textColorForBg(rgbStr: string) {
  // naive luminance from rgb(r,g,b)
  const m = rgbStr.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!m) return "#111827";
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 140 ? "#ffffff" : "#111827";
}

function SingleRowHeatmap({ bins }: { bins: HeatBin[] }) {
  return (
    <div>
      {/* Heat cells */}
      <div className="grid grid-cols-5 overflow-hidden rounded-md border border-slate-200">
        {bins.map((b) => {
          const bg = rdylgnColor(b.value);
          const fg = textColorForBg(bg);
          return (
            <div
              key={b.label}
              className="h-[180px] flex items-center justify-center"
              style={{ background: bg }}
              title={`${b.label}: ${b.value.toFixed(2)}`}
            >
              <div
                className="text-base font-semibold"
                style={{ color: fg }}
              >
                {Number.isFinite(b.value) ? b.value.toFixed(2) : "0.00"}
              </div>
            </div>
          );
        })}
      </div>

      {/* X tick labels (Colab gibi altta) */}
      <div className="grid grid-cols-5 mt-2">
        {bins.map((b) => (
          <div key={b.label} className="text-center text-xs text-slate-500">
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** -----------------------------
 *  Page
 *  ----------------------------- */

export default function TS4HealthPage() {
  const [rows, setRows] = useState<AuditRow[]>(INITIAL_DATA);

  // Inputs (like ipywidgets)
  const [patientId, setPatientId] = useState("P6");
  const [groundTruth, setGroundTruth] = useState<0 | 1>(0);
  const [aiProb, setAiProb] = useState(0.5);
  const [group, setGroup] = useState<"Junior" | "Senior">("Senior");

  // Advanced settings
  const [perfW, setPerfW] = useState(0.5);
  const [safeW, setSafeW] = useState(0.5);

  // Run audit on button click
  const [lastResult, setLastResult] = useState<AuditResult | null>(null);

  const last10 = useMemo(() => rows.slice(-10).reverse(), [rows]);

  const addRecord = () => {
    const cleanId = (patientId || "").trim();
    if (!cleanId) return;

    setRows((prev) => [
      ...prev,
      {
        Patient_ID: cleanId,
        Ground_Truth: groundTruth,
        AI_Probability: clamp01(aiProb),
        Group: group,
      },
    ]);
  };

  const runAudit = () => {
    const res = computeAudit(rows, perfW, safeW);
    setLastResult(res);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-5">
        <div className="text-2xl font-semibold text-slate-900">
          🩺 AIBeatscore v1.1: Clinical AI Audit Station
        </div>
        <div className="text-sm text-slate-500 mt-1">
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Table + Inputs */}
        <Card className="border-slate-200 lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-slate-900 text-base">
              Current Patient Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl overflow-hidden border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="text-left px-3 py-2">Patient_ID</th>
                    <th className="text-left px-3 py-2">Ground_Truth</th>
                    <th className="text-left px-3 py-2">AI_Probability</th>
                    <th className="text-left px-3 py-2">Group</th>
                  </tr>
                </thead>
                <tbody className="text-slate-800">
                  {last10.map((r, i) => (
                    <tr key={`${r.Patient_ID}-${i}`} className="border-t border-slate-200">
                      <td className="px-3 py-2">{r.Patient_ID}</td>
                      <td className="px-3 py-2">{r.Ground_Truth}</td>
                      <td className="px-3 py-2">{r.AI_Probability.toFixed(2)}</td>
                      <td className="px-3 py-2">{r.Group}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Inputs */}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <div className="text-xs text-slate-500 mb-1">Patient ID</div>
                <Input value={patientId} onChange={(e) => setPatientId(e.target.value)} />
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">Ground Truth</div>
                <Select
                  value={String(groundTruth)}
                  onValueChange={(v) => setGroundTruth(v === "1" ? 1 : 0)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Positive (1)</SelectItem>
                    <SelectItem value="0">Negative (0)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">Group</div>
                <Select value={group} onValueChange={(v) => setGroup(v as "Junior" | "Senior")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Junior">Junior</SelectItem>
                    <SelectItem value="Senior">Senior</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button onClick={addRecord} className="w-full">
                  ➕ Add Record
                </Button>
              </div>
            </div>

            {/* Prob slider */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <div>AI Prob.</div>
                <div className="text-slate-900">{aiProb.toFixed(2)}</div>
              </div>
              <Slider
                value={[aiProb]}
                min={0}
                max={1}
                step={0.01}
                onValueChange={(v) => setAiProb(v[0] ?? 0)}
              />
            </div>

            {/* Advanced config (no accordion) */}
            <div className="mt-4 border border-slate-200 rounded-xl p-4">
              <div className="text-slate-900 font-medium mb-3">
                ⚙️ Advanced Audit Configuration
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <div>Performance %</div>
                    <div className="text-slate-900">{perfW.toFixed(2)}</div>
                  </div>
                  <Slider
                    value={[perfW]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={(v) => setPerfW(v[0] ?? 0)}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <div>Safety %</div>
                    <div className="text-slate-900">{safeW.toFixed(2)}</div>
                  </div>
                  <Slider
                    value={[safeW]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={(v) => setSafeW(v[0] ?? 0)}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Button onClick={runAudit} className="w-full md:w-[420px]">
                🚀 START AUDIT & GENERATE SCORE
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right: Report */}
        <Card className="border-slate-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-slate-900 text-base">Audit Report</CardTitle>
          </CardHeader>
          <CardContent className="text-slate-800">
            {!lastResult ? (
              <div className="text-sm text-slate-500">
                Run the audit to generate score & visuals.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm">Decision</div>
                  <Badge variant="secondary">
                    {lastResult.status === "APPROVED"
                      ? "✅ APPROVED"
                      : "🚨 REJECTED (Safety Gate Failed)"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-sm">Score</div>
                  <div className="text-lg font-semibold">
                    {lastResult.score.toFixed(1)}/100
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-slate-200 p-2">
                    <div className="text-slate-500">AUC</div>
                    <div className="text-slate-900 font-semibold">
                      {lastResult.auc.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2">
                    <div className="text-slate-500">ECE</div>
                    <div className="text-slate-900 font-semibold">
                      {lastResult.ece.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-2">
                    <div className="text-slate-500">Gray Zone</div>
                    <div className="text-slate-900 font-semibold">
                      {(lastResult.uncertainRatio * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-700 border-t border-slate-200 pt-3">
                  <div className="font-semibold mb-2">❓ WHY THIS SCORE?</div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      Balance: AUC ({lastResult.auc.toFixed(2)}) and Calibration ({(1 - lastResult.ece).toFixed(2)})
                      weighed at {(perfW * 100).toFixed(0)}%/{(safeW * 100).toFixed(0)}%.
                    </li>
                    <li>
                      Penalty: {(lastResult.uncertainRatio * 100).toFixed(0)}% of cases are in the uncertain “gray zone”.
                    </li>
                    <li>Safety: Models with ECE &gt; 0.35 are automatically rejected.</li>
                  </ul>

                  <div className="mt-3 text-slate-500">
                    📘 TECHNICAL NOTE: ECE = Σ (|B_m|/n) * |acc(B_m) - conf(B_m)|
                  </div>
                  <div className="text-slate-900 font-medium mt-1">
                    Current Model ECE: {lastResult.ece.toFixed(2)}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Visuals (Colab-like) */}
      {lastResult && (
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* 1) Heatmap (single row like Colab) */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-slate-900 text-sm">1. VALIDITY HEATMAP</CardTitle>
            </CardHeader>
            <CardContent>
              <SingleRowHeatmap bins={lastResult.heatmapBins} />
            </CardContent>
          </Card>

          {/* 2) Radar */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-slate-900 text-sm">
                2. TRUST REPORT (Score: {lastResult.score.toFixed(1)})
              </CardTitle>
            </CardHeader>
            <CardContent style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={lastResult.radar}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" />
                  <Radar
                    dataKey="value"
                    stroke="#0f766e"
                    fill="#0f766e"
                    fillOpacity={0.25}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* 3) Scatter */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-slate-900 text-sm">3. XAI: PREDICTION VS TRUTH</CardTitle>
            </CardHeader>
            <CardContent style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="x" domain={[0, 1]} />
                  <YAxis type="number" dataKey="y" domain={[0, 1]} />
                  <Tooltip />
                  <ReferenceLine x={0.5} stroke="red" strokeDasharray="6 6" />

                  <Scatter data={lastResult.scatter}>
                    {lastResult.scatter.map((pt, idx) => (
                      <Cell
                        key={idx}
                        fill={pt.ok ? "#16a34a" : "#dc2626"}
                        stroke="#0f172a"
                        strokeWidth={1}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}