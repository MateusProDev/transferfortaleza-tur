import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-api-auth";

export async function GET(request: NextRequest) {
  const identity = await requireAdminSession(request);
  if (identity instanceof NextResponse) return identity;
  return NextResponse.json({ authenticated: true, email: identity.email });
}
