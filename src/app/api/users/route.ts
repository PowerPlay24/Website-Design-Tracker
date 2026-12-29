import { NextResponse } from "next/server";
import { z } from "zod";
import { Role } from "@/generated/prisma/client";
import { requireAuth, requireRole, SAFE_USER_SELECT } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const roleQuerySchema = z.enum([Role.ADMIN, Role.STAF, Role.PEMESAN], {
  error: "Parameter role harus salah satu dari ADMIN, STAF, atau PEMESAN",
});

export async function GET(request: Request): Promise<NextResponse> {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) {
    return errorResponse;
  }

  const roleError = requireRole(user, [Role.ADMIN]);
  if (roleError) {
    return roleError;
  }

  const { searchParams } = new URL(request.url);
  const roleParam = searchParams.get("role");

  let roleFilter: Role | undefined;
  if (roleParam !== null) {
    const parsed = roleQuerySchema.safeParse(roleParam);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Parameter role tidak valid";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    roleFilter = parsed.data;
  }

  const users = await prisma.user.findMany({
    where: roleFilter ? { role: roleFilter } : undefined,
    select: SAFE_USER_SELECT,
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ users }, { status: 200 });
}
