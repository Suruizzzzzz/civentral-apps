import { useState } from 'react';
import { Alert, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  buildLocalAvatarSvgDataUri,
  generateCitizenCardHtml,
} from '@/src/utils/citizenCardHtmlTemplate';
import { CitizenCategory } from '../verification/types';

export interface UseCitizenCardExportParams {
  effectiveCitizenId: string;
  fullName: string;
  birth_date?: string | null;
  sex?: string | null;
  civil_status?: string | null;
  blood_type?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
  valid_until?: string | null;
  street_address?: string | null;
  barangay?: string | null;
  district?: string | null;
  emergency_contact?: string | null;
  photo_1x1_url?: string | null;
  signature_photo_url?: string | null;
  effectiveQrToken: string;
  classification: CitizenCategory;
  onPrint?: () => void;
  onShare?: () => void;
}

export function useCitizenCardExport({
  effectiveCitizenId,
  fullName,
  birth_date,
  sex,
  civil_status,
  blood_type,
  reviewed_at,
  submitted_at,
  valid_until,
  street_address,
  barangay,
  district,
  emergency_contact,
  photo_1x1_url,
  signature_photo_url,
  effectiveQrToken,
  classification,
  onPrint,
  onShare,
}: UseCitizenCardExportParams) {
  const [isPrinting, setIsPrinting] = useState(false);

  const getBase64Logo = async (): Promise<string> => {
    try {
      const asset = Asset.fromModule(require('@/assets/images/logo.png'));
      if (!asset.localUri) {
        await asset.downloadAsync();
      }
      const uri = asset.localUri || asset.uri;
      if (uri && /^file:\/\//i.test(uri)) {
        const logoFile = new File(uri);
        const base64 = logoFile.exists ? await logoFile.base64() : '';
        if (base64) {
          return `data:image/png;base64,${base64}`;
        }
      }
    } catch (err) {
      console.warn('Failed to load local logo as base64 for print:', err);
    }
    return buildLocalAvatarSvgDataUri('CV', 64);
  };

  const generateCardHtml = (logoDataUri?: string): string => {
    return generateCitizenCardHtml({
      logoDataUri,
      effectiveCitizenId,
      fullName,
      birth_date,
      sex,
      civil_status,
      blood_type,
      reviewed_at,
      submitted_at,
      valid_until,
      street_address,
      barangay,
      district,
      emergency_contact,
      photo_1x1_url,
      signature_photo_url,
      effectiveQrToken,
      classification,
    });
  };

  const handlePrintCard = async () => {
    if (onPrint) {
      onPrint();
      return;
    }
    try {
      setIsPrinting(true);
      const logoUri = await getBase64Logo();
      const html = generateCardHtml(logoUri);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.print) {
        window.print();
        return;
      }
      await Print.printAsync({ html });
    } catch (err: any) {
      console.warn('Print error:', err);
      Alert.alert('Print Error', 'Could not open native print dialog. Please try again.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleSharePdf = async () => {
    if (onShare) {
      onShare();
      return;
    }
    try {
      setIsPrinting(true);
      const logoUri = await getBase64Logo();
      const html = generateCardHtml(logoUri);
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          UTI: '.pdf',
          mimeType: 'application/pdf',
          dialogTitle: `Civentral_Citizen_Card_${effectiveCitizenId}.pdf`,
        });
      } else {
        Alert.alert('PDF Created', `Saved to temporary storage:\n${uri}`);
      }
    } catch (err: any) {
      console.warn('Share PDF error:', err);
      Alert.alert('PDF Export Error', 'Could not generate or share PDF document.');
    } finally {
      setIsPrinting(false);
    }
  };

  return {
    isPrinting,
    handlePrintCard,
    handleSharePdf,
  };
}
