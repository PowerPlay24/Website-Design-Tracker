import { type Prisma, TaskStatus } from "@/generated/prisma/client";

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const TASK_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
} as const;

export const TASK_LIST_INCLUDE = {
  assigner: { select: TASK_USER_SELECT },
  pemesan: { select: TASK_USER_SELECT },
  assignee: { select: TASK_USER_SELECT },
} as const;

export const TASK_DETAIL_INCLUDE = {
  ...TASK_LIST_INCLUDE,
  logs: {
    orderBy: { createdAt: "desc" as const },
    include: {
      user: { select: TASK_USER_SELECT },
    },
  },
} as const;

export function buildAssignUpdateData(
  currentStatus: TaskStatus,
  assigneeId: string
): Prisma.TaskUncheckedUpdateInput {
  if (currentStatus === TaskStatus.WAITING_FOR_ASSIGNEE) {
    return {
      assigneeId,
      status: TaskStatus.ASSIGNED,
    };
  }

  if (
    currentStatus === TaskStatus.ASSIGNED ||
    currentStatus === TaskStatus.ON_PROGRESS
  ) {
    return {
      assigneeId,
    };
  }

  // asumsi sementara menunggu konfirmasi mentor:
  // reassign saat WAITING_FOR_REVIEW / REVIEWED mengembalikan status ke ASSIGNED & reset 4 flag approval
  return {
    assigneeId,
    status: TaskStatus.ASSIGNED,
    adminReviewed: false,
    pemesanReviewed: false,
    adminApproved: false,
    pemesanApproved: false,
  };
}
