import { StyleSheet } from "react-native";

export const profileModalsStyles = StyleSheet.create({
  unverifiedCtaBtn: {
    height: 42,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  unverifiedCtaBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  /* Clean Hairline Key-Value Info Card */
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  infoCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  editProfileLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  editProfileLinkText: {
    fontSize: 13,
    fontWeight: "600",
  },
  kvList: {
    marginTop: 2,
  },
  kvRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 12,
    gap: 14,
  },
  kvRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  kvLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
    width: "40%",
  },
  kvValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
    textAlign: "right",
    lineHeight: 19,
  },
  kvStackedRow: {
    flexDirection: "column",
    alignItems: "stretch",
    paddingVertical: 12,
    gap: 4,
  },
  kvStackedLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  kvStackedValue: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
    lineHeight: 20,
  },
  /* Identity Verification Checklist Card */
  checklistCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 14,
  },
  checklistTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },
  checklistSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  checklistItems: {
    marginTop: 10,
  },
  checklistRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 12,
  },
  checklistRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  checklistIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F0F9FF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checklistTextCol: {
    flex: 1,
  },
  checklistItemTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
  },
  checklistItemDesc: {
    fontSize: 12.5,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 17,
  },
  checklistFooter: {
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 12,
    marginTop: 4,
    alignItems: "flex-end",
  },
  checklistFooterLink: {
    paddingVertical: 2,
  },
  checklistFooterLinkText: {
    fontSize: 13.5,
    fontWeight: "700",
  },

  /* ── CENTERED CURVED HERO & GROUPED DOSSIER LAYOUT ── */
  profileScrollContent: {
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 120,
  },
  curvedHeroWrapper: {
    alignItems: "center",
    paddingBottom: 18,
  },
  curvedBackdropBox: {
    width: "100%",
    height: 86,
    overflow: "hidden",
  },
  avatarOuterWrapper: {
    marginTop: -50,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  heroAvatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 4,
    borderColor: "#F8FAFC",
    backgroundColor: "#0F4C64",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  heroAvatarCircleDark: {
    borderColor: "#0B132B",
    backgroundColor: "#0F2942",
  },
  heroAvatarImage: {
    width: "100%",
    height: "100%",
  },
  heroAvatarInitials: {
    fontSize: 30,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  avatarEditBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#176B87",
    borderWidth: 2.5,
    borderColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEditBadgeDark: {
    backgroundColor: "#38BDF8",
    borderColor: "#0B132B",
  },
  heroIdentityBlock: {
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 12,
    width: "100%",
  },
  heroDisplayName: {
    fontSize: 21,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  heroDisplayNameDark: {
    color: "#F8FAFC",
  },
  heroContactSubRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  heroContactText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  heroContactTextDark: {
    color: "#94A3B8",
  },
  heroCopyChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  heroCopyIdText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#176B87",
  },
  heroCopyIdTextDark: {
    color: "#38BDF8",
  },
  heroStatusLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  heroStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroStatusPillText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  heroLocationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  heroLocationText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#64748B",
  },
  heroLocationTextDark: {
    color: "#94A3B8",
  },

  /* Body Stack */
  dossierBodyStack: {
    paddingHorizontal: 16,
    gap: 14,
  },

  /* Group 1: Verified Digital ID Action Card */
  verifiedCredentialCard: {
    backgroundColor: "#0F4C64",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#135D7A",
    gap: 14,
  },
  verifiedCredentialCardDark: {
    backgroundColor: "#0F2942",
    borderColor: "#2D4B6E",
  },
  credentialTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  credentialEyebrow: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.72)",
    letterSpacing: 0.9,
  },
  credentialTitle: {
    fontSize: 15.5,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 3,
  },
  credentialMetaRight: {
    alignItems: "flex-end",
  },
  credentialMetaValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 2,
  },
  credentialQrCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  credentialQrCtaBtnDark: {
    backgroundColor: "#38BDF8",
  },
  credentialQrCtaText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F4C64",
  },
  credentialQrCtaTextDark: {
    color: "#0B132B",
  },

  /* Group 1 (Unverified): Compact Verification Action Card */
  verifyActionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  verifyActionCardDark: {
    backgroundColor: "#1C2541",
    borderColor: "#2D3B5E",
  },
  verifyActionHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  verifyActionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EBF5FB",
    alignItems: "center",
    justifyContent: "center",
  },
  verifyActionIconBoxDark: {
    backgroundColor: "#0F2942",
  },
  verifyActionTextCol: {
    flex: 1,
  },
  verifyActionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  verifyActionTitleDark: {
    color: "#F8FAFC",
  },
  verifyActionSub: {
    fontSize: 12.5,
    color: "#64748B",
    marginTop: 3,
    lineHeight: 18,
  },
  verifyActionSubDark: {
    color: "#94A3B8",
  },
  verifyActionCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#176B87",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  verifyActionCtaBtnDark: {
    backgroundColor: "#0284C7",
  },
  verifyActionCtaText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  verifyPerksLine: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#64748B",
    textAlign: "center",
  },
  verifyPerksLineDark: {
    color: "#94A3B8",
  },

  /* Group 2 & 3: Minimalist Grouped Dossier Cards */
  dossierCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  dossierCardDark: {
    backgroundColor: "#1C2541",
    borderColor: "#2D3B5E",
  },
  dossierSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    paddingTop: 10,
    paddingBottom: 4,
  },
  dossierSectionLabelDark: {
    color: "#94A3B8",
  },
  dossierRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    gap: 12,
  },
  dossierRowTopAligned: {
    alignItems: "flex-start",
  },
  dossierRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  dossierRowDividerDark: {
    borderBottomColor: "#2D3B5E",
  },
  dossierRowIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  dossierRowIconBoxDark: {
    backgroundColor: "#0F2942",
  },
  dossierRowContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  dossierRowContentStacked: {
    flex: 1,
    gap: 3,
  },
  dossierRowLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#64748B",
  },
  dossierRowLabelDark: {
    color: "#94A3B8",
  },
  dossierRowValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
    textAlign: "right",
  },
  dossierRowValueDark: {
    color: "#F8FAFC",
  },
  dossierRowValueStacked: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
    lineHeight: 20,
  },
  dossierActionLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
  },
  dossierActionLabelDark: {
    color: "#F8FAFC",
  },
  dossierActionRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dossierActionHint: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#176B87",
  },
  dossierActionHintDark: {
    color: "#38BDF8",
  },
});
