import { useMemo } from 'react';
import { formatCurrency, formatDateNullable as formatDate } from '@/src/utils';
import { CitizenDashboardData, TrackedItem } from './api/scholarshipDashboardApi';
import { CitizenGrantOverviewData } from '../grant/api/grantApi';
import { CitizenGrantReleaseItem } from '../grant/api/grantReleaseApi';
import { CitizenRenewalOverviewData } from '../renewal/api/renewalApi';
import { CitizenOfficialDocumentsData } from './api/citizenDocumentApi';
import { computeScholarshipStages, ProgressStage } from './details/detailHelpers';
import { ModalDocItem } from './modals';
import type { DashboardCertificateItem, HistoryItem } from './useScholarshipDashboardData';

export interface DashboardSelectorsInput {
  isDarkMode: boolean;
  dashboardData: CitizenDashboardData | null;
  grantOverview: CitizenGrantOverviewData | null;
  grantReleases: CitizenGrantReleaseItem[];
  trackedItems: TrackedItem[];
  officialDocsData: CitizenOfficialDocumentsData | null;
  cachedCertificates: DashboardCertificateItem[];
  renewalOverview: CitizenRenewalOverviewData | null;
  selectedRecordForDocs: HistoryItem | null;
  mapOfficialDocsToCertificates: (
    docsData: CitizenOfficialDocumentsData,
    dashData: CitizenDashboardData | null
  ) => DashboardCertificateItem[];
}

