import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { isAllowedAdminEmail, isAdminAllowlistConfigured } from "@/lib/admin-api-auth";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Dados de autenticação inválidos." }, { status: 400 });
    }
    const idToken = "idToken" in body ? body.idToken : undefined;

    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json(
        { error: "Token de autenticação inválido." },
        { status: 400 }
      );
    }

    const auth = getAdminAuth();
    if (!auth || !isAdminAllowlistConfigured()) {
      return NextResponse.json(
        { error: "A autenticação administrativa não está configurada." },
        { status: 503 },
      );
    }

    const identity = await auth.verifyIdToken(idToken, true);
    const email = identity.email?.trim().toLowerCase();
    if (!isAllowedAdminEmail(email)) {
      return NextResponse.json(
        { error: "Este usuário não pode acessar o painel." },
        { status: 403 },
      );
    }

    const expiresIn = 5 * 24 * 60 * 60 * 1000;
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn });
    const response = NextResponse.json({ email });

    response.cookies.set("authToken", sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: expiresIn / 1000,
    });

    return response;
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
    if (code.startsWith("auth/")) {
      return NextResponse.json(
        { error: "Token inválido ou sessão expirada." },
        { status: 401 },
      );
    }
    console.error("[auth/login] Failed to create admin session:", error);
    return NextResponse.json(
      { error: "Não foi possível criar a sessão administrativa." },
      { status: 500 }
    );
  }
}
