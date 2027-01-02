import { ApiClient } from "@/src/services/api-client";

export type GrantComponentType = "Stipend" | "Tuition Grant";
export type GrantReleaseMethod = "Face-to-Face" | "Institutional Payment";
export type GrantComponentStatus = "For Release" | "Scheduled" | "Processing" | "Released" | "Failed" | "Cancelled";
export type F2FClaimStatus = "Scheduled" | "Ready for Claim" | "Released";

export interface CitizenF2FScheduleInfo {
  schedule_code?: string | null;
  release_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  venue_name?: string | null;
  complete_address?: string | null;
  claim_status: F2FClaimStatus;
  claim_reference?: string | null;
  qr_claim_payload?: string | null;
  claimed_at?: string | null;
  f2f_email_sent?: boolean;
  f2f_email_sent_at?: string | null;
}

export interface CitizenInstitutionalPaymentInfo {
  partner_school_name: string;
  institutional_status: string;
  has_notified_school: boolean;
}

export interface CitizenGrantReleaseComponent {
  component_id: number;
  component_type: GrantComponentType;
  release_method: GrantReleaseMethod;
  amount: number;
  component_status: GrantComponentStatus | string;
  released_at?: string | null;
  f2f_schedule?: CitizenF2FScheduleInfo | null;
  institutional_payment?: CitizenInstitutionalPaymentInfo | null;
  status_explanation?: string | null;
}

export interface CitizenGrantReleaseItem {
  grant_release_id?: number;
  release_code: string;
  academic_period_id?: number | null;
  is_current_period?: boolean;
  program_name: string;
  academic_year: string;
  academic_term: string;
  release_status: string;
  authorized_amount: number;
  total_released_amount: number;
  remaining_amount: number;
  components: CitizenGrantReleaseComponent[];
}

export interface CitizenGrantReleaseResponse {
  status: "success" | "error";
  message: string;
  data: CitizenGrantReleaseItem[] | null;
}

// GET /grants/citizen/releases - FETCH CITIZEN GRANT RELEASES
export async function fetchCitizenGrantReleases(): Promise<CitizenGrantReleaseItem[]> {
  const data = await ApiClient.get<CitizenGrantReleaseItem[]>("/grants/citizen/releases", {
    subsystem: "education",
    timeoutMs: 12000,
  });

  return (data || []).map((item: any) => ({
    ...item,
    grant_release_id:
      item.grant_release_id ?? item.release_id ?? (typeof item.id === "number" ? item.id : undefined),
    release_code:
      item.release_code ||
      (item.grant_release_id
        ? `REL-${item.grant_release_id}`
        : typeof item.id === "number"
        ? `REL-${item.id}`
        : ""),
  }));
}
