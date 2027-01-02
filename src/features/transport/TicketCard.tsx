import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/src/context/ThemeContext';
import type { DriverTicketSummary } from './types';
import { formatDate, formatMoney, StatusBadge, SurfaceCard } from './transportUi';

export function TicketCard({
  ticket,
  onPress,
}: {
  ticket: DriverTicketSummary;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
      <SurfaceCard>
        <View style={styles.topRow}>
          <Text style={[styles.ticketNum, { color: palette.accent }]}>
            {ticket.ticketNumber}
          </Text>
          <StatusBadge status={ticket.status} />
        </View>
        <Text style={[styles.title, { color: palette.text }]}>{ticket.violationName}</Text>
        <Text style={[styles.meta, { color: palette.textSecondary }]}>
          Plate {ticket.plateNumber || 'Not recorded'} · {formatDate(ticket.occurredAt, true)}
        </Text>
        <View style={[styles.bottomRow, { borderTopColor: palette.divider }]}>
          <Text style={[styles.amount, { color: palette.text }]}>
            {formatMoney(ticket.penaltyAmount)}
          </Text>
          <View style={styles.linkRow}>
            <Text style={[styles.linkText, { color: palette.accent }]}>View Details</Text>
            <ChevronRight size={15} color={palette.accent} />
          </View>
        </View>
      </SurfaceCard>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ticketNum: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 14, fontWeight: '700' },
  meta: { fontSize: 12 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  amount: { fontSize: 15, fontWeight: '800' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  linkText: { fontSize: 12, fontWeight: '700' },
});
