import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  PrismaClient,
  Role,
  TaskStatus,
} from "../src/generated/prisma/client";

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "DemoPass123!";
const DEMO_TASK_ID = "seed-demo-task-001";

async function main() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DIRECT_URL or DATABASE_URL environment variable must be set to run seed."
    );
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const admin = await prisma.user.upsert({
      where: { email: "admin@exercise.demo" },
      update: {
        name: "Demo Admin",
        role: Role.ADMIN,
        passwordHash,
      },
      create: {
        name: "Demo Admin",
        email: "admin@exercise.demo",
        role: Role.ADMIN,
        passwordHash,
      },
    });

    const staf = await prisma.user.upsert({
      where: { email: "staf@exercise.demo" },
      update: {
        name: "Demo Staf",
        role: Role.STAF,
        passwordHash,
      },
      create: {
        name: "Demo Staf",
        email: "staf@exercise.demo",
        role: Role.STAF,
        passwordHash,
      },
    });

    const pemesan = await prisma.user.upsert({
      where: { email: "client@exercise.demo" },
      update: {
        name: "Demo Pemesan",
        role: Role.PEMESAN,
        passwordHash,
      },
      create: {
        name: "Demo Pemesan",
        email: "client@exercise.demo",
        role: Role.PEMESAN,
        passwordHash,
      },
    });

    const demoDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const demoTask = await prisma.task.upsert({
      where: { id: DEMO_TASK_ID },
      update: {
        title: "Desain Banner Campaign Q1",
        brief:
          "Buatkan banner utama ukuran 1920x1080 dan versi Instagram Feed 1080x1350 dengan warna brand utama.",
        deadline: demoDeadline,
        status: TaskStatus.WAITING_FOR_ASSIGNEE,
        assignerId: admin.id,
        pemesanId: pemesan.id,
        assigneeId: null,
        currentRound: 1,
        adminReviewed: false,
        pemesanReviewed: false,
        adminApproved: false,
        pemesanApproved: false,
      },
      create: {
        id: DEMO_TASK_ID,
        title: "Desain Banner Campaign Q1",
        brief:
          "Buatkan banner utama ukuran 1920x1080 dan versi Instagram Feed 1080x1350 dengan warna brand utama.",
        deadline: demoDeadline,
        status: TaskStatus.WAITING_FOR_ASSIGNEE,
        assignerId: admin.id,
        pemesanId: pemesan.id,
        assigneeId: null,
        currentRound: 1,
      },
    });

    console.log("Seed completed successfully:");
    console.log(`- ADMIN   : ${admin.email} (id: ${admin.id})`);
    console.log(`- STAF    : ${staf.email} (id: ${staf.id})`);
    console.log(`- PEMESAN : ${pemesan.email} (id: ${pemesan.id})`);
    console.log(`- Demo password (local/testing only): ${DEMO_PASSWORD}`);
    console.log(`- Task    : ${demoTask.title} [${demoTask.status}] (id: ${demoTask.id})`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
