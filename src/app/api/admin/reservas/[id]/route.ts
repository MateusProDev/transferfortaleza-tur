import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/firebase-admin";
import { requireReservationAdmin } from "@/lib/reservas-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deleteSchema = z.object({ confirmation: z.string().min(1) }).strict();

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const authError = await requireReservationAdmin(request);
  if (authError) return authError;
  if (!adminDb) {
    return NextResponse.json({ error: "Firestore indisponível." }, { status: 503 });
  }

  try {
    const parsed = deleteSchema.safeParse(await request.json());
    if (!parsed.success || parsed.data.confirmation !== params.id) {
      return NextResponse.json({ error: "Confirme o identificador da reserva para excluir." }, { status: 400 });
    }
    if (!/^[a-f0-9]{64}$/i.test(params.id)) {
      return NextResponse.json({ error: "Identificador de reserva inválido." }, { status: 400 });
    }
    const document = adminDb.collection("reservas").doc(params.id);
    const snapshot = await document.get();
    if (!snapshot.exists) {
      return NextResponse.json({ error: "Reserva não encontrada." }, { status: 404 });
    }
    await document.delete();
    return NextResponse.json({ message: "Reserva excluída." });
  } catch (error) {
    console.error("[admin/reservas] Failed to delete reservation:", error);
    return NextResponse.json({ error: "Não foi possível excluir a reserva." }, { status: 500 });
  }
}
