export type StatusKey =
  | "WAITING_FOR_ASSIGNEE"
  | "ASSIGNED"
  | "ON_PROGRESS"
  | "WAITING_FOR_REVIEW"
  | "REVIEWED"
  | "COMPLETED";

export interface StatusMeta {
  key: StatusKey;
  label: string;
  step: number;
  isDark: boolean;
  pillClass: string;
  accentClass: string;
}

export const STATUS_LIST: StatusMeta[] = [
  {
    key: "WAITING_FOR_ASSIGNEE",
    label: "Waiting for Assignee",
    step: 1,
    isDark: false,
    pillClass: "statusWaitingForAssignee",
    accentClass: "accentWaitingForAssignee",
  },
  {
    key: "ASSIGNED",
    label: "Assigned",
    step: 2,
    isDark: false,
    pillClass: "statusAssigned",
    accentClass: "accentAssigned",
  },
  {
    key: "ON_PROGRESS",
    label: "On Progress",
    step: 3,
    isDark: false,
    pillClass: "statusOnProgress",
    accentClass: "accentOnProgress",
  },
  {
    key: "WAITING_FOR_REVIEW",
    label: "Waiting for Review",
    step: 4,
    isDark: true,
    pillClass: "statusWaitingForReview",
    accentClass: "accentWaitingForReview",
  },
  {
    key: "REVIEWED",
    label: "Reviewed",
    step: 5,
    isDark: true,
    pillClass: "statusReviewed",
    accentClass: "accentReviewed",
  },
  {
    key: "COMPLETED",
    label: "Completed",
    step: 6,
    isDark: true,
    pillClass: "statusCompleted",
    accentClass: "accentCompleted",
  },
];

const STATUS_MAP = new Map<string, StatusMeta>(
  STATUS_LIST.map((item) => [item.key, item])
);

export function getStatusMeta(status: string): StatusMeta {
  return STATUS_MAP.get(status) ?? STATUS_LIST[0];
}

export function formatRoleLabel(role: string): string {
  if (role === "ADMIN") return "Admin";
  if (role === "STAF") return "Staff";
  if (role === "PEMESAN") return "Pemesan";
  return role;
}

export function formatDeadline(value: string | Date): {
  date: string;
  time: string;
} {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return { date: "-", time: "" };
  }
  const date = d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = d
    .toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(".", ":");

  return { date: `${date},`, time };
}