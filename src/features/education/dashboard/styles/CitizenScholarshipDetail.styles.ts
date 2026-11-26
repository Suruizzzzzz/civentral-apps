import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 14,
    paddingBottom: 140,
    flexGrow: 1,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingVertical: 6,
  },

  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6D28D9',
  },

  /* TOP SUMMARY HEADER (EDITORIAL TYPOGRAPHIC) */
  headerBlock: {
    marginBottom: 20,
  },

  headerEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },

  headerEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  headerStatusBadge: {
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },

  headerStatusBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6D28D9',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 4,
  },

  headerSub: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#475569',
  },

  /* EDITORIAL SPECIFICATION CARD */
  specCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },

  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  specRowLast: {
    borderBottomWidth: 0,
  },

  specLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },

  specValue: {
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 16,
  },

  specValueMono: {
    fontVariant: ['tabular-nums'],
  },

  specActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#7C3AED',
    height: 40,
    borderRadius: 10,
    marginBottom: 14,
    marginTop: 6,
  },

  specActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  /* Legacy HeaderContextCard compatibility styles */
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },

  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    gap: 12,
  },

  headerMetaCol: {
    flex: 1,
  },

  headerMetaLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },

  headerMetaVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },

  headerMetaCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },

  /* CONTENT CARDS */
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    letterSpacing: 0.3,
    marginBottom: 16,
    textTransform: 'uppercase',
  },

  infoGrid: {
    gap: 2,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  infoRowStacked: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  infoLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    letterSpacing: 0.1,
  },

  infoValue: {
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 12,
  },

  infoValueStacked: {
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 4,
    lineHeight: 19,
  },

  /* TIMELINE ITEM & CONNECTING LINES */
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 0,
  },

  timelineItemRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 0,
  },

  timelineLeft: {
    alignItems: 'center',
    width: 32,
    marginRight: 12,
  },

  timelineLeftColumn: {
    width: 32,
    alignItems: 'center',
    marginRight: 12,
  },

  timelineIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    zIndex: 2,
  },

  timelineConnectorLine: {
    width: 2.5,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
    borderRadius: 1.5,
    alignSelf: 'center',
    zIndex: 1,
    minHeight: 24,
  },

  timelineContentCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },

  timelineContentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  timelineStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },

  timelineStatusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },

  timelineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },

  timelineDate: {
    fontSize: 12,
    marginTop: 2,
  },

  timelineDateText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },

  timelineCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 2,
    textTransform: 'uppercase',
  },

  timelineDesc: {
    fontSize: 12.5,
    color: '#475569',
    marginTop: 6,
    lineHeight: 18,
  },

  /* DOCUMENT CARDS */
  docCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },

  docHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },

  docTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },

  docSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },

  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#7E22CE',
    minHeight: 50,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    marginTop: 18,
    shadowColor: '#7E22CE',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },

  primaryActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  docActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7E22CE',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 10,
  },

  docActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  docWarningBox: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    marginBottom: 8,
  },

  docWarningText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },

  /* CERTIFICATE CARD */
  certCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },

  certHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },

  certTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },

  certSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },

  certBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  certPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7E22CE',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },

  certPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  certSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },

  certSecondaryBtnText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },

  /* EMPTY STATES */
  emptyBox: {
    alignItems: 'center',
    padding: 24,
  },

  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
  },
});
