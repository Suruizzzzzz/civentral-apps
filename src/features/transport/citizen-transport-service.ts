import {
  approvalSummaryPdfUrl,
  normalizeCitizenVerificationInput,
  requestTmmPublic,
  transportPublicApi,
  type CitizenVerificationInput,
  type CitizenVerificationKind,
  type FranchiseVerification,
  type ParkingVehicleType,
  type PublicDrivingRoute,
  type PublicLocation,
  type PublicParkingAvailability,
  type PublicParkingLocation,
  type PublicRoute,
  type PublicTerminalAlert,
  type PublicTerminalAlertType,
  type PublicTerminalBay,
  type PublicTerminalDispatchStatus,
  type PublicTerminalOperations,
  type PublicTerminalPassengerStatus,
  type PublicTerminalServiceMode,
  type PuvVerification,
  PARKING_VEHICLE_TYPES,
  PARKING_VEHICLE_TYPE_LABELS,
} from '@/src/services/tmm-public-api';
import {
  appendTmmMobileFile,
  requestTmmMobile,
  TmmMobileTimeoutError,
} from '@/src/services/tmm-mobile-api';

export {
  approvalSummaryPdfUrl,
  normalizeCitizenVerificationInput,
  requestTmmPublic,
  PARKING_VEHICLE_TYPES,
  PARKING_VEHICLE_TYPE_LABELS,
};

export type {
  CitizenVerificationInput,
  CitizenVerificationKind,
  FranchiseVerification,
  ParkingVehicleType,
  PublicDrivingRoute,
  PublicLocation,
  PublicParkingAvailability,
  PublicParkingLocation,
  PublicRoute,
  PublicTerminalAlert,
  PublicTerminalAlertType,
  PublicTerminalBay,
  PublicTerminalDispatchStatus,
  PublicTerminalOperations,
  PublicTerminalPassengerStatus,
  PublicTerminalServiceMode,
  PuvVerification,
};

export type CitizenComplaintCategory =
  | 'puv'
  | 'franchise'
  | 'route'
  | 'terminal'
  | 'parking'
  | 'violation'
  | 'other';

export interface CitizenComplaintUpdate {
  status: string;
  message: string;
  createdAt: string | null;
}

export interface CitizenComplaint {
  id: string;
  referenceNumber: string;
  category: CitizenComplaintCategory;
  subject: string;
  details?: string;
  reportedReference: string | null;
  locationName: string | null;
  status: string;
  submittedAt: string | null;
  updatedAt: string | null;
  latestUpdate?: CitizenComplaintUpdate | null;
  updates?: CitizenComplaintUpdate[];
}

export interface CitizenComplaintEvidence {
  uri: string;
  name: string;
  mimeType: string;
}

export interface CitizenComplaintSubmission {
  category: CitizenComplaintCategory;
  subject: string;
  details: string;
  reportedReference?: string;
  locationName?: string;
  evidence?: CitizenComplaintEvidence;
}

export interface CitizenComplaintSubmissionResult {
  id: string;
  referenceNumber: string;
  status: string;
}

interface Pagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
}

interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}

export const citizenTransportService = {
  ...transportPublicApi,

  getComplaints(page = 1): Promise<Paginated<CitizenComplaint>> {
    return requestTmmMobile<Paginated<CitizenComplaint>>(
      `/mobile/citizen/complaints.php?page=${page}&per_page=50`,
    );
  },

  getComplaint(id: string): Promise<CitizenComplaint> {
    return requestTmmMobile<CitizenComplaint>(
      `/mobile/citizen/complaints.php?id=${encodeURIComponent(id)}`,
    );
  },

  async submitComplaint(
    input: CitizenComplaintSubmission,
  ): Promise<CitizenComplaintSubmissionResult> {
    const body = new FormData();
    body.append('category', input.category);
    body.append('subject', input.subject.trim());
    body.append('details', input.details.trim());
    if (input.reportedReference?.trim()) {
      body.append('reported_reference', input.reportedReference.trim());
    }
    if (input.locationName?.trim()) {
      body.append('location_name', input.locationName.trim());
    }
    if (input.evidence) {
      await appendTmmMobileFile(body, 'evidence', {
        uri: input.evidence.uri,
        name: input.evidence.name,
        type: input.evidence.mimeType,
      });
    }

    try {
      return await requestTmmMobile<CitizenComplaintSubmissionResult>(
        '/mobile/citizen/complaints.php',
        { method: 'POST', body },
        true,
        60_000,
      );
    } catch (error) {
      if (error instanceof TmmMobileTimeoutError) {
        throw new TmmMobileTimeoutError(
          'The upload took too long to confirm. Check My Complaints before trying again; your report may have been received.',
        );
      }
      throw error;
    }
  },
};
