import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  container: {
    flex: 1,
  },

  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 140,
    flexGrow: 1,
  },

  /* Header Section */
  headerWrapper: {
    marginBottom: 10,
  },

  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 0,
    alignSelf: 'flex-start',
    marginBottom: 4,
    minHeight: 34,
  },

  backBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },

  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },

  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
    lineHeight: 18,
    marginTop: 2,
  },

  /* Theme Segmented Control */
  segmentedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 3,
    marginBottom: 10,
    position: 'relative',
  },

  segmentedIndicator: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 9,
    backgroundColor: '#1E3A8A',
  },

  segmentedTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
    zIndex: 1,
  },

  segmentedTabActive: {
    backgroundColor: '#1E3A8A',
  },

  segmentedTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },

  segmentedTabTextActive: {
    fontWeight: '700',
    color: '#FFFFFF',
  },

  segmentedTabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },

  segmentedTabBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },

  segmentedTabBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },

  segmentedTabBadgeTextActive: {
    color: '#FFFFFF',
  },

  /* Filter Pills */
  filterSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  filterTabsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  filterTabActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },

  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },

  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* Record Cards List */
  cardsList: {
    gap: 10,
  },

  compactCertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
  },

  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },

  compactHistoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  compactHistoryMainCol: {
    flex: 1,
    minWidth: 0,
  },

  compactHistoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },

  compactHistoryTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
    flex: 1,
  },

  compactHistoryMetaLine: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 16,
  },

  categoryBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },

  categoryEyebrow: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#1E3A8A',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  statusIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  certStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  certStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  certActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1E3A8A',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
  },

  certActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  historyFooterDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  historyDetailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 8,
    paddingBottom: 1,
  },

  historyDetailsLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A8A',
  },

  historyCardCurrent: {
    borderColor: '#BFDBFE',
    borderWidth: 1.5,
  },

  /* Card Top Row */
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 6,
  },

  cardPeriodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  cardPeriodText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },

  cardTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  currentPeriodTag: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },

  currentPeriodTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1E3A8A',
    letterSpacing: 0.3,
  },

  recordTypeTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },

  recordTypeTagApplication: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },

  recordTypeTagApplicationText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1E3A8A',
  },

  recordTypeTagGrant: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },

  recordTypeTagGrantText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0284C7',
  },

  recordTypeTagRenewal: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },

  recordTypeTagRenewalText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },

  /* Card Title & Subtitle */
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    letterSpacing: -0.2,
  },

  cardSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 8,
  },

  /* Card Meta Rows (no nested grey box) */
  cardMetaBox: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    marginBottom: 8,
    gap: 5,
  },

  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  cardMetaLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },

  cardMetaValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'right',
    flexShrink: 1,
  },

  cardMetaValueMono: {
    fontVariant: ['tabular-nums'],
  },

  cardStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  cardStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },

  cardStatusText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  /* Card Action Buttons Row */
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },

  cardDocumentsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 7,
    backgroundColor: '#EFF6FF',
  },

  cardDocumentsBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },

  cardDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#1E3A8A',
    minHeight: 38,
  },

  cardDetailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Empty State */
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },

  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },

  emptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },

  /* Per-Record Documents Modal */
  docsModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },

  docsModalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: '80%',
    paddingBottom: 28,
  },

  docsModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  docsModalHeaderTextCol: {
    flex: 1,
    paddingRight: 10,
  },

  docsModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E3A8A',
    letterSpacing: -0.2,
  },

  docsModalSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },

  docsModalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  docsModalBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  docsModalCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 10,
  },

  docsModalCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },

  docsModalCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    paddingRight: 8,
  },

  docsModalCardStatusPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },

  docsModalCardStatusText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#15803D',
  },

  docsModalCardDocNum: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },

  docsModalCardDate: {
    fontSize: 10.5,
    fontWeight: '500',
    color: '#94A3B8',
    marginBottom: 10,
  },

  docsModalCardActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  docsModalBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },

  docsModalBtnSecondaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },

  docsModalBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#1E3A8A',
  },

  docsModalBtnPrimaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* General Feedback Modal */
  feedbackOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },

  feedbackCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },

  feedbackIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  feedbackTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },

  feedbackBody: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },

  feedbackBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 8,
  },

  feedbackBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
