import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Clipboard,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconSymbol } from '@/src/components/ui/icon-symbol';
import { OfflineNotice } from '@/src/components/common/OfflineNotice';
import { useTheme } from '@/src/context/ThemeContext';
import { CivicApiService, TrackedItem } from '@/src/services/api-client';
import { AuthService } from '@/src/services/auth-service';
import { formatDate } from '@/src/utils';
import { CACHE_KEYS, getCachedData, setCachedData } from '@/src/utils/offlineCache';
import { markTrackerItemsSeen } from '@/src/utils/trackerBadge';
import { styles } from './styles/TrackerScreen.styles';
import {
  StatusFilterKey,
  ResolvedWorkflow,
  MODULE_ROUTES,
  STATUS_SEGMENTS,
  getDepartmentLabel,
  getStatusPresentation,
  resolveWorkflowProgress,
} from './trackerWorkflow';
import { TrackerDetailSheet } from './TrackerDetailSheet';

export function TrackerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDarkMode } = useTheme();

  const session = AuthService.getCurrentUser();
  const activeEmail = session.email || '';

  const [applications, setApplications] = useState<TrackedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<StatusFilterKey>('All');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fallback bottom sheet for departments without a dedicated detail route yet
  const [selectedApp, setSelectedApp] = useState<TrackedItem | null>(null);
  const [pressedCardId, setPressedCardId] = useState<string | null>(null);

  const summaryMetrics = useMemo(() => {
    const total = applications.length;
    const active = applications.filter((a) => (a.displayStatus || a.status) === 'Under Review').length;
    const approved = applications.filter((a) => (a.displayStatus || a.status) === 'Approved').length;
    const completed = applications.filter((a) => (a.displayStatus || a.status) === 'Completed').length;
    return { total, active, approved, completed };
  }, [applications]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(['All']);
    applications.forEach((app) => {
      if (app.domain) depts.add(app.domain);
      else if (app.domainId) depts.add(app.domainId);
    });
    return Array.from(depts);
  }, [applications]);

  const fetchApplications = useCallback(async () => {
    try {
      const data = await CivicApiService.getTrackedItems();
      if (data !== null) {
        setApplications(data);
        await setCachedData(CACHE_KEYS.TRACKER_ITEMS, data);
        void markTrackerItemsSeen(data);
        setIsError(false);
        setIsOffline(false);
      } else {
        const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
        if (cached?.data && cached.data.length > 0) {
          setApplications(cached.data);
          setIsOffline(true);
          setIsError(false);
        } else {
          setApplications([]);
          setIsError(true);
        }
      }
    } catch {
      const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
      if (cached?.data && cached.data.length > 0) {
        setApplications(cached.data);
        setIsOffline(true);
        setIsError(false);
      } else {
        setApplications([]);
        setIsError(true);
      }
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const cached = await getCachedData<TrackedItem[]>(CACHE_KEYS.TRACKER_ITEMS);
        if (cached?.data && cached.data.length > 0) {
          setApplications(cached.data);
          setIsLoading(false);
        }
      } catch (err) { console.warn("[HandledFallback]", err); }

      setIsLoading(true);
      await fetchApplications();
      setIsLoading(false);
    }
    loadData();

    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [activeEmail, fetchApplications]);

  useFocusEffect(
    useCallback(() => {
      if (applications.length > 0) {
        void markTrackerItemsSeen(applications);
      }
    }, [applications])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchApplications();
    setIsRefreshing(false);
  };

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const statusMatch = app.displayStatus || app.status;
      const matchesStatusFilter = selectedFilter === 'All' || statusMatch === selectedFilter;

      const appDomain = app.domain || app.domainId || 'education';
      const matchesDeptFilter = selectedDepartment === 'All' || appDomain === selectedDepartment;

      const matchesQuery =
        query === '' ||
        app.id.toLowerCase().includes(query) ||
        app.code.toLowerCase().includes(query) ||
        app.serviceTitle.toLowerCase().includes(query) ||
        (app.details?.reference_number?.toLowerCase().includes(query) ?? false);

      return matchesStatusFilter && matchesDeptFilter && matchesQuery;
    });
  }, [applications, searchQuery, selectedDepartment, selectedFilter]);

  const handleCopyReference = (code: string, id: string) => {
    Clipboard.setString(code);
    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
  };

  const handleOpenDetails = (app: TrackedItem) => {
    const appDomain = app.domain || app.domainId || 'education';
    if (appDomain === 'education') {
      const typeLower = (app.type || '').toLowerCase();
      const codeUpper = (app.code || app.id || '').toUpperCase();
      let recordType: 'Application' | 'Grant' | 'Renewal' = 'Application';
      if (typeLower.includes('grant') || typeLower.includes('disbursal') || codeUpper.startsWith('REL-') || codeUpper.startsWith('GRA-')) {
        recordType = 'Grant';
      } else if (typeLower.includes('renewal') || codeUpper.startsWith('REN-')) {
        recordType = 'Renewal';
      }

      router.push({
        pathname: '/education/dashboard/details',
        params: {
          recordType,
          recordId:
            app.code ||
            app.details?.application_code ||
            app.details?.renewal_code ||
            app.details?.release_code ||
            app.id,
          code: app.code || app.id,
          id: app.raw_id?.toString() || app.id,
          release_code: app.details?.release_code,
          academicPeriod: app.details?.academic_period,
          status: app.displayStatus || app.status,
        } as any,
      });
      return;
    }

    setSelectedApp(app);
  };

  const selectedDetailRows = useMemo(() => {
    if (!selectedApp?.details) return [];
    const d = selectedApp.details;
    const rows: { label: string; value: string; copyValue?: string }[] = [];
    if (d.reference_number) {
      rows.push({ label: 'Reference Number', value: d.reference_number, copyValue: d.reference_number });
    }
    if (d.department) rows.push({ label: 'Department', value: d.department });
    if (d.office) rows.push({ label: 'Office', value: d.office });
    if (d.academic_period) rows.push({ label: 'Academic Period', value: d.academic_period });
    if (d.priority) {
      rows.push({
        label: 'Priority',
        value: d.priority.charAt(0).toUpperCase() + d.priority.slice(1),
      });
    }
    if (d.estimated_completion) {
      rows.push({ label: 'Est. Completion', value: formatDate(d.estimated_completion, d.estimated_completion.split(' ')[0]) });
    }
    return rows;
  }, [selectedApp]);

  const selectedDomain = selectedApp ? (selectedApp.domain || selectedApp.domainId || 'education') : 'education';
  const selectedModuleRoute = MODULE_ROUTES[selectedDomain];
  const selectedWorkflow = useMemo(
    () => (selectedApp ? resolveWorkflowProgress(selectedApp) : null),
    [selectedApp]
  );

  const getProgressBarColor = (tone: ResolvedWorkflow['tone']) => {
    switch (tone) {
      case 'success':
        return isDarkMode ? '#22C55E' : '#16A34A';
      case 'danger':
        return isDarkMode ? '#F87171' : '#DC2626';
      case 'warning':
        return isDarkMode ? '#FBBF24' : '#D97706';
      default:
        return isDarkMode ? '#38BDF8' : '#176B87';
    }
  };

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 96, 120) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={isDarkMode ? '#38BDF8' : '#176B87'}
          />
        }>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={[styles.headerTitle, isDarkMode && styles.darkHeaderTitle]}>Transactions</Text>
          <Text style={[styles.headerSubtitle, isDarkMode && styles.darkHeaderSubtitle]}>
            Track civic applications, permits, and releases across departments.
          </Text>
        </View>

        {/* Compact Single-Row Clickable Status Strip */}
        <View style={[styles.segmentTrack, isDarkMode && styles.darkSegmentTrack]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentScrollContent}>
            {STATUS_SEGMENTS.map((seg) => {
              const count =
                seg.key === 'All'
                  ? summaryMetrics.total
                  : seg.key === 'Under Review'
                  ? summaryMetrics.active
                  : seg.key === 'Approved'
                  ? summaryMetrics.approved
                  : summaryMetrics.completed;
              const isActive = selectedFilter === seg.key;

              return (
                <Pressable
                  key={seg.key}
                  onPress={() => setSelectedFilter(seg.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={[
                    styles.segmentBtn,
                    isActive && (isDarkMode ? styles.darkSegmentBtnActive : styles.segmentBtnActive),
                  ]}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentText,
                      isDarkMode && styles.darkSegmentText,
                      isActive && (isDarkMode ? styles.darkSegmentTextActive : styles.segmentTextActive),
                    ]}>
                    {seg.label} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Offline Notice */}
        <OfflineNotice
          visible={isOffline}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          style={{ marginBottom: 12 }}
        />

        {/* Search Bar */}
        <View style={[styles.searchBox, isDarkMode && styles.darkSearchBox]}>
          <IconSymbol name="magnifyingglass" size={17} color={isDarkMode ? '#94A3B8' : '#64748B'} />
          <TextInput
            style={[styles.searchInput, isDarkMode && styles.darkSearchInput]}
            placeholder="Search reference code, program, or department..."
            placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn} hitSlop={8}>
              <IconSymbol name="xmark" size={14} color={isDarkMode ? '#94A3B8' : '#64748B'} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Department Filter Pills Only */}
        {availableDepartments.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}>
            {availableDepartments.map((dept) => {
              const isSelected = selectedDepartment === dept;
              return (
                <TouchableOpacity
                  key={dept}
                  style={[
                    styles.filterPill,
                    isDarkMode && styles.darkFilterPill,
                    isSelected && (isDarkMode ? styles.darkFilterPillActive : styles.filterPillActive),
                  ]}
                  onPress={() => setSelectedDepartment(dept)}
                  activeOpacity={0.8}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.filterPillText,
                      isDarkMode && styles.darkFilterPillText,
                      isSelected && (isDarkMode ? styles.darkFilterPillTextActive : styles.filterPillTextActive),
                    ]}>
                    {getDepartmentLabel(dept)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Loading State */}
        {isLoading && !isRefreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={isDarkMode ? '#38BDF8' : '#176B87'} />
            <Text style={[styles.loadingText, isDarkMode && styles.darkLoadingText]}>Loading transactions...</Text>
          </View>
        ) : null}

        {/* Error / Empty / Transaction Cards */}
        {!isLoading && isError ? (
          <View style={[styles.emptyContainer, isDarkMode && styles.darkEmptyContainer]}>
            <View style={[styles.emptyIconBox, isDarkMode && styles.darkEmptyIconBox]}>
              <IconSymbol name="exclamationmark.triangle.fill" size={24} color="#F59E0B" />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle]}>Unable to Load Transactions</Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub]}>
              We couldn’t reach the server. Pull down to refresh or try again.
            </Text>
            <TouchableOpacity
              style={[styles.applyCtaBtn, isDarkMode && styles.darkApplyCtaBtn]}
              onPress={handleRefresh}
              activeOpacity={0.85}>
              <Text style={styles.applyCtaText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : !isLoading && filteredApps.length === 0 ? (
          <View style={[styles.emptyContainer, isDarkMode && styles.darkEmptyContainer]}>
            <View style={[styles.emptyIconBox, isDarkMode && styles.darkEmptyIconBox]}>
              <IconSymbol name="doc.text.fill" size={24} color={isDarkMode ? '#38BDF8' : '#176B87'} />
            </View>
            <Text style={[styles.emptyTitle, isDarkMode && styles.darkEmptyTitle]}>No transactions found</Text>
            <Text style={[styles.emptySub, isDarkMode && styles.darkEmptySub]}>
              {searchQuery || selectedFilter !== 'All' || selectedDepartment !== 'All'
                ? 'Try clearing your search or switching status filters.'
                : 'You currently have no active civic applications or requests.'}
            </Text>
            <TouchableOpacity
              style={[styles.applyCtaBtn, isDarkMode && styles.darkApplyCtaBtn]}
              onPress={() => router.push('/(tabs)/services')}
              activeOpacity={0.85}>
              <Text style={styles.applyCtaText}>Browse Civic Services</Text>
              <IconSymbol name="arrow.right" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.appsStack}>
            {filteredApps.map((app) => {
              const rawStatus = app.displayStatus || app.status;
              const statusInfo = getStatusPresentation(rawStatus, isDarkMode);
              const workflow = resolveWorkflowProgress(app);
              const fillColor = getProgressBarColor(workflow.tone);
              const isPressed = pressedCardId === app.id;
              const appDomain = app.domain || app.domainId || 'education';
              const deptLabel = getDepartmentLabel(appDomain);
              const referenceCode = app.details?.reference_number || app.code || app.id;
              const displayCode = app.code || app.id;
              const isCopied = copiedId === app.id;

              const metaParts = [deptLabel, app.type];
              if (app.details?.academic_period) {
                metaParts.push(app.details.academic_period);
              }

              return (
                <TouchableOpacity
                  key={app.id}
                  style={[
                    styles.appCard,
                    isDarkMode && styles.darkAppCard,
                    isPressed && (isDarkMode ? styles.darkAppCardPressed : styles.appCardPressed),
                  ]}
                  onPress={() => handleOpenDetails(app)}
                  onPressIn={() => setPressedCardId(app.id)}
                  onPressOut={() => setPressedCardId(null)}
                  activeOpacity={0.9}>
                  {/* Top Row: Monospace Code + Copy Icon | Status Badge */}
                  <View style={styles.cardTopRow}>
                    <TouchableOpacity
                      style={styles.refCopyBtn}
                      onPress={() => handleCopyReference(referenceCode, app.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 12 }}
                      activeOpacity={0.65}
                      accessibilityLabel={`Copy reference code ${displayCode}`}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.refCodeText,
                          isDarkMode && styles.darkRefCodeText,
                          isCopied && { color: isDarkMode ? '#4ADE80' : '#16A34A' },
                        ]}>
                        {displayCode}
                      </Text>
                      <IconSymbol
                        name={isCopied ? 'checkmark' : 'clipboard'}
                        size={13}
                        color={isCopied ? (isDarkMode ? '#4ADE80' : '#16A34A') : (isDarkMode ? '#38BDF8' : '#176B87')}
                      />
                    </TouchableOpacity>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusInfo.bg, borderColor: statusInfo.border },
                      ]}>
                      <Text numberOfLines={1} style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                        {statusInfo.label}
                      </Text>
                    </View>
                  </View>

                  {/* Middle Row: Bold Title + Single-Line Metadata */}
                  <Text numberOfLines={1} style={[styles.appTitleText, isDarkMode && styles.darkAppTitleText]}>
                    {app.serviceTitle}
                  </Text>
                  <Text numberOfLines={1} style={[styles.appSubtitleText, isDarkMode && styles.darkAppSubtitleText]}>
                    {metaParts.join(' • ')}
                  </Text>

                  {/* Dynamic Workflow Progress Bar (Scales cleanly across 3-6+ stages) */}
                  <View style={styles.progressContainer}>
                    <View style={styles.progressHeaderRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.progressStageText,
                          isDarkMode && styles.darkProgressStageText,
                        ]}>
                        {workflow.summaryText}
                      </Text>
                      <Text
                        style={[
                          styles.progressPercentText,
                          isDarkMode && styles.darkProgressPercentText,
                          { color: fillColor },
                        ]}>
                        {workflow.percent}%
                      </Text>
                    </View>

                    <View style={[styles.progressTrack, isDarkMode && styles.darkProgressTrack]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${workflow.percent}%`,
                            backgroundColor: fillColor,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Footer Row: Updated Date | View Details -> */}
                  <View style={[styles.cardFooterRow, isDarkMode && styles.darkCardFooterRow]}>
                    <Text style={[styles.updatedDateText, isDarkMode && styles.darkUpdatedDateText]}>
                      Updated {formatDate(app.updatedAt || app.createdAt, 'Recently')}
                    </Text>
                    <TouchableOpacity
                      style={styles.viewDetailsBtn}
                      onPress={() => handleOpenDetails(app)}
                      hitSlop={{ top: 8, bottom: 8, left: 10, right: 6 }}
                      activeOpacity={0.7}>
                      <Text style={[styles.viewDetailsText, isDarkMode && styles.darkViewDetailsText]}>
                        View Details
                      </Text>
                      <IconSymbol
                        name="arrow.right"
                        size={13}
                        color={isDarkMode ? '#38BDF8' : '#176B87'}
                      />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Copied Toast */}
      {copiedId ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(150)}
          style={[styles.copiedToast, isDarkMode && styles.darkCopiedToast]}
          pointerEvents="none"
        >
          <IconSymbol name="checkmark.circle.fill" size={15} color="#4ADE80" />
          <Text style={styles.copiedToastText}>Reference code copied</Text>
        </Animated.View>
      ) : null}


      <TrackerDetailSheet
        selectedApp={selectedApp}
        setSelectedApp={setSelectedApp}
        isDarkMode={isDarkMode}
        insets={insets}
        copiedId={copiedId}
        selectedDomain={selectedDomain}
        handleCopyReference={handleCopyReference}
        selectedWorkflow={selectedWorkflow}
        selectedDetailRows={selectedDetailRows}
        selectedModuleRoute={selectedModuleRoute}
        getProgressBarColor={getProgressBarColor}
        router={router}
      />
    </View>
  );
}
