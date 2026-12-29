import { NextResponse } from "next/server";
import { z } from "zod";
import { Role, TaskStatus } from "@/generated/prisma/client";
import { requireAuth, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildAssignUpdateData, TASK_LIST_INCLUDE } from "@/lib/task-queries";

const assignTaskSchema = z.object({
  assigneeId: z
    .string({ error: "assigneeId wajib diisi" })
    .trim()
    .min(1, "assigneeId wajib diisi"),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) {
    return errorResponse;
  }

  const roleError = requireRole(user, [Role.ADMIN]);
  if (roleError) {
    return roleError;
  }

  const { id } = await context.params;
  if (!id.trim()) {
    return NextResponse.json(
      { error: "ID tugas tidak valid" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid" },
      { status: 400 }
    );
  }

  const parsed = assignTaskSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { assigneeId } = parsed.data;

  const existingTask = await prisma.task.findUnique({
    where: { id },
    select: { id: true, status: true },
  });

  if (!existingTask) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan" },
      { status: 404 }
    );
  }

  if (existingTask.status === TaskStatus.COMPLETED) {
    return NextResponse.json(
      { error: "Tugas yang sudah selesai tidak dapat di-assign ulang" },
      { status: 409 }
    );
  }

  const targetAssignee = await prisma.user.findUnique({
    where: { id: assigneeId },
    select: { id: true, role: true },
  });

  if (!targetAssignee) {
    return NextResponse.json(
      { error: "User assignee tidak ditemukan" },
      { status: 404 }
    );
  }

  if (targetAssignee.role !== Role.STAF) {
    return NextResponse.json(
      { error: "assigneeId harus merujuk ke user dengan role STAF" },
      { status: 400 }
    );
  }

  const updateData = buildAssignUpdateData(
    existingTask.status,
    targetAssignee.id
  );

  const task = await prisma.task.update({
    where: { id: existingTask.id },
    data: updateData,
    include: TASK_LIST_INCLUDE,
  });

  return NextResponse.json({ task }, { status: 200 });
}
