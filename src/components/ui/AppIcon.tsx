import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  Award,
  BadgeCheck,
  Banknote,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleUser,
  CircleX,
  Clock,
  CreditCard,
  Eye,
  File,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FileUp,
  FileVideo,
  GraduationCap,
  HeartHandshake,
  Home,
  IdCard,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Lock,
  Megaphone,
  Pencil,
  Phone,
  PhoneCall,
  QrCode,
  RefreshCw,
  ScanQrCode,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  TriangleAlert,
  User,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react-native';

export const APP_ICON_MAP = {
  award: Award,
  'badge-check': BadgeCheck,
  banknote: Banknote,
  'bar-chart-3': BarChart3,
  'book-open': BookOpen,
  briefcase: Briefcase,
  'building-2': Building2,
  car: Car,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  circle: Circle,
  'circle-alert': CircleAlert,
  'circle-check': CircleCheck,
  'circle-help': CircleHelp,
  'circle-user': CircleUser,
  'circle-x': CircleX,
  clock: Clock,
  'credit-card': CreditCard,
  eye: Eye,
  file: File,
  'file-plus': FilePlus,
  'file-spreadsheet': FileSpreadsheet,
  'file-text': FileText,
  'file-up': FileUp,
  'file-video': FileVideo,
  'graduation-cap': GraduationCap,
  'heart-handshake': HeartHandshake,
  home: Home,
  'id-card': IdCard,
  image: ImageIcon,
  info: Info,
  'layout-grid': LayoutGrid,
  lock: Lock,
  megaphone: Megaphone,
  pencil: Pencil,
  phone: Phone,
  'phone-call': PhoneCall,
  'qr-code': QrCode,
  'refresh-cw': RefreshCw,
  'scan-qr-code': ScanQrCode,
  search: Search,
  shield: Shield,
  'shield-alert': ShieldAlert,
  'shield-check': ShieldCheck,
  sparkles: Sparkles,
  star: Star,
  stethoscope: Stethoscope,
  'triangle-alert': TriangleAlert,
  user: User,
  users: Users,
  wallet: Wallet,
  wrench: Wrench,
  x: X,
} as const satisfies Record<string, LucideIcon>;

export type AppIconName = keyof typeof APP_ICON_MAP;

export interface AppIconProps {
  name: AppIconName | (string & {});
  size?: number;
  color: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
}

export function AppIcon({
  name,
  size = 24,
  color,
  strokeWidth = 2,
  style,
}: AppIconProps) {
  const IconComponent =
    (APP_ICON_MAP as Record<string, LucideIcon>)[name] ?? CircleHelp;

  return (
    <IconComponent
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      style={style}
    />
  );
}
