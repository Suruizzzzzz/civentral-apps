import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import {
  CitizenDashboardData,
  fetchCitizenDashboard,
  TimelineItem,
  withdrawCitizenApplication,
} from '../dashboard/api/scholarshipDashboardApi';
import {
  CitizenGrantOverviewData,
  fetchCitizenGrantOverview,
} from '../grant/api/grantApi';
import {
  CitizenGrantReleaseItem,
  fetchCitizenGrantReleases,
} from '../grant/api/grantReleaseApi';
import { checkAndNotifyStatusTransitions } from '@/src/services/status-notification-service';
import { useScholarshipStore } from '@/src/store';
import { getStatusBadgeVariant, formatStatusLabel } from '@/src/utils/statusTheme';


export const getBadgeConfig = (status?: string | null) => ({
  label: formatStatusLabel(status).toUpperCase(),
  variant: getStatusBadgeVariant(status),
});

export function useMyApplication() {
  const router = useRouter();
  const { isDarkMode } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dashboardData, setDashboardData] = useState<CitizenDashboardData | null>(null);
  const [grantOverview, setGrantOverview] = useState<CitizenGrantOverviewData | null>(null);
  const [grantReleases, setGrantReleases] = useState<CitizenGrantReleaseItem[]>([]);

  // Voluntary Withdrawal Modal State
  const [isWithdrawModalVisible, setIsWithdrawModalVisible] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [dash, grantData, releases] = await Promise.all([
        fetchCitizenDashboard(),
        fetchCitizenGrantOverview().catch(() => null),
        fetchCitizenGrantReleases().catch(() => []),
      ]);
      setDashboardData(dash);
      setGrantOverview(grantData);
      setGrantReleases(releases);
      if (dash) {
        void checkAndNotifyStatusTransitions({ dashboardData: dash });
      }
    } catch (err: any) {
      console.error('[MyApplicationScreen] fetch error:', err);
      setError(err?.message || 'Unable to load scholarship application details.');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();

      // Lightweight real-time synchronization:
      // Periodically check application status while the screen is focused (every 4 seconds)
      const syncInterval = setInterval(async () => {
        try {
          const dash = await fetchCitizenDashboard();
          if (dash) {
            void checkAndNotifyStatusTransitions({ dashboardData: dash });
          }
          if (dash?.application) {
            setDashboardData((prev) => {
              if (
                !prev ||
                prev.application?.application_status !== dash.application?.application_status ||
                prev.latest_update?.timestamp !== dash.latest_update?.timestamp
              ) {
                return dash;
              }
              return prev;
            });
          }
        } catch {
          // Silent polling failure - preserve existing dashboard state without interrupting user
        }
      }, 4000);

      return () => {
        clearInterval(syncInterval);
      };
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const application = dashboardData?.application;
  const scholarship = dashboardData?.scholarship;
  const academicPeriod = dashboardData?.academic_period;
  const processTimeline = React.useMemo(
    () => dashboardData?.process_timeline || [],
    [dashboardData?.process_timeline]
  );

  const isDisapproved = Boolean(
    application?.application_status === 'Disapproved' || application?.application_status === 'Rejected'
  );

  // Filter application timeline to exclude grant processing keys; terminate if disapproved
  const applicationLifecycleTimeline: TimelineItem[] = React.useMemo(() => {
    const baseTimeline = processTimeline.filter(
      (item) => !item.key.toLowerCase().includes('grant')
    );

    if (!isDisapproved) {
      return baseTimeline;
    }

    const priorCompletedSteps = baseTimeline
      .filter((step) => {
        const isFutureOrApprovalStep =
          step.key.toLowerCase().includes('approv') ||
          step.key.toLowerCase().includes('ssc') ||
          step.key.toLowerCase().includes('eval') ||
          step.title.toLowerCase().includes('approved') ||
          step.title.toLowerCase().includes('evaluation');
        return Boolean(step.is_completed) && !isFutureOrApprovalStep;
      })
      .map((step) => ({
        ...step,
        is_current: false,
      }));

    if (priorCompletedSteps.length === 0 && application?.submitted_at) {
      priorCompletedSteps.push({
        key: 'submitted',
        title: 'Application Submitted',
        date: application.submitted_at,
        is_completed: true,
        is_current: false,
      });
    }

    const decidedDate =
      application?.decided_at ||
      dashboardData?.latest_update?.timestamp ||
      null;

    const terminalStep: TimelineItem = {
      key: 'disapproved',
      title: 'Disapproved',
      date: decidedDate,
      is_completed: false,
      is_current: false,
      is_terminal: true,
      status_label: 'Final Decision',
      subtitle: 'Application process ended',
    };

    return [...priorCompletedSteps, terminalStep];
  }, [processTimeline, isDisapproved, application, dashboardData?.latest_update?.timestamp]);

  const isAppApproved = Boolean(
    application?.application_status &&
      ['Approved', 'Post-Approval', 'Completed'].includes(application.application_status)
  );
  const hasExistingGrantApp = Boolean(grantOverview?.has_existing_application && grantOverview?.application);
  const isGrantEligible = Boolean(grantOverview?.eligible);
  const showGrantContinuation = Boolean(
    isAppApproved || isGrantEligible || hasExistingGrantApp || (grantReleases && grantReleases.length > 0)
  );

  const allowedWithdrawStatuses = ['Submitted'];
  const canWithdraw = Boolean(
    application && allowedWithdrawStatuses.includes(application.application_status)
  );
  const isWithdrawn = application?.application_status === 'Withdrawn';

  const handleConfirmWithdrawal = async (appId: number | string, reason: string) => {
    const idToWithdraw = Number(appId) || application?.application_id;
    if (!idToWithdraw) return;

    try {
      setIsWithdrawing(true);
      await withdrawCitizenApplication(idToWithdraw, reason);
      useScholarshipStore.getState().invalidate();
      void useScholarshipStore.getState().fetchDashboard(true);
      setIsWithdrawModalVisible(false);
      Alert.alert(
        'Application Withdrawn',
        'Your scholarship application has been withdrawn successfully.',
        [{ text: 'OK', onPress: () => loadData() }]
      );
    } catch (err: any) {
      Alert.alert(
        'Unable to Withdraw Application',
        err?.message || 'Application has already progressed beyond the withdrawal boundary and can no longer be withdrawn.'
      );
    } finally {
      setIsWithdrawing(false);
    }
  };

  return {
    router,
    isDarkMode,
    isLoading,
    setIsLoading,
    refreshing,
    error,
    dashboardData,
    grantOverview,
    grantReleases,
    isWithdrawModalVisible,
    setIsWithdrawModalVisible,
    isWithdrawing,
    loadData,
    onRefresh,
    application,
    scholarship,
    academicPeriod,
    processTimeline,
    isDisapproved,
    applicationLifecycleTimeline,
    isAppApproved,
    hasExistingGrantApp,
    isGrantEligible,
    showGrantContinuation,
    canWithdraw,
    isWithdrawn,
    handleConfirmWithdrawal,
  };
}
