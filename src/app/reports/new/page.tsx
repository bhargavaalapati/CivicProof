"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import { WorkspaceNav } from "@/components/ui/WorkspaceNav";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EvidencePhotoDropzone } from "@/components/evidence/EvidencePhotoDropzone";
import { UniversalLocationPicker } from "@/components/reports/UniversalLocationPicker";
import { useToast } from "@/components/ui/ToastProvider";

const DRAFT_STORAGE_KEY = "civicproof_new_report_draft_v1";

interface DraftState {
  category: "pothole" | "garbage";
  title: string;
  description: string;
  lat: number;
  lng: number;
  city: string;
  area_or_ward: string;
  street_address: string;
  landmark: string;
  external_ref_id: string;
  external_status: "unknown" | "submitted_by_user" | "acknowledged" | "marked_resolved";
}

const DEFAULT_DRAFT: DraftState = {
  category: "pothole",
  title: "",
  description: "",
  lat: 17.742,
  lng: 83.3365,
  city: "Visakhapatnam",
  area_or_ward: "MVP Colony",
  street_address: "",
  landmark: "",
  external_ref_id: "",
  external_status: "submitted_by_user",
};

export default function NewReportPage() {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<DraftState>(DEFAULT_DRAFT);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [aiConsent, setAiConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<DraftState>;
          if (parsed.title || parsed.description || parsed.landmark || parsed.street_address) {
            setDraft({ ...DEFAULT_DRAFT, ...parsed });
            setRestoredNotice(true);
          }
        }
      } catch {
        // Ignore corrupted localStorage
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!beforeFile) {
      setError("Please attach or capture an initial Before photo (JPEG, PNG, or WebP, max 5 MB).");
      return;
    }
    if (!aiConsent) {
      setError("Please confirm the AI image processing notice before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("category", draft.category);
      fd.append("title", draft.title);
      fd.append("description", draft.description);
      fd.append("lat", String(draft.lat));
      fd.append("lng", String(draft.lng));
      fd.append("city", draft.city);
      fd.append("area_or_ward", draft.area_or_ward);
      fd.append("street_address", draft.street_address);
      fd.append("landmark", draft.landmark);
      fd.append("external_ref_id", draft.external_ref_id);
      fd.append("external_status", draft.external_status);
      fd.append("ai_consent_acknowledged", String(aiConsent));
      fd.append("before_photo", beforeFile);

      const res = await fetch("/api/reports", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create report.");
      }

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      if (Array.isArray(data.intakeWarnings) && data.intakeWarnings.length > 0) {
        toast.warning("Report saved with note", data.intakeWarnings[0]);
      } else {
        toast.success("Report created", "Before photo verified, EXIF stripped, and saved privately.");
      }
      router.push(`/reports/${data.report.id}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Network error — your draft text and location remain saved locally.";
      setError(`${msg} (Your draft text and location remain saved locally.)`);
      toast.error("Upload rejected", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 flex flex-col">
      <WorkspaceNav />
      <main id="main-content" className="flex-1 py-6 px-4">
        <div className="max-w-2xl mx-auto">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "My Reports", href: "/reports" },
              { label: "New Report" },
            ]}
            backHref="/reports"
          />

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h1 className="text-2xl font-bold mb-1">Start a Civic Evidence Record</h1>
            <p className="text-sm text-slate-600 mb-5">
              Drop a pin on any street or search your locality. Categories: pothole or garbage.
            </p>

            {restoredNotice && (
              <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-center gap-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Restored your unsent draft text and map pin from offline local storage.</span>
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <fieldset>
                <legend className="text-sm font-medium text-slate-800 mb-2">Issue Category</legend>
                <div className="grid grid-cols-2 gap-3">
                  {(["pothole", "garbage"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, category: cat }))}
                      className={`min-h-[44px] rounded-lg border text-sm font-semibold capitalize ${
                        draft.category === cat
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="title" className="block text-sm font-medium text-slate-800 mb-1">
                  Short Issue Title
                </label>
                <input
                  id="title"
                  required
                  minLength={5}
                  maxLength={140}
                  value={draft.title}
                  onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Deep pothole beside Sector 4 transformer pole"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-800 mb-1">
                  Factual Description (visible landmarks help later comparison)
                </label>
                <textarea
                  id="description"
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe visible damage and nearby fixed landmarks (poles, wall color, drainage grate)..."
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Universal OpenStreetMap + Search + Authority Picker */}
              <UniversalLocationPicker
                value={{
                  lat: draft.lat,
                  lng: draft.lng,
                  city: draft.city,
                  area_or_ward: draft.area_or_ward,
                  street_address: draft.street_address,
                }}
                onChange={(loc) => setDraft((prev) => ({ ...prev, ...loc }))}
              />

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="landmark" className="block text-sm font-medium text-slate-800 mb-1">
                    Nearby Landmark (optional)
                  </label>
                  <input
                    id="landmark"
                    value={draft.landmark}
                    onChange={(e) => setDraft((p) => ({ ...p, landmark: e.target.value }))}
                    placeholder="e.g., Beside Metro Pillar 42 / Rythu Bazaar corner"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="external_ref_id" className="block text-sm font-medium text-slate-800 mb-1">
                    External Complaint ID (optional)
                  </label>
                  <input
                    id="external_ref_id"
                    value={draft.external_ref_id}
                    onChange={(e) => setDraft((p) => ({ ...p, external_ref_id: e.target.value }))}
                    placeholder="e.g., GVMC-2026-4412 / GHMC-8821"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <EvidencePhotoDropzone
                id="before_photo"
                label='Initial "Before" Photo (Outdoor Street Scene)'
                file={beforeFile}
                onFileChange={setBeforeFile}
                disabled={submitting}
              />

              <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs text-blue-950">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiConsent}
                    onChange={(e) => setAiConsent(e.target.checked)}
                    className="mt-0.5 h-5 w-5 rounded border-blue-400"
                  />
                  <span>
                    <strong>AI Provider &amp; Privacy Notice:</strong> Your EXIF-stripped photo is screened at upload
                    time by Google Gemini to verify it shows an outdoor civic scene, and later used for provisional
                    before/after comparison. Avoid capturing faces or vehicle plates. Do not enter government ID or
                    phone numbers.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {submitting ? "Screening & Sanitizing Photo..." : "Save Report & Before Evidence"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}