import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
  },
  modalContainer: {
    height: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 16,
  },
  modalContainerFullscreen: {
    height: '100%',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  sheetHandleRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  sheetHandleDark: {
    backgroundColor: '#334155',
  },
  darkBg: {
    backgroundColor: '#0F172A',
  },
  lightBg: {
    backgroundColor: '#FFFFFF',
  },
  darkBorder: {
    borderBottomColor: '#1E293B',
  },
  lightBorder: {
    borderBottomColor: '#E2E8F0',
  },
  darkText: {
    color: '#F8FAFC',
  },
  lightText: {
    color: '#0F172A',
  },
  darkMutedText: {
    color: '#94A3B8',
  },
  lightMutedText: {
    color: '#64748B',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerInfoCol: {
    flex: 1,
  },
  documentTitle: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  referenceMetaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 5,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pillNeutralLight: {
    backgroundColor: '#F1F5F9',
  },
  pillNeutralDark: {
    backgroundColor: '#1E293B',
  },
  pillTextNeutralLight: {
    color: '#475569',
  },
  pillTextNeutralDark: {
    color: '#94A3B8',
  },
  pillSuccessLight: {
    backgroundColor: '#ECFDF5',
  },
  pillSuccessDark: {
    backgroundColor: '#064E3B',
  },
  pillTextSuccessLight: {
    color: '#047857',
  },
  pillTextSuccessDark: {
    color: '#6EE7B7',
  },
  pillCountLight: {
    backgroundColor: '#EFF6FF',
  },
  pillCountDark: {
    backgroundColor: '#172554',
  },
  pillTextCountLight: {
    color: '#1E3A8A',
  },
  pillTextCountDark: {
    color: '#BFDBFE',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  closeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  closeCircleBtnLight: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  closeCircleBtnDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  viewportContainer: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    position: 'relative',
  },
  viewportContainerDark: {
    backgroundColor: '#0F172A',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  viewerToolbarBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  viewerToolbarBarDark: {
    backgroundColor: '#0F172A',
    borderTopColor: '#1E293B',
  },
  zoomHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
  },
  zoomHintPillDark: {
    backgroundColor: '#1E293B',
  },
  zoomHintText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  zoomHintTextDark: {
    color: '#94A3B8',
  },
  fullscreenToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  fullscreenToggleText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  fullscreenToggleTextDark: {
    color: '#BFDBFE',
  },
  imageScroll: {
    flex: 1,
  },
  imageContentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  fullImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  errorBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 6,
  },
  errorSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  errorDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },
  errorDownloadBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  footerContainer: {
    paddingHorizontal: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'transparent',
  },
  footerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  shareOutlineBtn: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareOutlineBtnLight: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  shareOutlineBtnDark: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },
  shareOutlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  shareOutlineBtnTextLight: {
    color: '#1E3A8A',
  },
  shareOutlineBtnTextDark: {
    color: '#BFDBFE',
  },
  darkFooterBg: {
    backgroundColor: '#0F172A',
    borderTopColor: '#1E293B',
  },
  lightFooterBg: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E2E8F0',
  },
  fullDownloadBtn: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    gap: 8,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  fullDownloadBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default styles;
