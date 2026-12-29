import { NextResponse } from "next/server";
import { z } from "zod";
import { TaskStatus } from "@/generated/prisma/client";
import { isAssignedStaf, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidHttpUrl, TASK_DETAIL_INCLUDE } from "@/lib/task-queries";

const updateStatusSchema = z.object({
  status: z.enum([TaskStatus.ON_PROGRESS, TaskStatus.WAITING_FOR_REVIEW], {
    error: "Status target hanya boleh ON_PROGRESS atau WAITING_FOR_REVIEW",
  }),
  linkDesign: z
    .string()
    .trim()
    .max(2048, "Link desain terlalu panjang")
    .optional(),
});

export async function PATCH(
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
    select: { id: true, status: true, assigneeId: true, linkDesign: true },
  });

  if (!existingTask) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan" },
      { status: 404 }
    );
  }

  if (!isAssignedStaf(user, existingTask)) {
    return NextResponse.json(
      { error: "Hanya STAF yang ditugaskan yang dapat mengubah status tugas" },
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

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { status: nextStatus, linkDesign: bodyLinkDesign } = parsed.data;

  if (nextStatus === TaskStatus.ON_PROGRESS) {
    if (existingTask.status !== TaskStatus.ASSIGNED) {
      return NextResponse.json(
        {
          error:
            "Transisi ke ON_PROGRESS hanya diizinkan dari status ASSIGNED",
        },
        { status: 409 }
      );
    }

    const task = await prisma.task.update({
      where: { id: existingTask.id },
      data: { status: TaskStatus.ON_PROGRESS },
      include: TASK_DETAIL_INCLUDE,
    });

    return NextResponse.json({ task }, { status: 200 });
  }

  // nextStatus === TaskStatus.WAITING_FOR_REVIEW
  if (existingTask.status !== TaskStatus.ON_PROGRESS) {
    return NextResponse.json(
      {
        error:
          "Transisi ke WAITING_FOR_REVIEW hanya diizinkan dari status ON_PROGRESS",
      },
      { status: 409 }
    );
  }

  const effectiveLink =
    bodyLinkDesign !== undefined
      ? bodyLinkDesign
      : (existingTask.linkDesign?.trim() ?? "");

  if (!effectiveLink || !isValidHttpUrl(effectiveLink)) {
    return NextResponse.json(
      {
        error:
          "Link desain wajib diisi dengan URL http:// atau https:// yang valid sebelum mengajukan review",
      },
      { status: 400 }
    );
  }

  const task = await prisma.task.update({
    where: { id: existingTask.id },
    data: {
      status: TaskStatus.WAITING_FOR_REVIEW,
      ...(bodyLinkDesign !== undefined ? { linkDesign: effectiveLink } : {}),
    },
    include: TASK_DETAIL_INCLUDE,
  });

  return NextResponse.json({ task }, { status: 200 });
}
