import { NextResponse } from "next/server";
import { z } from "zod";
import { LogAction, Role, TaskStatus } from "@/generated/prisma/client";
import { isTaskPemesan, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ConflictError, TASK_DETAIL_INCLUDE } from "@/lib/task-queries";

const reviewSchema = z.object({
  note: z
    .string({ error: "Catatan review wajib diisi" })
    .trim()
    .min(1, "Catatan review wajib diisi")
    .max(2000, "Catatan review maksimal 2000 karakter"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) {
    return errorResponse;
  }

  const { id } = await context.params;
  if (!id.trim()) {
    return NextResponse.json(
      { error: "ID tugas tidak valid" },
      { status: 400 }
    );
  }

  const existingTask = await prisma.task.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
      pemesanId: true,
      currentRound: true,
      adminReviewed: true,
      pemesanReviewed: true,
    },
  });

  if (!existingTask) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan" },
      { status: 404 }
    );
  }

  const isAdmin = user.role === Role.ADMIN;
  const isOwnerPemesan = isTaskPemesan(user, existingTask);
  if (!isAdmin && !isOwnerPemesan) {
    return NextResponse.json(
      {
        error:
          "Hanya ADMIN atau PEMESAN pemilik tugas yang dapat melakukan review",
      },
      { status: 403 }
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

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (existingTask.status !== TaskStatus.WAITING_FOR_REVIEW) {
    return NextResponse.json(
      {
        error:
          "Review hanya dapat dilakukan saat status tugas WAITING_FOR_REVIEW",
      },
      { status: 409 }
    );
  }

  if (
    (isAdmin && existingTask.adminReviewed) ||
    (isOwnerPemesan && existingTask.pemesanReviewed)
  ) {
    return NextResponse.json(
      { error: "Anda sudah melakukan review pada putaran ini" },
      { status: 409 }
    );
  }

  const { note } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.task.updateMany({
        where: isAdmin
          ? {
              id: existingTask.id,
              status: TaskStatus.WAITING_FOR_REVIEW,
              adminReviewed: false,
            }
          : {
              id: existingTask.id,
              status: TaskStatus.WAITING_FOR_REVIEW,
              pemesanReviewed: false,
            },
        data: isAdmin ? { adminReviewed: true } : { pemesanReviewed: true },
      });

      if (updated.count === 0) {
        throw new ConflictError(
          "Review tidak dapat diproses karena status berubah atau Anda sudah review di putaran ini"
        );
      }

      const fresh = await tx.task.findUniqueOrThrow({
        where: { id: existingTask.id },
        select: {
          currentRound: true,
          adminReviewed: true,
          pemesanReviewed: true,
        },
      });

      const log = await tx.taskLog.create({
        data: {
          taskId: existingTask.id,
          userId: user.id,
          round: fresh.currentRound,
          action: LogAction.REVIEW,
          note,
        },
      });

      if (fresh.adminReviewed && fresh.pemesanReviewed) {
        await tx.task.update({
          where: { id: existingTask.id },
          data: { status: TaskStatus.REVIEWED },
        });
      }

      const task = await tx.task.findUniqueOrThrow({
        where: { id: existingTask.id },
        include: TASK_DETAIL_INCLUDE,
      });

      return { task, log };
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
