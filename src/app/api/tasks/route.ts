import { NextResponse } from "next/server";
import { z } from "zod";
import { type Prisma, Role, TaskStatus } from "@/generated/prisma/client";
import { requireAuth, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TASK_LIST_INCLUDE } from "@/lib/task-queries";

const taskStatusSchema = z.enum(
  [
    TaskStatus.WAITING_FOR_ASSIGNEE,
    TaskStatus.ASSIGNED,
    TaskStatus.ON_PROGRESS,
    TaskStatus.WAITING_FOR_REVIEW,
    TaskStatus.REVIEWED,
    TaskStatus.COMPLETED,
  ],
  {
    error: "Parameter status tidak valid",
  }
);

const createTaskSchema = z.object({
  title: z
    .string({ error: "Judul tugas wajib diisi" })
    .trim()
    .min(3, "Judul tugas minimal 3 karakter")
    .max(200, "Judul tugas maksimal 200 karakter"),
  brief: z
    .string({ error: "Brief tugas wajib diisi" })
    .trim()
    .min(5, "Brief tugas minimal 5 karakter")
    .max(5000, "Brief tugas maksimal 5000 karakter"),
  deadline: z
    .string({ error: "Deadline wajib diisi" })
    .trim()
    .min(1, "Deadline wajib diisi")
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Format deadline harus tanggal/ISO datetime yang valid"
    ),
  pemesanId: z
    .string()
    .trim()
    .min(1, "pemesanId tidak valid")
    .optional(),
});

export async function GET(request: Request): Promise<NextResponse> {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) {
    return errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const assigneeIdParam = searchParams.get("assigneeId")?.trim() ?? "";
  const searchParam = searchParams.get("search")?.trim() ?? "";

  let statusFilter: TaskStatus | undefined;
  if (statusParam !== null && statusParam !== "") {
    const parsedStatus = taskStatusSchema.safeParse(statusParam);
    if (!parsedStatus.success) {
      const message =
        parsedStatus.error.issues[0]?.message ?? "Parameter status tidak valid";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    statusFilter = parsedStatus.data;
  }

  const andConditions: Prisma.TaskWhereInput[] = [];

  // Enforce server-side visibility inside AND so client query params can never bypass RBAC
  if (user.role === Role.STAF) {
    andConditions.push({ assigneeId: user.id });
  } else if (user.role === Role.PEMESAN) {
    andConditions.push({ pemesanId: user.id });
  }

  if (statusFilter) {
    andConditions.push({ status: statusFilter });
  }

  if (assigneeIdParam) {
    andConditions.push({ assigneeId: assigneeIdParam });
  }

  if (searchParam) {
    andConditions.push({
      OR: [
        { title: { contains: searchParam, mode: "insensitive" } },
        { brief: { contains: searchParam, mode: "insensitive" } },
      ],
    });
  }

  const tasks = await prisma.task.findMany({
    where: andConditions.length > 0 ? { AND: andConditions } : undefined,
    include: TASK_LIST_INCLUDE,
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ tasks }, { status: 200 });
}

export async function POST(request: Request): Promise<NextResponse> {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) {
    return errorResponse;
  }

  const roleError = requireRole(user, [Role.ADMIN, Role.PEMESAN]);
  if (roleError) {
    return roleError;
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

  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Input tidak valid";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { title, brief, deadline, pemesanId } = parsed.data;

  let resolvedPemesanId: string;
  if (user.role === Role.PEMESAN) {
    // Always enforce self as pemesan; ignore client-provided pemesanId
    resolvedPemesanId = user.id;
  } else {
    if (!pemesanId) {
      return NextResponse.json(
        { error: "pemesanId wajib diisi saat ADMIN membuat tugas" },
        { status: 400 }
      );
    }

    const targetPemesan = await prisma.user.findUnique({
      where: { id: pemesanId },
      select: { id: true, role: true },
    });

    if (!targetPemesan) {
      return NextResponse.json(
        { error: "User pemesan tidak ditemukan" },
        { status: 404 }
      );
    }

    if (targetPemesan.role !== Role.PEMESAN) {
      return NextResponse.json(
        { error: "pemesanId harus merujuk ke user dengan role PEMESAN" },
        { status: 400 }
      );
    }

    resolvedPemesanId = targetPemesan.id;
  }

  const task = await prisma.task.create({
    data: {
      title,
      brief,
      deadline: new Date(deadline),
      status: TaskStatus.WAITING_FOR_ASSIGNEE,
      assignerId: user.id,
      pemesanId: resolvedPemesanId,
      assigneeId: null,
      currentRound: 1,
      adminReviewed: false,
      pemesanReviewed: false,
      adminApproved: false,
      pemesanApproved: false,
    },
    include: TASK_LIST_INCLUDE,
  });

  return NextResponse.json({ task }, { status: 201 });
}
