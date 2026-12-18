import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { isAllowedAdminEmail } from "@/lib/admin-api-auth";

export async function requireReservationAdmin(request: NextRequest) {
  const auth = getAdminAuth();
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : request.cookies.get("authToken")?.value;

  if (!auth) {
    return NextResponse.json({ error: "Autenticação administrativa indisponível." }, { status: 503 });
  }
  if (!token) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }

  try {
    const identity = authorization.startsWith("Bearer ")
      ? await auth.verifyIdToken(token, true)
      : await auth.verifySessionCookie(token, true);
    if (!isAllowedAdminEmail(identity.email)) {
      return NextResponse.json({ error: "Acesso administrativo negado." }, { status: 403 });
    }
    return null;
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
    if (code.startsWith("auth/")) {
      return NextResponse.json({ error: "Sessão expirada. Entre novamente." }, { status: 401 });
    }
    console.error("[reservas/auth] Unable to verify admin token:", error);
    return NextResponse.json({ error: "Não foi possível verificar a sessão administrativa." }, { status: 503 });
  }
}
