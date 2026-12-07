// src/lib/db.ts
import { supabase } from "./supabase";

export type ProfileRow = {
  user_id: string;
  email?: string | null;
  role?: string | null;

  full_name?: string | null;
  headline?: string | null;
  bio?: string | null;
  location?: string | null;
  country?: string | null;
  city?: string | null;

  avatar_url?: string | null;
  website?: string | null;
  linkedin?: string | null;
  twitter?: string | null;

  is_pro?: boolean | null;
  pro_since?: string | null;
  pro_until?: string | null;

  kyc_status?: string | null;
  kyc_rejection_reason?: string | null;

  created_at?: string | null;
  updated_at?: string | null;
};

export type StartupRow = {
  id: string;
  owner_id: string;

  name: string;
  tagline?: string | null;
  description?: string | null;

  sector?: string | null;
  sub_sector?: string | null;
  stage?: string | null;

  country?: string | null;
  city?: string | null;

  website?: string | null;
  demo_url?: string | null;

  logo_url?: string | null;
  cover_url?: string | null;

  users_count?: number | null;
  paying_customers?: number | null;
  mrr?: number | null;
  arr?: number | null;
  monthly_growth_pct?: number | null;

  raise_target?: number | null;
  valuation_pre_money?: number | null;
  last_round?: string | null;
  total_raised?: number | null;

  created_at?: string | null;
  updated_at?: string | null;
};

export type StartupDocRow = {
  id: string;
  startup_id: string;
  owner_id: string;
  doc_type: string; // pitch_deck, financials, traction, legal, kyc, other
  title?: string | null;
  file_path: string;
  file_name?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export async function requireUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Not authenticated");
  return data.user;
}

// PROFILES
export async function getMyProfile(): Promise<ProfileRow | null> {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function updateMyProfile(patch: Partial<ProfileRow>): Promise<ProfileRow> {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", user.id)
    .select("*")
    .single();
  if (error) throw error;
  return data as ProfileRow;
}

// STARTUP
export async function getMyStartup(): Promise<StartupRow | null> {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("startups")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function upsertMyStartup(payload: Partial<StartupRow> & { name: string }): Promise<StartupRow> {
  const user = await requireUser();
  const existing = await getMyStartup();

  if (existing?.id) {
    const { data, error } = await supabase
      .from("startups")
      .update({ ...payload })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw error;
    return data as StartupRow;
  }

  const { data, error } = await supabase
    .from("startups")
    .insert({
      owner_id: user.id,
      ...payload,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as StartupRow;
}

// DOCS
export async function listMyDocs(startupId: string): Promise<StartupDocRow[]> {
  const user = await requireUser();
  const { data, error } = await supabase
    .from("startup_documents")
    .select("*")
    .eq("owner_id", user.id)
    .eq("startup_id", startupId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as StartupDocRow[];
}

export async function uploadStartupDoc(args: {
  startupId: string;
  file: File;
  docType: StartupDocRow["doc_type"];
  title?: string;
}) {
  const user = await requireUser();

  // storage path convention:
  // startup-docs/<uid>/<startupId>/<timestamp>_<filename>
  const safeName = args.file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${user.id}/${args.startupId}/${Date.now()}_${safeName}`;

  const { error: upErr } = await supabase.storage
    .from("startup-docs")
    .upload(path, args.file, { upsert: false, contentType: args.file.type });

  if (upErr) throw upErr;

  const { data, error } = await supabase
    .from("startup_documents")
    .insert({
      startup_id: args.startupId,
      owner_id: user.id,
      doc_type: args.docType,
      title: args.title ?? args.file.name,
      file_path: path,
      file_name: args.file.name,
      mime_type: args.file.type,
      size_bytes: args.file.size,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as StartupDocRow;
}

export async function getDocSignedUrl(filePath: string, expiresInSec = 120) {
  const { data, error } = await supabase.storage
    .from("startup-docs")
    .createSignedUrl(filePath, expiresInSec);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteDoc(docId: string, filePath?: string | null) {
  const user = await requireUser();

  const { error: delDbErr } = await supabase
    .from("startup_documents")
    .delete()
    .eq("id", docId)
    .eq("owner_id", user.id);
  if (delDbErr) throw delDbErr;

  if (filePath) {
    const { error: delStErr } = await supabase.storage
      .from("startup-docs")
      .remove([filePath]);
    if (delStErr) throw delStErr;
  }
}
