import { createHash, randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { isTransferPackage } from "@/lib/firestore-content";
import { sendReservationEmails } from "@/lib/reservas-email";
import { parsePassengers, validateReservationInput } from "@/schemas/reservasSchemas";
import type { Reserva } from "@/types/reservas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isActivePackage(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const active = record.ativo ?? record.active;
  return active === undefined || active === true || active === 1 || active === "true";
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 50_000) {
    return NextResponse.json({ error: "A solicitação excede o tamanho permitido." }, { status: 413 });
  }
  if (!adminDb) {
    console.error("[reservas] Firebase Admin Firestore is not configured.");
    return NextResponse.json({ error: "O sistema de reservas está temporariamente indisponível." }, { status: 503 });
  }

  try {
    const body: unknown = await request.json();
    const validation = validateReservationInput(body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const input = validation.data;
    const phone = input.responsavel.telefone.replace(/\D/g, "");
    if (phone.length < 7 || phone.length > 15) {
      return NextResponse.json({ error: "Informe um telefone válido, incluindo o DDI." }, { status: 400 });
    }
    const passengersList = parsePassengers(input.passageiros);
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(input.servicoId)) {
      return NextResponse.json({ error: "O serviço selecionado é inválido." }, { status: 400 });
    }

    const serviceSnapshot = await adminDb.collection("pacotes").doc(input.servicoId).get();
    if (!serviceSnapshot.exists) {
      return NextResponse.json({ error: "O serviço selecionado não está disponível." }, { status: 400 });
    }
    const serviceData = serviceSnapshot.data() || {};
    if (!isActivePackage(serviceData)) {
      return NextResponse.json({ error: "O serviço selecionado não está disponível." }, { status: 400 });
    }
    const transfer = isTransferPackage(serviceData);
    if ((input.tipo === "passeio" && transfer) || (input.tipo !== "passeio" && !transfer)) {
      return NextResponse.json({ error: "O serviço selecionado não corresponde ao tipo de reserva." }, { status: 400 });
    }

    const serviceName = typeof serviceData.titulo === "string"
      ? serviceData.titulo.trim()
      : typeof serviceData.name === "string"
        ? serviceData.name.trim()
        : "";
    if (!serviceName) {
      return NextResponse.json({ error: "O serviço selecionado não possui um nome válido." }, { status: 400 });
    }

    const reservationId = createHash("sha256")
      .update(`reserva:${input.submissionId}`)
      .digest("hex");
    const document = adminDb.collection("reservas").doc(reservationId);
    const voucherToken = randomBytes(32).toString("hex");
    const voucherTokenHash = createHash("sha256").update(voucherToken).digest("hex");
    const reservationData = {
      tipo: input.tipo,
      status: "pendente",
      servico: { id: input.servicoId, nome: serviceName },
      responsavel: {
        ...input.responsavel,
        telefone: phone,
      },
      quantidades: input.quantidades,
      passageiros: input.passageiros,
      passageirosLista: passengersList,
      pagamento: {
        forma: "Outro",
        valorTotal: input.valorCotado,
        status: "pendente",
      },
      cotacaoCliente: input.valorCotado,
      observacoes: input.observacoes,
      detalhes: {
        ...input.detalhes,
        [input.tipo === "passeio" ? "nomePasseio" : "destinoTransfer"]: serviceName,
      },
      aceitouPolitica: input.aceitouPolitica,
      politicaAceitaEm: new Date(),
      aceitouPrivacidade: input.aceitouPrivacidade,
      privacidadeAceitaEm: new Date(),
      voucherTokenHash,
      criadaEm: new Date(),
      atualizadaEm: new Date(),
    };

    const created = await adminDb.runTransaction(async (transaction) => {
      const existing = await transaction.get(document);
      if (existing.exists) return false;
      transaction.create(document, reservationData);
      return true;
    });

    if (!created) {
      return NextResponse.json(
        { error: "Esta solicitação já foi enviada. Fale com a agência para confirmar o número da reserva." },
        { status: 409 },
      );
    }

    const reservation: Reserva = {
      ...reservationData,
      id: reservationId,
    } as Reserva;
    const email = await sendReservationEmails(reservation);
    const whatsappPhone = (
      process.env.AGENCY_PHONE_WHATS ||
      process.env.NEXT_PUBLIC_BUSINESS_PHONE ||
      ""
    ).replace(/\D/g, "");
    const reservationNumber = `RES-${reservationId.slice(0, 8).toUpperCase()}`;
    const whatsappText = `Ola! Quero confirmar minha solicitacao ${reservationNumber} para ${serviceName}.`;
    const whatsappUrl = whatsappPhone
      ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(whatsappText)}`
      : null;

    return NextResponse.json(
      {
        id: reservationId,
        number: reservationNumber,
        voucherToken,
        whatsappUrl,
        emailStatus: email.status,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[reservas] Failed to create reservation:", error);
    return NextResponse.json(
      { error: "Não foi possível registrar a solicitação. Tente novamente ou fale com a agência." },
      { status: 500 },
    );
  }
}
