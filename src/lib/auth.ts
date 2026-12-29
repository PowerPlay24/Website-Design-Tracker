import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

const BCRYPT_COST = 10;

export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  discordUserId: true,
  createdAt: true,
} as const;

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  discordUserId: string | null;
  createdAt: Date;
}

export interface TaskOwnershipTarget {
  pemesanId: string;
  assigneeId: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: SAFE_USER_SELECT,
  });

  return user;
}

export async function requireAuth(): Promise<
  { user: SafeUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Anda harus login terlebih dahulu" },
        { status: 401 }
      ),
    };
  }

  return { user, errorResponse: null };
}

export function requireRole(
  user: Pick<SafeUser, "role">,
  allowedRoles: readonly Role[]
): NextResponse | null {
  if (!allowedRoles.includes(user.role)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin untuk mengakses resource ini" },
      { status: 403 }
    );
  }

  return null;
}

export function isAssignedStaf(
  user: Pick<SafeUser, "id" | "role">,
  task: Pick<TaskOwnershipTarget, "assigneeId">
): boolean {
  return user.role === "STAF" && task.assigneeId === user.id;
}

export function isTaskPemesan(
  user: Pick<SafeUser, "id" | "role">,
  task: Pick<TaskOwnershipTarget, "pemesanId">
): boolean {
  return user.role === "PEMESAN" && task.pemesanId === user.id;
}

export function canViewTask(
  user: Pick<SafeUser, "id" | "role">,
  task: TaskOwnershipTarget
): boolean {
  if (user.role === "ADMIN") {
    return true;
  }
  return isAssignedStaf(user, task) || isTaskPemesan(user, task);
}