export function useScholarshipDashboardSelectors({
  isDarkMode,
  dashboardData,
  grantOverview,
  grantReleases,
  trackedItems,
  officialDocsData,
  cachedCertificates,
  renewalOverview,
  selectedRecordForDocs,
  mapOfficialDocsToCertificates,
}: DashboardSelectorsInput) {
  const scholar = dashboardData?.scholar;
  const scholarship = dashboardData?.scholarship;
  const currentAcademicPeriod = dashboardData?.academic_period;
  const application = dashboardData?.application;

  // Active renewal resolution (from dashboard API or renewal overview)
  const activeRenewal = useMemo(() => {
    if (dashboardData?.renewal) {
      return dashboardData.renewal;
    }
    if (renewalOverview?.renewal && renewalOverview.state === 'RENEWAL_EXISTS') {
      const r = renewalOverview.renewal;
      const p = renewalOverview.renewal_period;
      return {
        renewal_id: r.renewal_id,
        renewal_code: r.renewal_code,
        renewal_status: r.renewal_status,
        submitted_at: r.submitted_at,
        academic_year: p?.academic_year || '',
        term: p?.term || '',
        academic_period: p ? `AY ${p.academic_year} • ${p.term}` : '',
      };
    }
    return null;
  }, [dashboardData?.renewal, renewalOverview]);

  const isRenewalActive = useMemo(() => {
    if (!activeRenewal) return false;
    const s = (activeRenewal.renewal_status || '').trim();
    return [
      'For Review',
      'Under Review',
      'For Compliance',
      'For Evaluation',
      'Returned',
      'Recommended for Continuation',
      'Recommended for Non-Continuation',
      'For Certificate',
      'Submitted',
      'Pending',
    ].includes(s);
  }, [activeRenewal]);

  const processTimeline = useMemo(
    () => dashboardData?.process_timeline || [],
    [dashboardData?.process_timeline]
  );

  const formatCompactTerm = (rawTerm: string | undefined | null): string => {
    if (!rawTerm) return '';
    const t = rawTerm.trim();
    if (t.toLowerCase().includes('whole academic year') || t.toLowerCase().includes('full academic year')) {
      return 'Full Year';
    }
    if (t.toLowerCase() === 'first semester' || t.toLowerCase() === '1st semester') {
      return '1st Sem';
    }
    if (t.toLowerCase() === 'second semester' || t.toLowerCase() === '2nd semester') {
      return '2nd Sem';
    }
    return t;
  };

  const currentPeriodString = useMemo(() => {
    if (isRenewalActive && activeRenewal?.academic_period) {
      return activeRenewal.academic_period.replace(/Whole Academic Year/gi, 'Full Year');
    }
    const grantPeriod = grantOverview?.current_academic_period;
    if (grantPeriod?.academic_year) {
      const ay = grantPeriod.academic_year.trim();
      const term = formatCompactTerm(grantPeriod.term);
      return term ? `AY ${ay} • ${term}` : `AY ${ay}`;
    }
    if (activeRenewal?.academic_period) {
      return activeRenewal.academic_period.replace(/Whole Academic Year/gi, 'Full Year');
    }
    if (!currentAcademicPeriod) return '';
    const ay = currentAcademicPeriod.academic_year?.trim();
    const term = formatCompactTerm(currentAcademicPeriod.term);
    if (ay && term) {
      return `AY ${ay} • ${term}`;
    }
    if (ay) {
      return `AY ${ay}`;
    }
    return '';
  }, [isRenewalActive, activeRenewal, grantOverview?.current_academic_period, currentAcademicPeriod]);

  const activeCycleYear = useMemo(() => {
    if (isRenewalActive && activeRenewal?.academic_year) {
      return activeRenewal.academic_year.trim();
    }
    if (grantOverview?.current_academic_period?.academic_year) {
      return grantOverview.current_academic_period.academic_year.trim();
    }
    if (activeRenewal?.academic_year) {
      return activeRenewal.academic_year.trim();
    }
    return currentAcademicPeriod?.academic_year?.trim() || null;
  }, [isRenewalActive, activeRenewal?.academic_year, grantOverview?.current_academic_period?.academic_year, currentAcademicPeriod?.academic_year]);

  const activeCycleTerm = useMemo(() => {
    if (isRenewalActive && activeRenewal?.term) {
      return activeRenewal.term.trim();
    }
    if (grantOverview?.current_academic_period?.term) {
      return grantOverview.current_academic_period.term.trim();
    }
    if (activeRenewal?.term) {
      return activeRenewal.term.trim();
    }
    return currentAcademicPeriod?.term?.trim() || null;
  }, [isRenewalActive, activeRenewal?.term, grantOverview?.current_academic_period?.term, currentAcademicPeriod?.term]);

  const isSameActiveCycle = useMemo(() => {
    const normalizeCycleTerm = (rawTerm: string | undefined | null): string => {
      const t = (rawTerm || '').trim().toLowerCase();
      if (!t) return '';
      if (t.includes('whole academic year') || t.includes('full academic year') || t === 'full year') {
        return 'full_year';
      }
      if (t === 'first semester' || t === '1st semester' || t === '1st sem') {
        return '1st_sem';
      }
      if (t === 'second semester' || t === '2nd semester' || t === '2nd sem') {
        return '2nd_sem';
      }
      return t;
    };

    return (year?: string | null, term?: string | null, isCurrentFlag?: boolean): boolean => {
      if (isCurrentFlag === false) return false;
      if (activeCycleYear) {
        if (!year || year.trim() !== activeCycleYear) {
          return false;
        }
        const normTargetTerm = normalizeCycleTerm(activeCycleTerm);
        const normItemTerm = normalizeCycleTerm(term);
        if (normTargetTerm && normItemTerm && normItemTerm !== normTargetTerm) {
          return false;
        }
        return true;
      }
      return Boolean(isCurrentFlag);
    };
  }, [activeCycleYear, activeCycleTerm]);

  const isRenewalCycleActive = useMemo(() => {
    if (isRenewalActive) return true;
    if (!activeRenewal) return false;
    if (!activeCycleYear || !activeRenewal.academic_year) {
      return activeRenewal.renewal_status === 'Completed';
    }
    return activeRenewal.academic_year.trim() === activeCycleYear;
  }, [isRenewalActive, activeRenewal, activeCycleYear]);

  // -------------------------------------------------------------
  // RENEWAL & GRANT LIFECYCLE STAGES (NO LEGACY SSC EVAL ON RENEWAL)
  // -------------------------------------------------------------
  const stages: ProgressStage[] = useMemo(() => {
    // Use streamlined Review -> Certificate -> Grant lifecycle for active or current-cycle renewals
    if (isRenewalCycleActive && activeRenewal) {
      const renStatus = activeRenewal.renewal_status;
      const isReviewDone = [
        'For Evaluation',
        'Recommended for Continuation',
        'Recommended for Non-Continuation',
        'For Certificate',
        'Completed',
      ].includes(renStatus);
      const isReviewCurrent = [
        'For Review',
        'Under Review',
        'For Compliance',
        'Returned',
        'Submitted',
        'Pending',
      ].includes(renStatus);

      const isCertDone = renStatus === 'Completed';
      const isCertCurrent = [
        'For Certificate',
        'For Evaluation',
        'Recommended for Continuation',
      ].includes(renStatus);

      // Evaluate Grant stage strictly within the active academic cycle
      const cycleReleases = grantReleases.filter((r) =>
        isSameActiveCycle(r.academic_year, r.academic_term, r.is_current_period)
      );
      const dashGrantForCycle =
        dashboardData?.grant &&
        isSameActiveCycle(dashboardData.grant.academic_year, dashboardData.grant.term)
          ? dashboardData.grant
          : null;
      const overviewApp =
        grantOverview?.has_existing_application &&
        grantOverview.application &&
        isSameActiveCycle(
          grantOverview.application.academic_year,
          grantOverview.application.academic_term
        )
          ? grantOverview.application
          : null;

      const effectiveGrantApp = overviewApp || (grantOverview?.has_existing_application === false ? null : dashGrantForCycle);
      const effectiveGrantStatus = (effectiveGrantApp?.grant_status || (effectiveGrantApp as any)?.status || '').trim();
      const hasCycleDisbursed =
        cycleReleases.some((r) => r.release_status === 'Completed' || r.release_status === 'Released') ||
        effectiveGrantStatus === 'Disbursed';
      const hasCycleProcessing = cycleReleases.some((r) =>
        ['Scheduled', 'Processing', 'Active', 'Pending'].includes(r.release_status)
      );

      let grantState: ProgressStage['state'] = 'upcoming';
      let grantSubLabel = 'Pending';
      let grantDesc = 'Grant processing unlocks once your renewal certificate is issued.';
      let grantDate: string | null = null;

      if (isCertDone) {
        if (hasCycleDisbursed) {
          grantState = 'completed';
          grantSubLabel = 'Disbursed';
          grantDesc = 'Scholarship grant successfully released for the current academic period.';
          const rel = cycleReleases.find(
            (r) => r.release_status === 'Completed' || r.release_status === 'Released'
          );
          grantDate = formatDate(rel?.components?.[0]?.released_at);
        } else if (hasCycleProcessing) {
          grantState = 'current';
          grantSubLabel = 'Grant Pending';
          grantDesc = 'Grant release is currently being scheduled and processed.';
        } else if (effectiveGrantApp) {
          grantState = 'current';
          grantDate = formatDate(effectiveGrantApp.submitted_at || (effectiveGrantApp as any).created_at);
          if (effectiveGrantStatus === 'Draft' || effectiveGrantStatus === 'For Compliance') {
            grantSubLabel = effectiveGrantStatus === 'For Compliance' ? 'For Compliance' : 'Requirements Needed';
            grantDesc = 'Upload required COR/SOA documents in Transactions to unlock your grant.';
          } else {
            grantSubLabel = effectiveGrantStatus || 'Under Review';
            grantDesc =
              effectiveGrantStatus === 'Approved for Payroll'
                ? 'Grant approved for payroll and awaiting release schedule.'
                : 'Grant verification in progress by scholarship administrator.';
          }
        } else {
          grantState = 'current';
          grantSubLabel = 'Requirements Needed';
          grantDesc = 'Upload required enrollment and billing documents (COR/SOA) in Transactions to start grant processing.';
        }
      }

      const submittedDate = formatDate(activeRenewal.submitted_at);

      return [
        {
          id: 1,
          label: 'Submitted',
          title: 'Renewal Submitted',
          description: 'Renewal application and academic records submitted.',
          date: submittedDate,
          state: 'completed',
        },
        {
          id: 2,
          label: 'Review',
          title: 'Document & Coordinator Review',
          description: 'Coordinator validation of submitted renewal credentials and academic standing.',
          date: isReviewDone || isReviewCurrent ? submittedDate : null,
          state: isReviewDone ? 'completed' : isReviewCurrent ? 'current' : 'upcoming',
          evaluatorName: activeRenewal.coordinator_name || null,
        },
        {
          id: 3,
          label: 'Certificate',
          title: 'Renewal Certificate',
          description: 'Official municipal scholarship renewal certificate sign-off and issuance.',
          date: null,
          state: isCertDone ? 'completed' : isCertCurrent ? 'current' : 'upcoming',
          evaluatorName: activeRenewal.evaluator_name || null,
        },
        {
          id: 4,
          label: 'Grant',
          title: 'Scholarship Grant',
          description: grantDesc,
          date: grantDate,
          state: grantState,
          subLabel: grantSubLabel,
          isActionable: isCertDone,
        },
      ];
    }

    return computeScholarshipStages(
      scholar,
      application,
      processTimeline,
      grantOverview,
      dashboardData?.latest_update?.timestamp,
      grantReleases,
      dashboardData
    );
  }, [
    isRenewalCycleActive,
    activeRenewal,
    isSameActiveCycle,
    scholar,
    application,
    processTimeline,
    grantReleases,
    grantOverview,
    dashboardData,
  ]);

  // Withdrawal detection
  const isWithdrawn = Boolean(application?.application_status === 'Withdrawn');
  const withdrawalDate = formatDate(application?.submitted_at) || 'Recorded';
  const withdrawalReason = 'Citizen voluntarily withdrew application before committee evaluation.';

  // Disapproval detection
  const isDisapproved = Boolean(application?.application_status === 'Disapproved');
  const disapprovalDate = formatDate(application?.decided_at || dashboardData?.latest_update?.timestamp || application?.submitted_at) || 'Recorded';
  const disapprovalCategory = application?.disapproval_category || 'Criteria Not Met';
  const disapprovalRemarks = application?.decision_remarks || 'This application is no longer under active review.';

  // Current active stage index for compact stepper
  const currentStageIndex = useMemo(() => {
    const idx = stages.findIndex((s) => s.state === 'current');
    if (idx !== -1) return idx;
    if (stages.every((s) => s.state === 'completed')) return stages.length - 1;
    const completedCount = stages.filter((s) => s.state === 'completed').length;
    return Math.max(0, completedCount - 1);
  }, [stages]);

  // Current status summary info for cards (monochrome pill + subtle status dot)
  const currentStatusInfo = useMemo(() => {
    const monoBadgeBg = isDarkMode ? '#27272A' : '#F1F5F9';
    const monoBadgeBorder = isDarkMode ? '#3F3F46' : '#E2E8F0';
    const monoTextColor = isDarkMode ? '#FAFAFA' : '#0F172A';
    const monoDotColor = isDarkMode ? '#FAFAFA' : '#0F172A';

    if (isWithdrawn) {
      return {
        label: 'Withdrawn',
        description: 'Application voluntarily withdrawn before committee evaluation.',
        dotColor: '#DC2626',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (isDisapproved) {
      return {
        label: 'Disapproved',
        description: 'Application disapproved. This application is no longer under active review.',
        dotColor: '#DC2626',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (scholar?.scholar_status === 'Active' || scholar?.scholar_status === 'For Renewal') {
      if (isRenewalActive && activeRenewal) {
        const renStatus = activeRenewal.renewal_status;
        if (renStatus === 'For Review' || renStatus === 'Under Review') {
          return {
            label: 'Under Review',
            description: 'Scholarship renewal application is currently under coordinator review.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Evaluation') {
          return {
            label: 'SSC Evaluation',
            description: 'Renewal scheduled for Scholarship Selection Committee continuation evaluation.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Compliance' || renStatus === 'Returned') {
          return {
            label: 'For Compliance',
            description: 'Action required: additional requirements or clarification needed for renewal.',
            dotColor: '#D97706',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'Recommended for Continuation') {
          return {
            label: 'Recommended',
            description: 'Scholarship renewal recommended for continuation by the SSC.',
            dotColor: '#16A34A',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'Recommended for Non-Continuation') {
          return {
            label: 'Non-Continuation',
            description: 'Scholarship renewal evaluated for non-continuation.',
            dotColor: '#DC2626',
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        if (renStatus === 'For Certificate') {
          return {
            label: 'For Certificate',
            description: 'Renewal Certificate of Scholarship is being processed.',
            dotColor: monoDotColor,
            textColor: monoTextColor,
            badgeBg: monoBadgeBg,
            badgeBorder: monoBadgeBorder,
          };
        }
        return {
          label: renStatus,
          description: 'Scholarship renewal application in progress.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }

      const grantStage = stages[stages.length - 1];
      if (
        grantStage &&
        grantStage.state === 'current' &&
        grantStage.subLabel &&
        grantStage.subLabel !== 'No Application' &&
        grantStage.subLabel !== 'Pending'
      ) {
        return {
          label: grantStage.subLabel,
          description: grantStage.description || 'Scholarship grant verification in progress.',
          dotColor:
            grantStage.subLabel === 'Approved for Payroll'
              ? '#16A34A'
              : grantStage.subLabel === 'Requirements Needed' || grantStage.subLabel === 'For Compliance'
              ? '#D97706'
              : monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }

      if (grantStage?.state === 'completed') {
        return {
          label: 'Grant Disbursed',
          description: 'Scholarship grant released for the current academic period.',
          dotColor: '#16A34A',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      return {
        label: 'Active Scholar',
        description: 'Scholar in good standing under Academic Scholarship Program.',
        dotColor: '#16A34A',
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    if (application) {
      const s = application.application_status;
      if (s === 'Approved' || s === 'Post-Approval' || s === 'Completed') {
        return {
          label: s === 'Completed' ? 'Completed' : 'Approved',
          description: 'Application approved for municipal scholarship admission.',
          dotColor: '#16A34A',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Ready for SSC' || s === 'For Evaluation') {
        return {
          label: 'For SSC Evaluation',
          description: 'Scheduled for Scholarship Selection Committee evaluation.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'For Compliance' || s === 'Returned') {
        return {
          label: s,
          description: 'Action required: document compliance or corrections needed.',
          dotColor: '#D97706',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Under Review') {
        return {
          label: 'Under Review',
          description: 'Secretariat verification of submitted documents in progress.',
          dotColor: monoDotColor,
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Disapproved') {
        return {
          label: 'Disapproved',
          description: 'Application disapproved. This application is no longer under active review.',
          dotColor: '#DC2626',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      if (s === 'Draft') {
        return {
          label: 'Draft',
          description: 'Application started and awaiting final submission.',
          dotColor: '#D97706',
          textColor: monoTextColor,
          badgeBg: monoBadgeBg,
          badgeBorder: monoBadgeBorder,
        };
      }
      return {
        label: s || 'Submitted',
        description: 'Application submitted and awaiting coordinator review.',
        dotColor: monoDotColor,
        textColor: monoTextColor,
        badgeBg: monoBadgeBg,
        badgeBorder: monoBadgeBorder,
      };
    }
    return {
      label: 'No Active Record',
      description: 'No active application or scholarship record found.',
      dotColor: '#64748B',
      textColor: isDarkMode ? '#A1A1AA' : '#475569',
      badgeBg: monoBadgeBg,
      badgeBorder: monoBadgeBorder,
    };
  }, [isWithdrawn, isDisapproved, isRenewalActive, activeRenewal, scholar, application, stages, isDarkMode]);


  // -------------------------------------------------------------
  // SCHOLARSHIP HISTORY / RECORDS
  // -------------------------------------------------------------
  const historyList: HistoryItem[] = useMemo(() => {
    const list: HistoryItem[] = [];
    const seenCodes = new Set<string>();
    const seenGrantPeriods = new Set<string>();

    const authoritativeFallback = currentPeriodString || 'Academic Period';

    // Resolves academic period cleanly and eliminates the "AY •" bug
    const cleanAcademicPeriod = (raw: string | undefined | null): string => {
      if (!raw) return authoritativeFallback;
      const trimmed = raw.trim();
      const hasYearDigits = /\d{4}/.test(trimmed);
      if (
        !hasYearDigits ||
        trimmed === 'AY •' ||
        trimmed === 'AY • ' ||
                        trimmed === 'AY' ||
        trimmed === '•' ||
                (trimmed.startsWith('AY •') && trimmed.length <= 5)
      ) {
        return authoritativeFallback;
      }
      return trimmed;
    };

    for (const item of trackedItems) {
      const code =
        item.code ||
        item.details?.application_code ||
        item.details?.renewal_code ||
        item.id;
      let recordType: 'Application' | 'Renewal' | 'Grant' = 'Application';
      if (item.type === 'Scholarship Renewal') recordType = 'Renewal';
      else if (item.type === 'Scholarship Grant') recordType = 'Grant';

      const itemPeriod = cleanAcademicPeriod(item.details?.academic_period);

      // Deduplicate grant records by academic period
      if (recordType === 'Grant') {
        if (seenGrantPeriods.has(itemPeriod)) continue;
        seenGrantPeriods.add(itemPeriod);
      }

      if (code && seenCodes.has(code)) continue;
      if (code) seenCodes.add(code);

      const isCurrent: boolean =
        Boolean(currentPeriodString) &&
        Boolean(
          (item.details as any)?.is_current ||
            (currentAcademicPeriod?.academic_year &&
              itemPeriod.includes(currentAcademicPeriod.academic_year)) ||
            (code && scholar?.scholar_code && code === scholar.scholar_code) ||
            (code && application?.application_code && code === application.application_code) ||
            (code && activeRenewal?.renewal_code && code === activeRenewal.renewal_code)
        );

      const rawTime = new Date(item.updatedAt || item.createdAt).getTime();

      let rawStatus = item.displayStatus || item.status || 'Completed';
      let recordStatus = rawStatus;
      if (rawStatus.trim().toLowerCase() === 'rejected' || rawStatus.trim().toLowerCase() === 'disapproved') {
        recordStatus = 'Disapproved';
      }
      if (
        recordType === 'Application' &&
        (isCurrent || (code && application?.application_code && code === application.application_code)) &&
        (application?.application_status === 'Disapproved' || application?.application_status?.toLowerCase() === 'rejected')
      ) {
        recordStatus = 'Disapproved';
      }
      // Never default unsubmitted drafts to 'Under Review'
      if (
        item.status?.trim().toLowerCase() === 'draft' ||
        rawStatus.trim().toLowerCase() === 'draft' ||
        (recordType === 'Grant' &&
          grantOverview?.application &&
          (code === grantOverview.application.grant_application_code || item.id === `GRA-${grantOverview.application.grant_application_id}`) &&
          grantOverview.application.grant_status?.toLowerCase() === 'draft')
      ) {
        recordStatus = 'Draft';
      }

      list.push({
        id: `tracked-${item.id}`,
        rawId: item.raw_id,
        academicPeriod: itemPeriod,
        isCurrent,
        recordType,
        status: recordStatus,
        date: formatDate(item.updatedAt || item.createdAt),
        referenceCode: code || null,
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    for (const rel of grantReleases) {
      const relIdentifier = rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : null);
      if (rel.release_code && seenCodes.has(rel.release_code)) continue;
      if (relIdentifier && seenCodes.has(relIdentifier)) continue;

      const rawRelPeriod = rel.academic_term
        ? `AY ${rel.academic_year} • ${rel.academic_term}`
        : `AY ${rel.academic_year}`;
      const relPeriod = cleanAcademicPeriod(rawRelPeriod);

      // If a grant item for this period was already added, consolidate and skip
      if (seenGrantPeriods.has(relPeriod)) continue;
      seenGrantPeriods.add(relPeriod);

      if (rel.release_code) seenCodes.add(rel.release_code);
      if (relIdentifier) seenCodes.add(relIdentifier);

      const isCurrent =
        Boolean(currentPeriodString) &&
        rel.academic_year === currentAcademicPeriod?.academic_year &&
        rel.academic_term === currentAcademicPeriod?.term;

      const releasedDate = rel.components?.[0]?.released_at || null;
      const rawTime = releasedDate ? new Date(releasedDate).getTime() : 0;

      list.push({
        id: `release-${rel.release_code || rel.grant_release_id}`,
        academicPeriod: relPeriod,
        isCurrent,
        recordType: 'Grant',
        status: rel.release_status,
        date: formatDate(releasedDate),
        referenceCode: rel.release_code || (rel.grant_release_id ? `REL-${rel.grant_release_id}` : null),
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    // 3. Map active grant application if not already captured
    if (grantOverview?.has_existing_application && grantOverview.application) {
      const gApp = grantOverview.application;
      const gCode = gApp.grant_application_code || `GRA-${gApp.grant_application_id || 'ACTIVE'}`;
      const rawGPeriod = gApp.academic_year && gApp.academic_term
        ? `AY ${gApp.academic_year} • ${gApp.academic_term}`
        : gApp.academic_year
        ? `AY ${gApp.academic_year}`
        : currentPeriodString;
      const gPeriod = cleanAcademicPeriod(rawGPeriod);

      // Consolidate: only add standalone grant application if NO release/grant exists for this cycle
      if (!seenCodes.has(gCode) && !seenGrantPeriods.has(gPeriod)) {
        seenCodes.add(gCode);
        seenGrantPeriods.add(gPeriod);
        list.push({
          id: `grant-app-${gCode}`,
          rawId: gApp.grant_application_id,
          academicPeriod: gPeriod,
          isCurrent: true,
          recordType: 'Grant',
          status: gApp.grant_status || 'Draft',
          date: formatDate(gApp.submitted_at || gApp.created_at),
          referenceCode: gCode,
          timestamp: gApp.submitted_at ? new Date(gApp.submitted_at).getTime() : 0,
        });
      }
    }

    if (list.length === 0 && (scholar || application)) {
      const code = scholar?.scholar_code || application?.application_code || 'Unassigned';
      const dateVal = scholar?.admitted_at || application?.submitted_at || null;
      const rawTime = dateVal ? new Date(dateVal).getTime() : 0;

      list.push({
        id: 'current-scholar-record',
        academicPeriod: currentPeriodString || 'Academic Year',
        isCurrent: true,
        recordType: 'Application',
        status: scholar
          ? 'Approved'
          : application?.application_status?.toLowerCase() === 'rejected'
          ? 'Disapproved'
          : application?.application_status || 'Submitted',
        date: formatDate(dateVal),
        referenceCode: code,
        timestamp: isNaN(rawTime) ? 0 : rawTime,
      });
    }

    list.sort((a, b) => {
      if (a.isCurrent && !b.isCurrent) return -1;
      if (!a.isCurrent && b.isCurrent) return 1;
      return b.timestamp - a.timestamp;
    });

    return list;
  }, [trackedItems, grantReleases, grantOverview, scholar, application, activeRenewal, currentPeriodString, currentAcademicPeriod]);

  // -------------------------------------------------------------
  // RECORD-SPECIFIC OFFICIAL DOCUMENTS RESOLUTION
  // -------------------------------------------------------------
  const modalDocsForSelectedRecord: ModalDocItem[] = useMemo(() => {
    if (!selectedRecordForDocs) return [];

    const isRenewal = selectedRecordForDocs.recordType === 'Renewal';
    const fallbackDate =
      selectedRecordForDocs.date ||
      formatDate(scholar?.admitted_at || application?.submitted_at) ||
      'Pending Schedule';

    if (isRenewal) {
      // 1. Resolve renewal-specific official documents
      const renDocs = officialDocsData?.renewal_documents || [];
      const matchingRenDoc = renDocs.find(
        (d) =>
          (d.period && selectedRecordForDocs.academicPeriod.includes(d.period)) ||
          (selectedRecordForDocs.rawId && d.id === selectedRecordForDocs.rawId)
      ) || renDocs[0];

      return [
        {
          key: 'ren-cert',
          type: 'RENEWAL_CERTIFICATE',
          title: 'Renewal Certificate of Scholarship',
          status: matchingRenDoc?.status || 'Completed',
          date: matchingRenDoc?.date ? formatDate(matchingRenDoc.date) || fallbackDate : fallbackDate,
          documentNumber: matchingRenDoc?.document_number || selectedRecordForDocs.referenceCode || 'Pending Generation',
          rawDoc: matchingRenDoc,
        },
      ];
    }

    // 2. Resolve application-specific official documents (ONLY 3 ALLOWED TYPES)
    const initDocs = officialDocsData?.initial_documents || [];
    const certDoc = initDocs.find(
      (d) =>
        d.type === 'SCHOLARSHIP_CERTIFICATE' ||
        d.title.toLowerCase().includes('certificate')
    );
    const contractDoc = initDocs.find(
      (d) =>
        d.type === 'SCHOLARSHIP_CONTRACT' ||
        d.title.toLowerCase().includes('contract') ||
        d.title.toLowerCase().includes('agreement')
    );
    const undertakingDoc = initDocs.find(
      (d) =>
        d.type === 'SWORN_UNDERTAKING' ||
        d.title.toLowerCase().includes('undertaking')
    );

    const isScholarActive = Boolean(scholar?.scholar_status === 'Active' || application?.application_status === 'Approved');

    return [
      {
        key: 'app-cert',
        type: 'SCHOLARSHIP_CERTIFICATE',
        title: 'Certificate of Scholarship',
        status: certDoc?.status || (isScholarActive ? 'Issued' : 'Pending Issuance'),
        date: certDoc?.date ? formatDate(certDoc.date) || fallbackDate : fallbackDate,
        documentNumber: certDoc?.document_number || scholar?.scholar_code || 'Pending Generation',
        rawDoc: certDoc,
      },
      {
        key: 'app-contract',
        type: 'SCHOLARSHIP_CONTRACT',
        title: 'Scholarship Contract / Agreement',
        status: contractDoc?.status || (isScholarActive ? 'Completed' : 'Pending'),
        date: contractDoc?.date ? formatDate(contractDoc.date) || fallbackDate : fallbackDate,
        documentNumber: contractDoc?.document_number || 'Pending Generation',
        rawDoc: contractDoc,
      },
      {
        key: 'app-undertaking',
        type: 'SWORN_UNDERTAKING',
        title: 'Sworn Undertaking',
        status: undertakingDoc?.status || (isScholarActive ? 'Completed' : 'Pending'),
        date: undertakingDoc?.date ? formatDate(undertakingDoc.date) || fallbackDate : fallbackDate,
        documentNumber: undertakingDoc?.document_number || 'Pending Generation',
        rawDoc: undertakingDoc,
      },
    ];
  }, [selectedRecordForDocs, officialDocsData, scholar, application]);

  const grantAllocationDisplay = useMemo(() => {
    const dashGrant = dashboardData?.grant;
    const dashGrantMatchesCycle =
      Boolean(dashGrant) &&
      isSameActiveCycle(dashGrant?.academic_year, dashGrant?.term);

    if (dashGrantMatchesCycle && dashGrant?.amount_formatted) {
      return dashGrant.amount_formatted;
    }
    if (dashGrantMatchesCycle && dashGrant?.amount && dashGrant.amount > 0) {
      return formatCurrency(dashGrant.amount);
    }

    const activeRelease = grantReleases.find((r) =>
      isSameActiveCycle(r.academic_year, r.academic_term, r.is_current_period)
    );
    if (activeRelease?.authorized_amount && activeRelease.authorized_amount > 0) {
      return formatCurrency(activeRelease.authorized_amount);
    }

    const grantApp = grantOverview?.application;
    const overviewMatchesCycle =
      Boolean(grantOverview?.has_existing_application) &&
      isSameActiveCycle(
        grantApp?.academic_year || grantOverview?.current_academic_period?.academic_year,
        grantApp?.academic_term || grantOverview?.current_academic_period?.term
      );

    if (overviewMatchesCycle) {
      const overviewAmount =
        grantOverview?.actual_tuition_grant_entitlement ??
        grantOverview?.assessed_eligible_tuition ??
        grantOverview?.program_tuition_maximum;
      if (overviewAmount && overviewAmount > 0) {
        return formatCurrency(overviewAmount);
      }
    }
    return 'Pending';
  }, [dashboardData, grantReleases, grantOverview, isSameActiveCycle]);

  const activeStageDisplayName = useMemo(() => {
    if (isWithdrawn) return 'Withdrawn';
    if (isDisapproved) return 'Disapproved';
    const stg = stages[currentStageIndex];
    if (!stg) return 'Active';
    if (stg.label === 'Grant') {
      return stg.subLabel && stg.subLabel !== 'No Application' && stg.subLabel !== 'Pending'
        ? stg.subLabel
        : 'Grant Release';
    }
    return stg.title || stg.label || 'Active';
  }, [isWithdrawn, isDisapproved, stages, currentStageIndex]);

  const activeEvaluatorName = useMemo(
    () =>
      stages[currentStageIndex]?.evaluatorName ||
      stages[2]?.evaluatorName ||
      stages[1]?.evaluatorName ||
      null,
    [stages, currentStageIndex]
  );

  const dashboardCertificates = useMemo(() => {
    const rawList = officialDocsData
      ? mapOfficialDocsToCertificates(officialDocsData, dashboardData)
      : cachedCertificates;
    return [...rawList].sort(
      (a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0) || b.rawId - a.rawId
    );
  }, [officialDocsData, dashboardData, cachedCertificates, mapOfficialDocsToCertificates]);

  return {
    scholar,
    scholarship,
    currentAcademicPeriod,
    activeCycleYear,
    activeCycleTerm,
    isSameActiveCycle,
    application,
    activeRenewal,
    isRenewalActive,
    processTimeline,
    currentPeriodString,
    stages,
    isWithdrawn,
    withdrawalDate,
    withdrawalReason,
    isDisapproved,
    disapprovalDate,
    disapprovalCategory,
    disapprovalRemarks,
    currentStageIndex,
    currentStatusInfo,
    historyList,
    modalDocsForSelectedRecord,
    grantAllocationDisplay,
    activeStageDisplayName,
    activeEvaluatorName,
    dashboardCertificates,
  };
}
