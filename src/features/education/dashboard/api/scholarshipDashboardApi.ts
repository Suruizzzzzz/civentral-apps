import { ApiClient, CivicApiService, TrackedItem } from '@/src/services/api-client';

export { TrackedItem };

export interface DashboardScholar {
  scholar_id: number;
  scholar_code: string;
  scholar_status: string;
  admitted_at: string;
  status_reason?: string | null;
}

export interface DashboardScholarship {
  program_id: number;
  program_code: string;
  program_name: string;
  category_name?: string | null;
  description?: string | null;
}

export interface DashboardAcademicPeriod {
  application_period_id: number;
  period_code: string;
  academic_year: string;
  term: string;
}

export interface DashboardInterview {
  status: string;
  method: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  venue_or_link: string | null;
}

export interface DashboardActor {
  user_id: number;
  employee_id?: string | null;
  full_name: string;
  role_name?: string | null;
}

export interface DashboardApplication {
  application_id: number;
  application_code: string;
  application_status: string;
  submitted_at: string;
  withdrawn_at?: string | null;
  withdrawal_reason?: string | null;
  requires_interview?: number;
  interview?: DashboardInterview | null;
  disapproval_category?: string | null;
  decision_remarks?: string | null;
  decided_at?: string | null;
  decided_by_user_id?: number | null;
  decided_by?: DashboardActor | null;
}

export interface TimelineItem {
  key: string;
  title: string;
  date: string | null;
  is_completed: boolean;
  is_current: boolean;
  is_terminal?: boolean;
  status_label?: string;
  subtitle?: string;
}

export interface DashboardGrant {
  grant_application_id?: number | null;
  grant_application_code?: string | null;
  grant_status?: string | null;
  status?: string | null;
  submitted_at?: string | null;
  academic_year?: string | null;
  term?: string | null;
  amount?: number | null;
  amount_formatted?: string | null;
  expected_release_date?: string | null;
}

export interface DashboardRenewal {
  renewal_id: number;
  renewal_code: string;
  renewal_status: string;
  submitted_at: string;
  academic_year?: string;
  term?: string;
  academic_period?: string;
  evaluator_name?: string | null;
  coordinator_name?: string | null;
}

export interface DashboardLatestUpdate {
  title: string;
  timestamp: string | null;
}

export interface CitizenDashboardData {
  state:
    | 'NO_SCHOLARSHIP'
    | 'APPLICATION_IN_PROGRESS'
    | 'APPLICATION_DISAPPROVED'
    | 'SCHOLAR_WITHOUT_GRANT'
    | 'ACTIVE_SCHOLAR'
    | 'ACTIVE_GRANT'
    | 'RENEWAL_IN_PROGRESS';
  scholar: DashboardScholar | null;
  scholarship: DashboardScholarship | null;
  academic_period: DashboardAcademicPeriod | null;
  application: DashboardApplication | null;
  renewal?: DashboardRenewal | null;
  process_timeline: TimelineItem[];
  grant: DashboardGrant | null;
  latest_update: DashboardLatestUpdate;
}

export interface CitizenDashboardResponse {
  status: 'success' | 'error';
  message: string;
  data: CitizenDashboardData | null;
}

// GET /education/citizen/scholarship-dashboard - FETCH CITIZEN DASHBOARD
export async function fetchCitizenDashboard(): Promise<CitizenDashboardData> {
  const data = await ApiClient.get<CitizenDashboardData>('/education/citizen/scholarship-dashboard', {
    subsystem: 'education',
    timeoutMs: 20000,
  });
  if (!data) {
    throw new Error('Unable to retrieve dashboard information.');
  }
  return data;
}

// GET /education/citizen/tracked-items - FETCH CITIZEN TRACKED ITEMS
export async function fetchCitizenTrackedItems(): Promise<TrackedItem[]> {
  const items = await CivicApiService.getTrackedItems();
  return items || [];
}

// POST /scholarship-applications/citizen/{id}/withdraw - WITHDRAW APPLICATION
export async function withdrawCitizenApplication(
  applicationId: number,
  reason: string
): Promise<any> {
  return await ApiClient.post(
    `/scholarship-applications/citizen/${applicationId}/withdraw`,
    { reason },
    {
      subsystem: 'education',
      timeoutMs: 20000,
    }
  );
}
