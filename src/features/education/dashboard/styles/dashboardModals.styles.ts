import { StyleSheet } from "react-native";
import { commonEducationStyles } from "@/src/features/education/styles/common.styles";

export const dashboardModalsStyles = StyleSheet.create({

  verticalTimelineDotCompleted: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },

  verticalTimelineDotCurrent: {
    backgroundColor: "#FAF5FF",
    borderColor: "#7E22CE",
    borderWidth: 2,
  },

  verticalTimelineDotUpcoming: {
    backgroundColor: "#FFFFFF",
    borderColor: "#CBD5E1",
    borderWidth: 2,
  },

  verticalTimelineConnector: {
    position: "absolute",
    top: 13,
    bottom: -16,
    width: 2.5,
    alignSelf: "center",
    backgroundColor: "#E2E8F0",
    zIndex: 1,
  },

  verticalTimelineConnectorCompleted: {
    backgroundColor: "#16A34A",
  },

  verticalTimelineContentCard: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  verticalTimelineContentCardActive: {
    borderColor: "#7E22CE",
    backgroundColor: "#FAF5FF",
  },

  verticalTimelineHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
    flexWrap: "wrap",
    gap: 4,
  },

  verticalTimelineTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
  },

  verticalTimelineStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },

  verticalTimelineStatusPillText: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  verticalTimelineDate: {
    fontSize: 11,
    fontWeight: "600",
    color: "#16A34A",
    marginBottom: 4,
  },

  verticalTimelineDesc: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    lineHeight: 16,
  },

  /* Withdrawal Terminal Section */
  terminalDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 14,
  },

  withdrawnTerminalCard: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    marginBottom: 10,
  },

  withdrawnTerminalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  withdrawnTerminalTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
    letterSpacing: -0.2,
  },

  withdrawnBadge: {
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#F87171",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },

  withdrawnBadgeText: {
    color: "#DC2626",
    fontSize: 10,
    fontWeight: "800",
  },

  withdrawnMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 3,
  },

  withdrawnMetaLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#7F1D1D",
  },

  withdrawnMetaVal: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#991B1B",
    flex: 1,
  },

  withdrawnNotice: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 17,
    marginTop: 8,
    marginBottom: 12,
  },

  withdrawnBrowseBtn: {
    backgroundColor: "#7E22CE",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  withdrawnBrowseBtnText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
  },

  /* ============================================================== */
  /* 4. SCHOLARSHIP HISTORY PREVIEW                                 */
  /* ============================================================== */
  historyContainer: {
    marginBottom: 20,
  },

  historyHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  historyHeaderTitle: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#7E22CE",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },

  historyViewAllLink: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#1E3A8A",
  },

  historyCountBadge: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },

  historyCountBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#1E3A8A",
  },

  historyPreviewBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    marginBottom: 12,
  },

  historyPreviewRow: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  historyPreviewRowLast: {
    borderBottomWidth: 0,
  },

  historyPreviewPeriodText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#7E22CE",
    marginBottom: 2,
  },

  historyPreviewProgramText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 6,
  },

  historyPreviewBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  historyPreviewStatusGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },

  historyStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },

  historyStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  historyStatusText: {
    fontSize: 11.5,
    fontWeight: "700",
  },

  historyPreviewRefCode: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#94A3B8",
  },

  /* LARGE PRIMARY ACTION: VIEW FULL SCHOLARSHIP HISTORY */
  viewFullHistoryBtn: {
    backgroundColor: "#7E22CE",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#7E22CE",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 3,
  },

  viewFullHistoryBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  viewFullHistoryBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  historyEmptyBox: {
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  historyEmptyText: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "500",
  },

  historyDocumentsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 3.5,
    paddingHorizontal: 8,
    borderRadius: 5,
    backgroundColor: "#EFF6FF",
  },

  historyDocumentsLinkText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1E3A8A",
  },

  /* ============================================================== */
  /* 4. OFFICIAL DOCUMENTS MODAL (PER RECORD)                       */
  /* ============================================================== */
  modalOverlay: {
    ...commonEducationStyles.modalOverlay,
  },

  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    width: "100%",
    maxWidth: 390,
    maxHeight: "82%",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
  },

  modalHeader: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#7E22CE",
    letterSpacing: -0.2,
  },

  modalSubtitle: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#475569",
    marginTop: 3,
  },

  modalRecordType: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 1,
  },

  modalBody: {
    paddingVertical: 6,
    paddingHorizontal: 16,
  },

  modalDocItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  modalDocItemLast: {
    borderBottomWidth: 0,
  },

  modalDocTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },

  modalDocMeta: {
    fontSize: 11,
    color: "#64748B",
    marginBottom: 8,
  },

  modalDocActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  modalBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5.5,
    paddingHorizontal: 11,
    borderRadius: 6,
    backgroundColor: "#7E22CE",
  },

  modalBtnPrimaryText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  modalBtnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5.5,
    paddingHorizontal: 11,
    borderRadius: 6,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },

  modalBtnOutlineText: {
    color: "#0F172A",
    fontSize: 11,
    fontWeight: "700",
  },

  modalFooter: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    alignItems: "flex-end",
  },

  modalCloseBtn: {
    paddingVertical: 6.5,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
  },

  modalCloseBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },

  /* EMPTY SCHOLARSHIP STATE */
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: "transparent",
  },

  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
  },

  emptySubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 22,
    maxWidth: 280,
  },

  emptyButton: {
    backgroundColor: "#1E3A8A",
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
