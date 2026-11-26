import { StyleSheet } from "react-native";
import { commonEducationStyles } from "@/src/features/education/styles/common.styles";

export const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 140,
    flexGrow: 1,
  },

  /* Back navigation */
  backButton: {
    ...commonEducationStyles.backButton,
  },

  backIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5F3FF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },

  backText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#6D28D9",
  },

  /* ============================================================== */
  /* 1. TYPOGRAPHIC HEADER                                          */
  /* ============================================================== */
  dashboardHeaderBlock: {
    marginTop: 2,
    marginBottom: 16,
  },

  dashboardHeaderTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.4,
  },

  dashboardHeaderSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },

  /* ============================================================== */
  /* A. HERO ACTIVE SCHOLAR PASS CARD                               */
  /* ============================================================== */
  scholarPassCard: {
    backgroundColor: "#5B21B6",
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#6D28D9",
    shadowColor: "#4C1D95",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },

  scholarPassTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },

  scholarPassEyebrow: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#DDD6FE",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },

  scholarPassTag: {
    backgroundColor: "#FFFFFF",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  scholarPassTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#4C1D95",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  scholarPassTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.3,
    marginBottom: 4,
  },

  scholarPassSub: {
    fontSize: 13,
    fontWeight: "500",
    color: "#DDD6FE",
    lineHeight: 18,
  },

  scholarPassStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.18)",
    marginTop: 16,
    paddingTop: 14,
  },

  scholarPassStatCol: {
    flex: 1,
  },

  scholarPassStatDivider: {
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    marginHorizontal: 14,
  },

  scholarPassStatLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#C4B5FD",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    marginBottom: 4,
  },

  scholarPassStatValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  /* ============================================================== */
  /* B. VERTICAL MILESTONE LEDGER CARD                              */
  /* ============================================================== */
  milestoneCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  milestoneHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 14,
  },

  milestoneTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#0F172A",
    flex: 1,
  },

  milestoneDetailsLink: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 2,
  },

  milestoneDetailsLinkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#6D28D9",
  },

  ledgerList: {
    paddingTop: 2,
  },

  ledgerRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },

  ledgerRailCol: {
    width: 24,
    alignItems: "center",
    marginRight: 10,
  },

  ledgerNode: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
  },

  ledgerNodeCompleted: {
    backgroundColor: "#7C3AED",
    borderColor: "#7C3AED",
  },

  ledgerNodeCurrent: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#7C3AED",
  },

  ledgerNodeCurrentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#7C3AED",
  },

  ledgerNodeStopped: {
    backgroundColor: "#FEF2F2",
    borderColor: "#DC2626",
  },

  ledgerRailLine: {
    width: 1.5,
    flex: 1,
    minHeight: 16,
    backgroundColor: "#E2E8F0",
    marginVertical: 2,
  },

  ledgerRailLineCompleted: {
    backgroundColor: "#7C3AED",
  },

  ledgerContentRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    gap: 8,
  },

  ledgerContentRowLast: {
    paddingBottom: 0,
  },

  ledgerStepTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
    flex: 1,
  },

  ledgerStepTitleCurrent: {
    fontWeight: "700",
    color: "#6D28D9",
  },

  ledgerStepTitleUpcoming: {
    fontWeight: "500",
    color: "#94A3B8",
  },

  ledgerStatusCompleted: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#64748B",
  },

  ledgerStatusCurrentPill: {
    backgroundColor: "#F3E8FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },

  ledgerStatusCurrentText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#7C3AED",
  },

  ledgerStatusUpcoming: {
    fontSize: 11.5,
    fontWeight: "500",
    color: "#94A3B8",
  },

  milestoneFooterRow: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 14,
    paddingTop: 10,
  },

  milestoneFootnote: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
  },

  /* ============================================================== */
  /* C. OFFICIAL CERTIFICATES ONE-TAP CARD                          */
  /* ============================================================== */
  certificatesCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    marginBottom: 14,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  certificatesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },

  certificatesTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },

  certificatesHistoryLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#6D28D9",
  },

  certRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    gap: 10,
  },

  certRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },

  certRowIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#F5F3FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    alignItems: "center",
    justifyContent: "center",
  },

  certRowTextCol: {
    flex: 1,
  },

  certRowTitle: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
  },

  certRowSub: {
    fontSize: 11.5,
    fontWeight: "500",
    color: "#64748B",
    marginTop: 1,
  },

  certRowPdfIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  certRowPdfText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#6D28D9",
  },

  certEmptyRow: {
    paddingVertical: 14,
    alignItems: "flex-start",
  },

  certEmptyText: {
    fontSize: 12.5,
    color: "#64748B",
  },

  certViewAllBtn: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginTop: 6,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },

  certViewAllText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#6D28D9",
  },

  /* OFFICIAL CERTIFICATES & RECORDS CARD */
  certificatesActionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 18,
    marginBottom: 16,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },

  certificatesCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  certificatesCardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },

  certificatesCardSub: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#64748B",
    lineHeight: 18,
    marginBottom: 14,
  },

  certificatesActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#F3E8FF",
    borderWidth: 1,
    borderColor: "#E9D5FF",
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
  },

  certificatesActionBtnText: {
    color: "#7E22CE",
    fontSize: 13,
    fontWeight: "700",
  },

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
    color: "#7E22CE",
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
    color: "#7E22CE",
  },

  historyCountBadge: {
    backgroundColor: "#F3E8FF",
    borderWidth: 1,
    borderColor: "#E9D5FF",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },

  historyCountBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#7E22CE",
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
    backgroundColor: "#F3E8FF",
  },

  historyDocumentsLinkText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#7E22CE",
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
    ...commonEducationStyles.emptyContainer,
  },

  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#F3E8FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  emptyTitle: {
    ...commonEducationStyles.emptyTitle,
  },

  emptySubtitle: {
    ...commonEducationStyles.emptySubtitle,
    lineHeight: 19,
    marginBottom: 18,
    maxWidth: 300,
  },

  emptyButton: {
    backgroundColor: "#6D28D9",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
