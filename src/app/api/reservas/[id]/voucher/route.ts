import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { createReservationVoucher } from "@/lib/reservas-voucher";
import type { Reserva } from "@/types/reservas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!/^[a-f0-9]{64}$/i.test(params.id)) {
    return NextResponse.json({ error: "Identificador de reserva inválido." }, { status: 400 });
  }
  if (!token || !adminDb) {
    return NextResponse.json({ error: "Não foi possível autorizar o download do voucher." }, { status: token ? 503 : 401 });
  }

  try {
    const snapshot = await adminDb.collection("reservas").doc(params.id).get();
    if (!snapshot.exists) {
      return NextResponse.json({ error: "Reserva não encontrada." }, { status: 404 });
    }
    const storedHash = snapshot.get("voucherTokenHash");
    const providedHash = createHash("sha256").update(token).digest();
    if (typeof storedHash !== "string" || !/^[a-f0-9]{64}$/i.test(storedHash)) {
      return NextResponse.json({ error: "Voucher não disponível." }, { status: 404 });
    }
    const expectedHash = Buffer.from(storedHash, "hex");
    if (expectedHash.length !== providedHash.length || !timingSafeEqual(expectedHash, providedHash)) {
      return NextResponse.json({ error: "Não foi possível autorizar o download do voucher." }, { status: 403 });
    }

    const reservation = { id: snapshot.id, ...snapshot.data() } as Reserva;
    const pdf = await createReservationVoucher(reservation);
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="voucher-RES-${snapshot.id.slice(0, 8).toUpperCase()}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[reservas/voucher] Failed to generate voucher:", error);
    return NextResponse.json({ error: "Não foi possível gerar o voucher." }, { status: 500 });
  }
}
