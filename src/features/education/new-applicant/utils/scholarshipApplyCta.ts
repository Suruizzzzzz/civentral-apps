import { isApprovedVerificationStatus } from "@/src/features/identity/verification/VerificationStatusGuards";
import { CitizenVerificationStatusType } from "@/src/services/citizenVerificationService";
import { formatDate } from "@/utils/dateUtils";
import { CitizenDashboardData } from "../../dashboard/api/scholarshipDashboardApi";
import { ScholarshipProgram } from "../api/ScholarshipProgramApi";

export interface ApplyCTAState {
  canApply: boolean;
  requiresVerification?: boolean;
  buttonText: string;
  noticeText: string | null;
  isLoadingState?: boolean;
}

function getVerificationBlockedNotice(
  status: CitizenVerificationStatusType | null
): string {
  switch (status) {
    case "Pending":
    case "Under_Review":
      return "Your citizen verification is currently under review. Verified resident status is required before applying for a scholarship.";
    case "Returned_For_Correction":
      return "Your citizen verification requires corrections. Complete verification before applying for a scholarship.";
    case "Rejected":
      return "Your citizen verification was rejected. Please submit a valid verification request before applying for a scholarship.";
    default:
      return "Verified resident status is required before applying for a scholarship. Verify your account to continue.";
  }
}

/**
 * Computes Apply Now eligibility, period window, and verification gating state
 * shared across ScholarshipDetailsScreen and ScholarshipDetailsSheet.
 */
export function computeApplyCTAState(
  program: ScholarshipProgram | null,
  dashboardData: CitizenDashboardData | null,
  isLoading: boolean,
  isLoadingDashboard: boolean,
  dashboardError: boolean = false,
  verificationStatus: CitizenVerificationStatusType | null = null,
  isLoadingVerification: boolean = false
): ApplyCTAState {
  if (isLoading || isLoadingDashboard || isLoadingVerification) {
    return {
      canApply: false,
      buttonText: "Checking Eligibility...",
      noticeText: null,
      isLoadingState: true,
    };
  }

  if (dashboardError) {
    return {
      canApply: false,
      buttonText: "Unable to Check Eligibility",
      noticeText:
        "Could not verify existing applications. Please check your connection and pull down to refresh.",
    };
  }

  if (!program) {
    return {
      canApply: false,
      buttonText: "Program Unavailable",
      noticeText: "This scholarship program cannot be loaded.",
    };
  }

  if (program.program_status !== "Active") {
    return {
      canApply: false,
      buttonText: "Program Inactive",
      noticeText: "This scholarship program is currently not active.",
    };
  }

  const isScholarActive =
    dashboardData?.state === "ACTIVE_SCHOLAR" ||
    dashboardData?.state === "ACTIVE_GRANT" ||
    dashboardData?.state === "SCHOLAR_WITHOUT_GRANT" ||
    (dashboardData?.scholar &&
      (dashboardData.scholar.scholar_status === "Active" ||
        dashboardData.scholar.scholar_status === "Enrolled"));

  if (isScholarActive) {
    return {
      canApply: false,
      buttonText: "Already an Active Scholar",
      noticeText:
        "Citizens with an active scholarship are not eligible for new applications.",
    };
  }

  const existingApp = dashboardData?.application;
  const isAppInProgressState =
    dashboardData?.state === "APPLICATION_IN_PROGRESS";

  if (existingApp || isAppInProgressState) {
    const appStatus = existingApp?.application_status || "In Progress";
    const isTerminalStatus = [
      "Rejected",
      "Disapproved",
      "Withdrawn",
      "Cancelled",
    ].includes(appStatus);

    if (!isTerminalStatus) {
      const appliedProgramName = dashboardData?.scholarship?.program_name;
      const isOtherProgram =
        dashboardData?.scholarship?.program_id !== program.program_id;
      return {
        canApply: false,
        buttonText: `Already Applied (${appStatus})`,
        noticeText: isOtherProgram
          ? `You have an active application (${dashboardData?.application?.application_code}) under "${appliedProgramName}". Citizens may only have one active application.`
          : `You already have an active application with status "${appStatus}".`,
      };
    }
  }

  const period =
    program.application_period ||
    (program.application_periods && program.application_periods[0]);

  if (!period) {
    return {
      canApply: false,
      buttonText: "No Active Application Period",
      noticeText:
        "There is currently no application period scheduled for this program.",
    };
  }

  const periodStatus = (period.status || "").toLowerCase();

  if (periodStatus === "closed") {
    return {
      canApply: false,
      buttonText: "Application Period Closed",
      noticeText: "The application period for this scholarship has closed.",
    };
  }

  if (periodStatus === "scheduled" || periodStatus === "upcoming") {
    return {
      canApply: false,
      buttonText: "Application Opening Soon",
      noticeText: `Opening Date: ${formatDate(period.opening_date, "TBA")}`,
    };
  }

  if (period.opening_date && period.closing_date) {
    const now = new Date();
    const openDate = new Date(`${period.opening_date}T00:00:00`);
    const closeDate = new Date(`${period.closing_date}T23:59:59`);

    if (now < openDate) {
      return {
        canApply: false,
        buttonText: "Application Opening Soon",
        noticeText: `Opening Date: ${formatDate(period.opening_date, "—")}`,
      };
    }

    if (now > closeDate) {
      return {
        canApply: false,
        buttonText: "Application Period Closed",
        noticeText: `The application period ended on ${formatDate(period.closing_date, "—")}.`,
      };
    }
  }

  if (!isApprovedVerificationStatus(verificationStatus)) {
    return {
      canApply: false,
      requiresVerification: true,
      buttonText: "Verify Account to Apply",
      noticeText: getVerificationBlockedNotice(verificationStatus),
    };
  }

  return {
    canApply: true,
    buttonText: "Apply Now",
    noticeText: "Application period is currently open.",
  };
}
