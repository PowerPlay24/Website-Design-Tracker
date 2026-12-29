import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Anda harus login terlebih dahulu" },
      { status: 401 }
    );
  }

  return NextResponse.json({ user }, { status: 200 });
}
