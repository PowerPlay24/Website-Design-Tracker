import { NextResponse } from "next/server";
import { z } from "zod";
import { LogAction, Role, TaskStatus } from "@/generated/prisma/client";
import { isTaskPemesan, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ConflictError, TASK_DETAIL_INCLUDE } from "@/lib/task-queries";

const decisionSchema = z
  .object({
    decision: z.enum(["APPROVE", "REVISE"], {
      error: "Keputusan harus bernilai APPROVE atau REVISE",
    }),
    note: z
      .string()
      .trim()
      .max(2000, "Catatan maksimal 2000 karakter")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === "REVISE" && (!data.note || data.note.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "Catatan alasan revisi wajib diisi saat memilih REVISE",
      });
    }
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
      adminApproved: true,
      pemesanApproved: true,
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
          "Hanya ADMIN atau PEMESAN pemilik tugas yang dapat memberikan keputusan",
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

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (existingTask.status !== TaskStatus.REVIEWED) {
    return NextResponse.json(
      {
        error:
          "Keputusan APPROVE atau REVISE hanya dapat diberikan saat status tugas REVIEWED",
      },
      { status: 409 }
    );
  }

  const { decision, note } = parsed.data;

  if (
    decision === "APPROVE" &&
    ((isAdmin && existingTask.adminApproved) ||
      (isOwnerPemesan && existingTask.pemesanApproved))
  ) {
    return NextResponse.json(
      { error: "Anda sudah memberikan persetujuan pada putaran ini" },
      { status: 409 }
    );
  }

  const finalNote =
    note && note.length > 0 ? note : "Disetujui.";

  try {
    const result = await prisma.$transaction(async (tx) => {
      if (decision === "REVISE") {
        const current = await tx.task.findUnique({
          where: { id: existingTask.id },
          select: { status: true, currentRound: true },
        });

        if (!current || current.status !== TaskStatus.REVIEWED) {
          throw new ConflictError(
            "Keputusan revisi tidak dapat diproses karena status tugas sudah berubah"
          );
        }

        const updated = await tx.task.updateMany({
          where: {
            id: existingTask.id,
            status: TaskStatus.REVIEWED,
            currentRound: current.currentRound,
          },
          data: {
            status: TaskStatus.ON_PROGRESS,
            adminReviewed: false,
            pemesanReviewed: false,
            adminApproved: false,
            pemesanApproved: false,
            currentRound: { increment: 1 },
          },
        });

        if (updated.count === 0) {
          throw new ConflictError(
            "Keputusan revisi tidak dapat diproses karena status tugas sudah berubah"
          );
        }

        const log = await tx.taskLog.create({
          data: {
            taskId: existingTask.id,
            userId: user.id,
            round: current.currentRound,
            action: LogAction.REVISE,
            note: finalNote,
          },
        });

        const task = await tx.task.findUniqueOrThrow({
          where: { id: existingTask.id },
          include: TASK_DETAIL_INCLUDE,
        });

        return { task, log };
      }

      // decision === "APPROVE"
      const updated = await tx.task.updateMany({
        where: isAdmin
          ? {
              id: existingTask.id,
              status: TaskStatus.REVIEWED,
              adminApproved: false,
            }
          : {
              id: existingTask.id,
              status: TaskStatus.REVIEWED,
              pemesanApproved: false,
            },
        data: isAdmin ? { adminApproved: true } : { pemesanApproved: true },
      });

      if (updated.count === 0) {
        throw new ConflictError(
          "Persetujuan tidak dapat diproses karena status berubah atau Anda sudah menyetujui di putaran ini"
        );
      }

      const fresh = await tx.task.findUniqueOrThrow({
        where: { id: existingTask.id },
        select: {
          currentRound: true,
          adminApproved: true,
          pemesanApproved: true,
        },
      });

      const log = await tx.taskLog.create({
        data: {
          taskId: existingTask.id,
          userId: user.id,
          round: fresh.currentRound,
          action: LogAction.APPROVE,
          note: finalNote,
        },
      });

      if (fresh.adminApproved && fresh.pemesanApproved) {
        await tx.task.update({
          where: { id: existingTask.id },
          data: { status: TaskStatus.COMPLETED },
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
