import { createClient } from "@/lib/supabase/client";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_LICENCE = ["application/pdf", "image/jpeg", "image/png"];
const ALLOWED_BRANDING = ["image/jpeg", "image/png", "image/webp"];

export async function uploadLicenceDocument(
  file: File,
  licenceId: string
): Promise<{ path: string } | { error: string }> {
  if (file.size > MAX_SIZE) return { error: "file_too_large" };
  if (!ALLOWED_LICENCE.includes(file.type)) return { error: "invalid_type" };

  const supabase = createClient();
  const ext = file.name.split(".").pop() ?? "pdf";
  const path = `${licenceId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("licence-documents")
    .upload(path, file, { upsert: true });

  if (error) return { error: error.message };
  return { path };
}

export async function uploadBrandingAsset(
  file: File,
  prefix: string
): Promise<{ path: string; publicUrl: string } | { error: string }> {
  if (file.size > MAX_SIZE) return { error: "file_too_large" };
  if (!ALLOWED_BRANDING.includes(file.type)) return { error: "invalid_type" };

  const supabase = createClient();
  const ext = file.name.split(".").pop() ?? "png";
  const path = `${prefix}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("branding")
    .upload(path, file, { upsert: true });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from("branding").getPublicUrl(path);
  return { path, publicUrl: data.publicUrl };
}

export async function getLicenceSignedUrl(path: string): Promise<string | null> {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from("licence-documents")
    .createSignedUrl(path, 60 * 10); // 10 min
  if (error || !data) return null;
  return data.signedUrl;
}