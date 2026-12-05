import { Platform, StyleSheet } from 'react-native';

const MONO_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  darkContainer: {
    backgroundColor: '#0B132B',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 110,
  },

  // Header
  headerContainer: {
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: '#0F172A',
  },
  darkHeaderTitle: {
    color: '#F8FAFC',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 18,
  },
  darkHeaderSubtitle: {
    color: '#94A3B8',
  },

  // Compact Clickable Status Segment Bar
  segmentTrack: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  darkSegmentTrack: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  segmentScrollContent: {
    flexGrow: 1,
    flexDirection: 'row',
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#176B87',
  },
  darkSegmentBtnActive: {
    backgroundColor: '#0F2942',
    borderColor: '#38BDF8',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  darkSegmentText: {
    color: '#94A3B8',
  },
  segmentTextActive: {
    color: '#176B87',
    fontWeight: '700',
  },
  darkSegmentTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },

  // Search Bar
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  darkSearchBox: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: '#0F172A',
  },
  darkSearchInput: {
    color: '#F8FAFC',
  },
  clearSearchBtn: {
    padding: 4,
  },

  // Department Filter Pills
  filterScroll: {
    gap: 8,
    paddingBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  darkFilterPill: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  filterPillActive: {
    backgroundColor: '#EBF5FB',
    borderColor: '#176B87',
  },
  darkFilterPillActive: {
    backgroundColor: '#0F2942',
    borderColor: '#38BDF8',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  darkFilterPillText: {
    color: '#CBD5E1',
  },
  filterPillTextActive: {
    color: '#176B87',
    fontWeight: '700',
  },
  darkFilterPillTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },

  // Loading & Empty
  loadingBox: {
    paddingVertical: 28,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#176B87',
    fontWeight: '600',
  },
  darkLoadingText: {
    color: '#38BDF8',
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  darkEmptyContainer: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  darkEmptyIconBox: {
    backgroundColor: '#0F2942',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  darkEmptyTitle: {
    color: '#F8FAFC',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  darkEmptySub: {
    color: '#94A3B8',
  },
  applyCtaBtn: {
    backgroundColor: '#176B87',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  darkApplyCtaBtn: {
    backgroundColor: '#0284C7',
  },
  applyCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Transaction Cards (Aligned to Civentral Navy / Slate Surface)
  appsStack: {
    gap: 12,
  },
  appCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  darkAppCard: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  appCardPressed: {
    backgroundColor: '#F0F9FF',
    borderColor: '#176B87',
  },
  darkAppCardPressed: {
    backgroundColor: '#0F2942',
    borderColor: '#38BDF8',
  },

  // Card Row 1: Reference Code + Status Badge
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  refCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    paddingVertical: 2,
  },
  refCodeText: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.2,
  },
  darkRefCodeText: {
    color: '#CBD5E1',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.15,
  },

  // Card Row 2: Title + Single-Line Metadata
  appTitleText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
    marginBottom: 3,
  },
  darkAppTitleText: {
    color: '#F8FAFC',
  },
  appSubtitleText: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 14,
  },
  darkAppSubtitleText: {
    color: '#94A3B8',
  },

  // Dynamic Continuous Workflow Progress
  progressContainer: {
    marginBottom: 14,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 7,
  },
  progressStageText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  darkProgressStageText: {
    color: '#CBD5E1',
  },
  progressPercentText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#176B87',
    fontVariant: ['tabular-nums'],
  },
  darkProgressPercentText: {
    color: '#38BDF8',
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  darkProgressTrack: {
    backgroundColor: '#0F2942',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },

  // Card Row 3: Footer
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  darkCardFooterRow: {
    borderTopColor: 'rgba(58, 80, 107, 0.5)',
  },
  updatedDateText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  darkUpdatedDateText: {
    color: '#94A3B8',
  },
  viewDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewDetailsText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#176B87',
  },
  darkViewDetailsText: {
    color: '#38BDF8',
  },

  // Copied Toast
  copiedToast: {
    position: 'absolute',
    bottom: 96,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  darkCopiedToast: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  copiedToastText: {
    color: '#F8FAFC',
    fontSize: 12.5,
    fontWeight: '600',
  },

  // Fallback Bottom Sheet
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 19, 43, 0.72)',
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '85%',
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
  },
  darkSheetCard: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  darkSheetHandle: {
    backgroundColor: '#3A506B',
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  sheetHeaderTextCol: {
    flex: 1,
  },
  sheetRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sheetTitleText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  darkSheetTitleText: {
    color: '#F8FAFC',
  },
  sheetMetaText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 4,
  },
  darkSheetMetaText: {
    color: '#CBD5E1',
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkSheetCloseBtn: {
    backgroundColor: '#0B132B',
  },
  sheetBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  sheetUpdatedText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  darkSheetUpdatedText: {
    color: '#94A3B8',
  },
  sheetAmountCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginTop: 14,
  },
  darkSheetAmountCard: {
    backgroundColor: '#0F2942',
    borderColor: '#176B87',
  },
  sheetAmountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#176B87',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  darkSheetAmountLabel: {
    color: '#38BDF8',
  },
  sheetAmountValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },
  darkSheetAmountValue: {
    color: '#F8FAFC',
  },
  sheetDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 16,
  },
  darkSheetDivider: {
    backgroundColor: 'rgba(58, 80, 107, 0.5)',
  },
  sheetDetailList: {
    gap: 2,
  },
  sheetDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  sheetDetailLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  darkSheetDetailLabel: {
    color: '#94A3B8',
  },
  sheetDetailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'right',
    flexShrink: 1,
  },
  darkSheetDetailValue: {
    color: '#F8FAFC',
  },
  sheetSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  darkSheetSectionTitle: {
    color: '#94A3B8',
  },

  // Milestones (strictly connecting BETWEEN step icons)
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  milestoneRailCol: {
    width: 26,
    alignItems: 'center',
  },
  milestoneIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneIconDone: {
    backgroundColor: '#16A34A',
  },
  milestoneIconActive: {
    backgroundColor: '#176B87',
  },
  darkMilestoneIconActive: {
    backgroundColor: '#0284C7',
  },
  milestoneIconWarning: {
    backgroundColor: '#D97706',
  },
  milestoneIconDanger: {
    backgroundColor: '#DC2626',
  },
  milestoneIconPending: {
    backgroundColor: '#E2E8F0',
  },
  darkMilestoneIconPending: {
    backgroundColor: '#0F2942',
    borderWidth: 1,
    borderColor: '#3A506B',
  },
  milestoneConnectorLine: {
    width: 2,
    flex: 1,
    minHeight: 16,
    marginVertical: 4,
    borderRadius: 1,
  },
  milestoneConnectorDone: {
    backgroundColor: '#16A34A',
  },
  milestoneConnectorPending: {
    backgroundColor: '#E2E8F0',
  },
  darkMilestoneConnectorPending: {
    backgroundColor: '#3A506B',
  },
  milestoneContent: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 18,
  },
  milestoneContentLast: {
    paddingBottom: 0,
  },
  milestoneTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  darkMilestoneTitle: {
    color: '#F8FAFC',
  },
  milestoneSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 17,
  },
  darkMilestoneSub: {
    color: '#94A3B8',
  },

  // Sheet Footer Actions
  sheetActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  sheetPrimaryBtn: {
    flex: 1,
    backgroundColor: '#176B87',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  darkSheetPrimaryBtn: {
    backgroundColor: '#0284C7',
  },
  sheetPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sheetSecondaryBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkSheetSecondaryBtn: {
    borderColor: '#3A506B',
    backgroundColor: '#0B132B',
  },
  sheetSecondaryBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  darkSheetSecondaryBtnText: {
    color: '#CBD5E1',
  },
});
