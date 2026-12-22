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
    borderColor: '#1E3A8A',
  },
  darkSegmentBtnActive: {
    backgroundColor: '#172554',
    borderColor: '#BFDBFE',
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
    color: '#1E3A8A',
    fontWeight: '700',
  },
  darkSegmentTextActive: {
    color: '#BFDBFE',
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
    borderColor: '#1E3A8A',
  },
  darkFilterPillActive: {
    backgroundColor: '#172554',
    borderColor: '#BFDBFE',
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
    color: '#1E3A8A',
    fontWeight: '700',
  },
  darkFilterPillTextActive: {
    color: '#BFDBFE',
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
    color: '#1E3A8A',
    fontWeight: '600',
  },
  darkLoadingText: {
    color: '#BFDBFE',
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
    backgroundColor: '#172554',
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
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  darkApplyCtaBtn: {
    backgroundColor: '#1E3A8A',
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
    backgroundColor: '#EFF6FF',
    borderColor: '#1E3A8A',
  },
  darkAppCardPressed: {
    backgroundColor: '#172554',
    borderColor: '#BFDBFE',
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
    color: '#1E3A8A',
    fontVariant: ['tabular-nums'],
  },
  darkProgressPercentText: {
    color: '#BFDBFE',
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  darkProgressTrack: {
    backgroundColor: '#172554',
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
    color: '#1E3A8A',
  },
  darkViewDetailsText: {
    color: '#BFDBFE',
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
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginTop: 14,
  },
  darkSheetAmountCard: {
    backgroundColor: '#172554',
    borderColor: '#1E3A8A',
  },
  sheetAmountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E3A8A',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  darkSheetAmountLabel: {
    color: '#BFDBFE',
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
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneIconDone: {
    backgroundColor: '#15803D',
  },
  milestoneIconActive: {
    backgroundColor: '#1E3A8A',
  },
  darkMilestoneIconActive: {
    backgroundColor: '#1E3A8A',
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
    backgroundColor: '#172554',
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
    backgroundColor: '#BBF7D0',
  },
  milestoneConnectorPending: {
    backgroundColor: '#E2E8F0',
  },
  darkMilestoneConnectorPending: {
    backgroundColor: '#3A506B',
  },
  milestoneContent: {
    flex: 1,
    marginLeft: 10,
    paddingBottom: 14,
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
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  sheetPrimaryBtn: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  darkSheetPrimaryBtn: {
    backgroundColor: '#1E3A8A',
  },
  sheetPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  sheetSecondaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkSheetSecondaryBtn: {
    borderColor: '#334155',
    backgroundColor: '#0F172A',
  },
  sheetSecondaryBtnText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
  },
  darkSheetSecondaryBtnText: {
    color: '#CBD5E1',
  },

  // Pinned Sub-Header
  pinnedSubHeader: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  darkPinnedSubHeader: {
    backgroundColor: '#0B132B',
    borderBottomColor: '#1E293B',
  },
  subHeaderTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: '#0F172A',
    marginBottom: 10,
  },
  darkSubHeaderTitle: {
    color: '#F8FAFC',
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  searchBoxCompact: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 11,
    paddingHorizontal: 11,
    height: 40,
  },
  darkSearchBoxCompact: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  filterSortBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkFilterSortBtn: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  filterSortBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#1E3A8A',
  },
  darkFilterSortBtnActive: {
    backgroundColor: '#172554',
    borderColor: '#BFDBFE',
  },

  // Underline Tabs
  underlineTabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  underlineTabBtn: {
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  underlineTabBtnActive: {
    borderBottomColor: '#1E3A8A',
  },
  darkUnderlineTabBtnActive: {
    borderBottomColor: '#BFDBFE',
  },
  underlineTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  darkUnderlineTabText: {
    color: '#94A3B8',
  },
  underlineTabTextActive: {
    color: '#1E3A8A',
    fontWeight: '700',
  },
  darkUnderlineTabTextActive: {
    color: '#BFDBFE',
    fontWeight: '700',
  },

  // Grouped Sections
  sectionsStack: {
    gap: 20,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  darkSectionTitle: {
    color: '#F8FAFC',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  darkSectionSubtitle: {
    color: '#94A3B8',
  },
  sectionViewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  darkSectionViewAllText: {
    color: '#BFDBFE',
  },

  // Redesigned Transaction Card
  txCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  darkTxCard: {
    backgroundColor: '#1C2541',
    borderColor: '#3A506B',
  },
  txCardPressed: {
    backgroundColor: '#EFF6FF',
    borderColor: '#1E3A8A',
  },
  darkTxCardPressed: {
    backgroundColor: '#172554',
    borderColor: '#BFDBFE',
  },
  txCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  txCardIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txCardTitleCol: {
    flex: 1,
  },
  txCardTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  darkTxCardTitle: {
    color: '#F8FAFC',
  },
  txCardMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  darkTxCardMeta: {
    color: '#94A3B8',
  },

  // Segmented Progress Bar
  txProgressSection: {
    marginBottom: 12,
  },
  txProgressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  darkTxProgressLabel: {
    color: '#CBD5E1',
  },
  segmentedBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  segmentedBarStep: {
    flex: 1,
    height: 5,
    borderRadius: 999,
  },

  // Inline Reason Box
  reasonBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  darkReasonBox: {
    backgroundColor: '#2B1620',
    borderColor: '#7F1D1D',
  },
  reasonText: {
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 17,
  },
  darkReasonText: {
    color: '#FCA5A5',
  },

  // Card Footer
  txCardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  darkTxCardFooterRow: {
    borderTopColor: 'rgba(58, 80, 107, 0.5)',
  },
  semanticPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  semanticPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
