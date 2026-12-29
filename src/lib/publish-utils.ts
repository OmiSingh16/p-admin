import { createClient } from "@/lib/supabase/client";

export type PublishStatus = {
  hasChanges: boolean;
  changeCount: number;
  lastPublishedAt: string | null;
  sections: {
    profile: boolean;
    licences: boolean;
    pharmacists: boolean;
    medicines: boolean;
  };
};

export async function getPublishStatus(): Promise<PublishStatus> {
  const supabase = createClient();

  const [
    profileRes,
    licencesRes,
    pharmacistsRes,
    medicinesRes,
    pubProfileRes,
    pubLicencesRes,
    pubPharmacistsRes,
    pubMedicinesRes,
    pubRecordRes,
  ] = await Promise.all([
    supabase.from("pharmacy_profile").select("name_en, phone, address_en, updated_at").single(),
    supabase.from("licences").select("id, licence_number, show_on_website, updated_at"),
    supabase.from("pharmacists").select("id, registration_number, show_on_website, is_active, updated_at"),
    supabase.from("medicines").select("id, brand_name, show_on_website, updated_at"),
    supabase.from("published_pharmacy").select("name_en, phone, address_en, published_at").maybeSingle(),
    supabase.from("published_licences").select("id"),
    supabase.from("published_pharmacists").select("id"),
    supabase.from("published_medicines").select("id"),
    supabase.from("publish_records").select("published_at").eq("result", "success").order("published_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const workingLicences = (licencesRes.data ?? []).filter((l: any) => l.show_on_website);
  const workingPharmacists = (pharmacistsRes.data ?? []).filter((p: any) => p.show_on_website && p.is_active);
  const workingMedicines = (medicinesRes.data ?? []).filter((m: any) => m.show_on_website);

  const pubIds = {
    licences: new Set((pubLicencesRes.data ?? []).map((r: any) => r.id)),
    pharmacists: new Set((pubPharmacistsRes.data ?? []).map((r: any) => r.id)),
    medicines: new Set((pubMedicinesRes.data ?? []).map((r: any) => r.id)),
  };

  const lastPublished = pubRecordRes.data?.published_at;
  const lastPublishedTime = lastPublished ? new Date(lastPublished).getTime() : 0;

  // Helper: any working item updated after last publish?
  const hasRecentUpdate = (items: any[]) =>
    items.some((item) => {
      if (!item.updated_at) return false;
      return new Date(item.updated_at).getTime() > lastPublishedTime;
    });

  const profileChanged =
    !pubProfileRes.data ||
    profileRes.data?.name_en !== pubProfileRes.data?.name_en ||
    profileRes.data?.phone !== pubProfileRes.data?.phone ||
    profileRes.data?.address_en !== pubProfileRes.data?.address_en ||
    (profileRes.data?.updated_at && new Date(profileRes.data.updated_at).getTime() > lastPublishedTime);

  const licencesChanged =
    workingLicences.length !== pubIds.licences.size ||
    workingLicences.some((l: any) => !pubIds.licences.has(l.id)) ||
    hasRecentUpdate(workingLicences);

  const pharmacistsChanged =
    workingPharmacists.length !== pubIds.pharmacists.size ||
    workingPharmacists.some((p: any) => !pubIds.pharmacists.has(p.id)) ||
    hasRecentUpdate(workingPharmacists);

  const medicinesChanged =
    workingMedicines.length !== pubIds.medicines.size ||
    workingMedicines.some((m: any) => !pubIds.medicines.has(m.id)) ||
    hasRecentUpdate(workingMedicines);

  const sections = {
    profile: !!profileChanged,
    licences: licencesChanged,
    pharmacists: pharmacistsChanged,
    medicines: medicinesChanged,
  };
  const changeCount = Object.values(sections).filter(Boolean).length;

  return {
    hasChanges: changeCount > 0,
    changeCount,
    lastPublishedAt: lastPublished ?? null,
    sections,
  };
}