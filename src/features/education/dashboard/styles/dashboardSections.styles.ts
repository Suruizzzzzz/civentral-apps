import { StyleSheet } from "react-native";

export const dashboardSectionsStyles = StyleSheet.create({

  /* Legacy header container (optional fallback) */
  headerContainer: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 10,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#7E22CE",
  },

  headerContainerDark: {
    backgroundColor: "transparent",
    borderColor: "#C084FC",
  },

  headerImage: {
    width: "100%",
    height: "100%",
  },

  /* ============================================================== */
  /* 1. CURRENT SCHOLARSHIP CARD                                    */
  /* ============================================================== */
  currentScholarshipCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  currentCardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 8,
  },

  currentCardSectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#7E22CE",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  currentStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },

  currentStatusBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  currentStatusBadgeText: {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },

  currentProgramTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 3,
    letterSpacing: -0.3,
  },

  currentProgramCategory: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
    marginBottom: 10,
  },

  currentMetaInlineText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 2,
  },

  currentMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
  },

  currentMetaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },

  currentMetaChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
  },

  currentMetaChipViolet: {
    backgroundColor: "#F3E8FF",
    borderColor: "#E9D5FF",
  },

  currentMetaChipVioletText: {
    color: "#7E22CE",
    fontWeight: "700",
  },

  /* ============================================================== */
  /* 2. COMPACT SCHOLARSHIP PROGRESS CARD                           */
  /* ============================================================== */
  progressCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  progressCardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  progressCardSectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#7E22CE",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  progressStatusSection: {
    marginBottom: 12,
  },

  progressStatusLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },

  progressStatusValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },

  progressStatusValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.2,
  },

  progressStatusDesc: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#64748B",
    lineHeight: 17,
  },

  /* Short Progress Indicator (monochrome 24px nodes + 2px track) */
  compactIndicatorContainer: {
    marginBottom: 4,
  },

  compactStepperRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  compactStepSegment: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },

  compactStepSegmentCompleted: {
    backgroundColor: "#0F172A",
    borderColor: "#0F172A",
  },

  compactStepSegmentCurrent: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#0F172A",
  },

  compactStepActiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0F172A",
  },

  stageConnector: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
  },

  stageConnectorCompleted: {
    backgroundColor: "#0F172A",
  },

  stageConnectorCurrent: {
    backgroundColor: "#0F172A",
  },

  stageSummaryLine: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
    marginTop: 12,
  },

  stageEvaluatorLine: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 3,
  },

  compactStepLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },

  compactStepStageName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#7E22CE",
  },

  compactStepCountText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },

  /* Multi-line Progress Stage Metadata */
  stageMetaContainer: {
    marginTop: 8,
    gap: 5,
  },

  stageHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  stageTitleText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    flex: 1,
  },

  stageCounterText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 2,
  },

  stageNameHighlight: {
    fontWeight: "700",
    color: "#7E22CE",
    fontSize: 13,
  },

  completedMiniPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9999,
  },

  completedMiniPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#15803D",
  },

  inProgressMiniPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F3E8FF",
    borderWidth: 1,
    borderColor: "#D8B4FE",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9999,
  },

  inProgressMiniPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#7E22CE",
  },

  evaluatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },

  evaluatorText: {
    fontSize: 11.5,
    fontWeight: "500",
    color: "#64748B",
    flex: 1,
  },

  evaluatorNameBold: {
    fontWeight: "700",
    color: "#334155",
  },

  /* Terminal Withdrawn bar for compact indicator */
  compactTerminatedBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  compactTerminatedText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#DC2626",
  },

  /* View Full Progress CTA */
  viewProgressBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#7E22CE",
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
  },

  viewProgressBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  /* ============================================================== */
  /* 3. FULL PROGRESS MODAL / BOTTOM SHEET                          */
  /* ============================================================== */
  progressModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "flex-end",
  },

  progressModalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    maxHeight: "85%",
    paddingBottom: 28,
  },

  progressModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },

  progressModalHeaderTextCol: {
    flex: 1,
    paddingRight: 10,
  },

  progressModalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1E3A8A",
    letterSpacing: -0.2,
  },

  progressModalSubtitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 2,
  },

  progressModalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },

  progressModalBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  /* Vertical Timeline */
  verticalTimelineContainer: {
    paddingVertical: 4,
  },

  verticalTimelineRow: {
    flexDirection: "row",
    alignItems: "stretch",
    position: "relative",
    marginBottom: 14,
  },

  verticalTimelineLeftCol: {
    width: 32,
    alignItems: "center",
    alignSelf: "stretch",
    marginRight: 12,
    position: "relative",
  },

  verticalTimelineDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#CBD5E1",
    zIndex: 2,
  },
});
