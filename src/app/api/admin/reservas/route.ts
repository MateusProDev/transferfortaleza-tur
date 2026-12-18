import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/firebase-admin";
import { requireReservationAdmin } from "@/lib/reservas-auth";
import { toPlainFirestoreValue } from "@/lib/firestore-content";
import { sendReservationConfirmationEmail } from "@/lib/reservas-email";
import type { Reserva } from "@/types/reservas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const statuses = ["pendente", "confirmada", "cancelada", "concluida"] as const;

export async function GET(request: NextRequest) {
  const authError = await requireReservationAdmin(request);
  if (authError) return authError;
  if (!adminDb) {
    return NextResponse.json({ error: "Firestore indisponível." }, { status: 503 });
  }

  try {
    const snapshot = await adminDb.collection("reservas").get();
    const reservations = snapshot.docs.map<Record<string, unknown> & { id: string }>((document) => {
      const data = toPlainFirestoreValue(document.data()) as Record<string, unknown>;
      return { ...data, id: document.id };
    }).sort((first, second) =>
      String(second.criadaEm || "").localeCompare(String(first.criadaEm || "")),
    );
    const search = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const type = request.nextUrl.searchParams.get("tipo") || "";
    const filtered = reservations.filter((reservation) => {
      const owner = reservation.responsavel as Record<string, unknown> | undefined;
      const matchesSearch = !search || [
        reservation.id,
        `RES-${reservation.id.slice(0, 8)}`,
        owner?.nome,
        owner?.email,
        owner?.telefone,
      ].some((value) => String(value || "").toLowerCase().includes(search));
      const matchesStatus = !status || reservation.status === status;
      const matchesType = !type || reservation.tipo === type;
      return matchesSearch && matchesStatus && matchesType;
    });
    const summary = Object.fromEntries(
      statuses.map((item) => [item, reservations.filter((reservation) => reservation.status === item).length]),
    );

    return NextResponse.json({
      reservations: filtered,
      summary: { total: reservations.length, ...summary },
    });
  } catch (error) {
    console.error("[admin/reservas] Failed to list reservations:", error);
    return NextResponse.json({ error: "Não foi possível carregar as reservas." }, { status: 500 });
  }
}

const paymentSchema = z.object({
  forma: z.enum(["Pix", "Dinheiro", "Cartao", "Link", "Outro"]),
  valorTotal: z.number().positive().max(10_000_000),
  status: z.enum(["pendente", "aprovado", "recusado"]),
}).strict();

const updateSchema = z.object({
  status: z.enum(statuses).optional(),
  pagamento: paymentSchema.optional(),
}).strict().refine((value) => value.status !== undefined || value.pagamento !== undefined, {
  message: "Informe ao menos um campo para atualizar.",
});

export async function PATCH(request: NextRequest) {
  const authError = await requireReservationAdmin(request);
  if (authError) return authError;
  if (!adminDb) {
    return NextResponse.json({ error: "Firestore indisponível." }, { status: 503 });
  }

  try {
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Dados de atualização inválidos." }, { status: 400 });
    }
    if (parsed.data.pagamento?.status === "aprovado" && parsed.data.pagamento.valorTotal <= 0) {
      return NextResponse.json({ error: "Informe o valor acordado antes de registrar o pagamento." }, { status: 400 });
    }
    const id = request.nextUrl.searchParams.get("id") || "";
    if (!/^[a-f0-9]{64}$/i.test(id)) {
      return NextResponse.json({ error: "Identificador de reserva inválido." }, { status: 400 });
    }
    const document = adminDb.collection("reservas").doc(id);
    const snapshot = await document.get();
    if (!snapshot.exists) {
      return NextResponse.json({ error: "Reserva não encontrada." }, { status: 404 });
    }
    const shouldSendConfirmation = parsed.data.status === "confirmada" && snapshot.get("status") !== "confirmada";
    await document.update({
      ...parsed.data,
      atualizadaEm: new Date(),
    });
    const email = shouldSendConfirmation
      ? await sendReservationConfirmationEmail({ id, ...snapshot.data(), ...parsed.data } as Reserva)
      : null;
    return NextResponse.json({
      message: "Reserva atualizada.",
      ...(email && { emailStatus: email.status }),
    });
  } catch (error) {
    console.error("[admin/reservas] Failed to update reservation:", error);
    return NextResponse.json({ error: "Não foi possível atualizar a reserva." }, { status: 500 });
  }
}
