import { StyleSheet } from "react-native";
import { commonEducationStyles } from "@/src/features/education/styles/common.styles";

export const dashboardCardsStyles = StyleSheet.create({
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
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },

  backText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#1E3A8A",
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
    backgroundColor: "#1E3A8A",
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#172554",
    shadowColor: "#172554",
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
    color: "#BFDBFE",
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
    color: "#1E3A8A",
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
    color: "#BFDBFE",
    lineHeight: 18,
  },

  scholarPassStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.22)",
    marginTop: 16,
    paddingTop: 14,
  },

  scholarPassStatCol: {
    flex: 1,
  },

  scholarPassStatDivider: {
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    marginHorizontal: 14,
  },

  scholarPassStatLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#BFDBFE",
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
    color: "#1E3A8A",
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
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },

  ledgerNodeCurrent: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#1E3A8A",
  },

  ledgerNodeCurrentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1E3A8A",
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
    backgroundColor: "#1E3A8A",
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
    color: "#1E3A8A",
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
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },

  ledgerStatusCurrentText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#1E3A8A",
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

  /* Horizontal 5-Node Stepper + Active Summary Card */
  hStepperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginTop: 2,
  },

  hStepperCol: {
    flex: 1,
    alignItems: "center",
  },

  hStepperTrackRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 6,
  },

  hStepperHalfLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
  },

  hStepperHalfLineCompleted: {
    backgroundColor: "#1E3A8A",
  },

  hStepperHalfLineHidden: {
    backgroundColor: "transparent",
  },

  hStepperNode: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
  },

  hStepperNodeCompleted: {
    backgroundColor: "#1E3A8A",
    borderColor: "#1E3A8A",
  },

  hStepperNodeCurrent: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#1E3A8A",
  },

  hStepperNodeCurrentDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#1E3A8A",
  },

  hStepperNodeStopped: {
    backgroundColor: "#FEF2F2",
    borderColor: "#DC2626",
  },

  hStepperLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 2,
  },

  hStepperLabelCurrent: {
    fontWeight: "700",
    color: "#1E3A8A",
  },

  hStepperLabelCompleted: {
    color: "#0F172A",
  },

  hStepperLabelUpcoming: {
    fontWeight: "500",
    color: "#94A3B8",
  },

  activeSummaryCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },

  activeSummaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  activeSummaryTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
    flex: 1,
  },

  activeSummaryEvaluator: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
  },

  activeSummaryFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },

  activeSummaryHint: {
    fontSize: 11,
    fontWeight: "500",
    color: "#94A3B8",
    flex: 1,
  },

  activeSummaryTimelineLink: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1E3A8A",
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
    color: "#1E3A8A",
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
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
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
    color: "#1E3A8A",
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
    color: "#1E3A8A",
  },

  certGridRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
    marginTop: 2,
  },

  certGridCard: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10,
  },

  certGridCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },

  certGridBody: {
    flex: 1,
    justifyContent: "space-between",
    gap: 6,
  },

  certGridTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    lineHeight: 17,
  },

  certGridMeta: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748B",
  },

  historyOutlineBtn: {
    marginTop: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },

  historyOutlineBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#1E3A8A",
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
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
  },

  certificatesActionBtnText: {
    color: "#1E3A8A",
    fontSize: 13,
    fontWeight: "700",
  },
});
