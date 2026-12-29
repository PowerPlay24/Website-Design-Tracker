import { NextResponse } from "next/server";
import { z } from "zod";
import { TaskStatus } from "@/generated/prisma/client";
import { isAssignedStaf, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isValidHttpUrl, TASK_DETAIL_INCLUDE } from "@/lib/task-queries";

const updateLinkSchema = z.object({
  linkDesign: z
    .string({ error: "Link desain wajib diisi" })
    .trim()
    .min(1, "Link desain wajib diisi")
    .max(2048, "Link desain terlalu panjang")
    .refine(
      isValidHttpUrl,
      "Link desain harus berupa URL http:// atau https:// yang valid"
    ),
});

const LINK_EDITABLE_STATUSES = new Set<TaskStatus>([
  TaskStatus.ASSIGNED,
  TaskStatus.ON_PROGRESS,
]);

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
    select: { id: true, status: true, assigneeId: true },
  });

  if (!existingTask) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan" },
      { status: 404 }
    );
  }

  if (!isAssignedStaf(user, existingTask)) {
    return NextResponse.json(
      { error: "Hanya STAF yang ditugaskan yang dapat mengubah link desain" },
      { status: 403 }
    );
  }

  if (!LINK_EDITABLE_STATUSES.has(existingTask.status)) {
    return NextResponse.json(
      {
        error:
          "Link desain hanya dapat diubah saat status tugas ASSIGNED atau ON_PROGRESS",
      },
      { status: 409 }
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

  const parsed = updateLinkSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const task = await prisma.task.update({
    where: { id: existingTask.id },
    data: { linkDesign: parsed.data.linkDesign },
    include: TASK_DETAIL_INCLUDE,
  });

  return NextResponse.json({ task }, { status: 200 });
}
