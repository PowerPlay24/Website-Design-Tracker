import { NextResponse } from "next/server";
import { canViewTask, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TASK_DETAIL_INCLUDE } from "@/lib/task-queries";

export async function GET(
  _request: Request,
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

  const task = await prisma.task.findUnique({
    where: { id },
    include: TASK_DETAIL_INCLUDE,
  });

  if (!task) {
    return NextResponse.json(
      { error: "Tugas tidak ditemukan" },
      { status: 404 }
    );
  }

  if (!canViewTask(user, task)) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin untuk melihat tugas ini" },
      { status: 403 }
    );
  }

  return NextResponse.json({ task }, { status: 200 });
}
