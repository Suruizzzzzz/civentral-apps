import { getEducationStatusMeta } from "@/src/utils/statusTheme";

export interface GrantTimelineStep {
  title: string;
  statusLabel: string;
  isCompleted: boolean;
  isCurrent: boolean;
  isWarning?: boolean;
}

export function getGrantTimelineItems(grantStatus?: string): GrantTimelineStep[] {
  const steps = [
    { key: "Started", title: "Application Started" },
    { key: "Submitted", title: "Application Submitted" },
    { key: "For Review", title: "For Review" },
    { key: "Under Review", title: "Under Review" },
    { key: "Approved for Payroll", title: "Approved for Payroll" },
  ];

  if (
    grantStatus === "Completed" ||
    grantStatus === "Released" ||
    grantStatus === "Disbursed" ||
    grantStatus === "Paid"
  ) {
    return steps.map((s) => ({
      title: s.title,
      statusLabel: "Completed",
      isCompleted: true,
      isCurrent: false,
    }));
  }

  if (grantStatus === "For Compliance") {
    return [
      {
        title: "Application Started",
        statusLabel: "Completed",
        isCompleted: true,
        isCurrent: false,
      },
      {
        title: "Application Submitted",
        statusLabel: "Completed",
        isCompleted: true,
        isCurrent: false,
      },
      {
        title: "Review Started",
        statusLabel: "Completed",
        isCompleted: true,
        isCurrent: false,
      },
      {
        title: "For Compliance",
        statusLabel: "Action Required",
        isCompleted: false,
        isCurrent: false,
        isWarning: true,
      },
    ];
  }

  if (grantStatus === "Withdrawn") {
    return steps.map((s) => ({
      title: s.title,
      statusLabel: "Inactive",
      isCompleted: false,
      isCurrent: false,
    }));
  }

  let activeIndex = 0;
  if (grantStatus === "Submitted") activeIndex = 1;
  else if (grantStatus === "For Review") activeIndex = 2;
  else if (grantStatus === "Under Review") activeIndex = 3;
  else if (grantStatus === "Approved for Payroll") activeIndex = 4;

  return steps.map((s, idx) => {
    const isCompleted =
      idx < activeIndex ||
      (grantStatus === "Approved for Payroll" && idx <= activeIndex);
    const isCurrent =
      idx === activeIndex && grantStatus !== "Approved for Payroll";
    let statusLabel = "Pending";
    if (isCompleted) statusLabel = "Completed";
    else if (isCurrent) statusLabel = "In Progress";

    return {
      title: s.title,
      statusLabel,
      isCompleted,
      isCurrent,
    };
  });
}

export function getGrantBadgeConfig(status?: string): {
  label: string;
  variant: "info" | "success" | "warning" | "danger" | "neutral";
} {
  return getEducationStatusMeta(status, { domain: "grant" });
}

