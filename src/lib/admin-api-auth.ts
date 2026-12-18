import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";

export interface AdminIdentity {
  email: string;
}

function getAllowedAdminEmails(): Set<string> {
  const envEmails = process.env.ADMIN_EMAILS || "";
  const emailList = envEmails
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return new Set(emailList);
}

export { getAllowedAdminEmails };

export function isAllowedAdminEmail(email: string | undefined): email is string {
  return Boolean(email && getAllowedAdminEmails().has(email.trim().toLowerCase()));
}

export function isAdminAllowlistConfigured(): boolean {
  return getAllowedAdminEmails().size > 0;
}

export async function requireAdminSession(
  request: NextRequest,
): Promise<AdminIdentity | NextResponse> {
  const auth = getAdminAuth();
  const allowedEmails = getAllowedAdminEmails();

  if (!auth || allowedEmails.size === 0) {
    return NextResponse.json(
      { error: "A autenticação administrativa não está configurada." },
      { status: 503 },
    );
  }

  const sessionCookie = request.cookies.get("authToken")?.value;
  const authorization = request.headers.get("authorization") || "";
  const bearerToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  const token = bearerToken || sessionCookie;
  if (!token) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  try {
    const decoded = bearerToken
      ? await auth.verifyIdToken(token, true)
      : await auth.verifySessionCookie(token, true);
    const email = decoded.email?.trim().toLowerCase();
    if (!email || !allowedEmails.has(email)) {
      return NextResponse.json({ error: "Acesso administrativo negado." }, { status: 403 });
    }

    return { email };
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
    if (code.startsWith("auth/")) {
      return NextResponse.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 });
    }

    console.error("Unable to verify admin session:", error);
    return NextResponse.json({ error: "Não foi possível verificar a sessão administrativa." }, { status: 503 });
  }
}
