import React from "react";
import { Text, View } from "react-native";
import { Badge } from "@/src/components/ui/Badge";
import { elevatedCard } from "@/src/styles";
import { styles } from "../styles/CitizenScholarshipDetail.styles";
import { useEducationTheme } from "../../styles/common.styles";
import { BadgeConfig } from "./detailHelpers";

export interface HeaderContextCardProps {
  activeRecordType: "Application" | "Grant" | "Renewal";
  recordBadgeConfig: BadgeConfig;
  programName?: string;
  headerSubtitle: string;
  recordReference: string;
  recordPeriod: string;
  isDarkMode: boolean;
}

export function HeaderContextCard({
  activeRecordType,
  recordBadgeConfig,
  programName,
  headerSubtitle,
  recordReference,
  recordPeriod,
  isDarkMode: propDark,
}: HeaderContextCardProps) {
  const { isDarkMode: themeDark, isNeutralDark, palette, card, elevated } =
    useEducationTheme();
  const isDarkMode = propDark ?? themeDark;

  return (
    <View
      style={[
        elevatedCard,
        styles.headerCard,
        isDarkMode && card,
      ]}
    >
      <View style={styles.headerTopRow}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: isNeutralDark ? palette.accent : isDarkMode ? "#C084FC" : "#7E22CE",
          }}
        >
          {activeRecordType.toUpperCase()} RECORD
        </Text>
        <Badge
          label={recordBadgeConfig.label}
          variant={recordBadgeConfig.variant}
        />
      </View>

      <Text
        style={[styles.headerTitle, isDarkMode && { color: palette.text }]}
      >
        {programName || "Academic Scholarship Program"}
      </Text>
      <Text
        style={[styles.headerSub, isDarkMode && { color: palette.textSecondary }]}
      >
        {headerSubtitle}
      </Text>

      <View
        style={[
          styles.headerMetaRow,
          isDarkMode && (isNeutralDark ? elevated : { backgroundColor: "#111827" }),
        ]}
      >
        <View style={styles.headerMetaCol}>
          <Text style={styles.headerMetaLabel}>
            {activeRecordType === "Grant"
              ? "Grant Reference"
              : activeRecordType === "Renewal"
                ? "Renewal Reference"
                : "Scholar / App ID"}
          </Text>
          <Text style={styles.headerMetaCode}>{recordReference}</Text>
        </View>

        <View style={styles.headerMetaCol}>
          <Text style={styles.headerMetaLabel}>Academic Period</Text>
          <Text
            style={[
              styles.headerMetaVal,
              isDarkMode && { color: "#F8FAFC" },
            ]}
          >
            {recordPeriod}
          </Text>
        </View>
      </View>
    </View>
  );
}
