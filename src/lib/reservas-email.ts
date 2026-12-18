import nodemailer from "nodemailer";
import type { Reserva } from "@/types/reservas";
import { createReservationVoucher } from "@/lib/reservas-voucher";

export type ReservationEmailResult =
  | { status: "sent" }
  | { status: "not_configured" }
  | { status: "failed" };

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  replyTo?: string;
  brand: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function getWhatsAppLink(reservation: Reserva): string {
  const phone = (process.env.AGENCY_PHONE_WHATS || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "")
    .replace(/\D/g, "");
  if (!phone) return "";
  const number = `RES-${reservation.id.slice(0, 8).toUpperCase()}`;
  const message = `Ola! Quero confirmar minha solicitacao de reserva ${number} para ${reservation.servico.nome}.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASS;
  const from = process.env.AGENCY_FROM?.trim() || user;
  if (!host || !Number.isInteger(port) || port <= 0 || !user || !password || !from) return null;
  return {
    host,
    port,
    user,
    password,
    from,
    replyTo: process.env.AGENCY_REPLY_TO?.trim() || process.env.AGENCY_EMAIL?.trim() || undefined,
    brand: process.env.AGENCY_BRAND || "Transfer Fortaleza Tur",
  };
}

function createTransport(config: SmtpConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.password },
  });
}

export async function sendReservationEmails(reservation: Reserva): Promise<ReservationEmailResult> {
  const config = getSmtpConfig();
  const agencyEmail = process.env.AGENCY_NOTIFICATION_EMAIL?.trim() || process.env.AGENCY_EMAIL?.trim();
  if (!config || !agencyEmail) {
    console.warn("[reservas/email] SMTP or agency recipient is not configured; reservation was saved without email.");
    return { status: "not_configured" };
  }
  try {
    const voucher = await createReservationVoucher(reservation);
    const transport = createTransport(config);
    const reservationNumber = `RES-${reservation.id.slice(0, 8).toUpperCase()}`;
    const brand = config.brand;
    const whatsappLink = getWhatsAppLink(reservation);
    const detailsText = Object.entries(reservation.detalhes)
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");
    const quotedAmount = reservation.cotacaoCliente ?? reservation.pagamento.valorTotal;
    const quoteText = quotedAmount == null
      ? "Cotação não informada."
      : `Cotação informada pelo cliente: ${formatCurrency(quotedAmount)}.`;
    const passengerSummary = `${reservation.quantidades.adultos} adulto(s), ${reservation.quantidades.criancas} criança(s), ${reservation.quantidades.malas} mala(s)`;
    const text = [
      `Sua solicitacao ${reservationNumber} foi recebida pela ${brand}.`,
      `Servico: ${reservation.servico.nome}`,
      `Passageiros: ${passengerSummary}`,
      quoteText,
      detailsText,
      "A reserva ainda depende de confirmacao da agencia.",
      "A cotacao sera conferida pela agencia; nenhum pagamento foi processado.",
      whatsappLink ? `Fale conosco: ${whatsappLink}` : "",
      "O voucher segue anexado; apresente documento com foto no dia do servico.",
    ].filter(Boolean).join("\n");
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033"><h1 style="color:#075985">${escapeHtml(brand)}</h1><p>Sua solicitacao <strong>${reservationNumber}</strong> foi recebida.</p><p><strong>Servico:</strong> ${escapeHtml(reservation.servico.nome)}<br><strong>Passageiros:</strong> ${escapeHtml(passengerSummary)}<br><strong>${escapeHtml(quoteText)}</strong></p><ul>${Object.entries(reservation.detalhes).map(([key, value]) => `<li><strong>${escapeHtml(key)}:</strong> ${escapeHtml(value)}</li>`).join("")}</ul><p>A reserva ainda depende da confirmacao da agencia. A cotacao sera conferida; nenhum pagamento foi processado.</p>${whatsappLink ? `<p><a href="${escapeHtml(whatsappLink)}" style="display:inline-block;background:#128c7e;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none">Falar com a agencia no WhatsApp</a></p>` : ""}<p>O voucher segue anexado. Apresente documento com foto no dia do servico.</p><p>${escapeHtml(process.env.AGENCY_PHONE_DISPLAY || "")}<br>${escapeHtml(process.env.AGENCY_EMAIL || "")}</p></div>`;
    const attachment = [{
      filename: `voucher-${reservationNumber}.pdf`,
      content: Buffer.from(voucher),
      contentType: "application/pdf",
    }];
    const results = await Promise.allSettled([
      transport.sendMail({
        from: config.from,
        to: reservation.responsavel.email,
        replyTo: config.replyTo,
        subject: `Solicitacao ${reservationNumber} recebida - ${brand}`,
        text,
        html,
        attachments: attachment,
      }),
      transport.sendMail({
        from: config.from,
        to: agencyEmail,
        replyTo: config.replyTo,
        subject: `Nova solicitacao ${reservationNumber} - ${reservation.servico.nome}`,
        text: `Nova solicitacao recebida.\n\nNumero: ${reservationNumber}\nCliente: ${reservation.responsavel.nome}\nE-mail: ${reservation.responsavel.email}\nTelefone: ${reservation.responsavel.ddi} ${reservation.responsavel.telefone}\nServico: ${reservation.servico.nome}\nPassageiros: ${passengerSummary}\n${quoteText}\n${detailsText}\nNenhum pagamento foi processado.\nAcesse o painel: ${process.env.NEXT_PUBLIC_APP_URL || ""}/admin/reservas`,
        html: `<p>Nova solicitacao <strong>${reservationNumber}</strong>.</p><p><strong>Cliente:</strong> ${escapeHtml(reservation.responsavel.nome)}<br><strong>E-mail:</strong> ${escapeHtml(reservation.responsavel.email)}<br><strong>Telefone:</strong> ${escapeHtml(`${reservation.responsavel.ddi} ${reservation.responsavel.telefone}`)}<br><strong>Servico:</strong> ${escapeHtml(reservation.servico.nome)}<br><strong>Passageiros:</strong> ${escapeHtml(passengerSummary)}<br><strong>${escapeHtml(quoteText)}</strong></p><ul>${Object.entries(reservation.detalhes).map(([key, value]) => `<li><strong>${escapeHtml(key)}:</strong> ${escapeHtml(value)}</li>`).join("")}</ul><p>Nenhum pagamento foi processado.</p><p><a href="${escapeHtml(`${process.env.NEXT_PUBLIC_APP_URL || ""}/admin/reservas`)}">Abrir painel de reservas</a></p>`,
        attachments: attachment,
      }),
    ]);

    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length > 0) {
      console.error("[reservas/email] One or more notification emails failed:", failures);
      return { status: "failed" };
    }
    return { status: "sent" };
  } catch (error) {
    console.error("[reservas/email] Failed to create voucher or send notifications:", error);
    return { status: "failed" };
  }
}

export async function sendReservationConfirmationEmail(
  reservation: Reserva,
): Promise<ReservationEmailResult> {
  const config = getSmtpConfig();
  if (!config) {
    console.warn("[reservas/email] SMTP is not configured; reservation confirmation email was not sent.");
    return { status: "not_configured" };
  }

  try {
    const voucher = await createReservationVoucher(reservation);
    const transport = createTransport(config);
    const reservationNumber = `RES-${reservation.id.slice(0, 8).toUpperCase()}`;
    const quotedAmount = reservation.pagamento.valorTotal ?? reservation.cotacaoCliente;
    const quoteText = quotedAmount == null
      ? "Valor ainda não informado."
      : `Valor acordado: ${formatCurrency(quotedAmount)}.`;
    const paymentText = reservation.pagamento.status === "aprovado"
      ? "O pagamento foi registrado pela agência."
      : "A confirmação do serviço não significa que o pagamento foi processado.";
    const detailsText = Object.entries(reservation.detalhes)
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");
    const attachment = [{
      filename: `voucher-${reservationNumber}.pdf`,
      content: Buffer.from(voucher),
      contentType: "application/pdf",
    }];

    await transport.sendMail({
      from: config.from,
      to: reservation.responsavel.email,
      replyTo: config.replyTo,
      subject: `Reserva confirmada ${reservationNumber} - ${config.brand}`,
      text: [
        `Olá, ${reservation.responsavel.nome}. Sua reserva foi confirmada pela ${config.brand}.`,
        `Número: ${reservationNumber}`,
        `Serviço: ${reservation.servico.nome}`,
        quoteText,
        detailsText,
        paymentText,
        "O voucher confirmado segue anexado.",
      ].filter(Boolean).join("\n"),
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033"><h1 style="color:#075985">${escapeHtml(config.brand)}</h1><p>Olá, ${escapeHtml(reservation.responsavel.nome)}. Sua reserva foi confirmada pela agência.</p><p><strong>Número:</strong> ${reservationNumber}<br><strong>Serviço:</strong> ${escapeHtml(reservation.servico.nome)}<br><strong>${escapeHtml(quoteText)}</strong></p><ul>${Object.entries(reservation.detalhes).map(([key, value]) => `<li><strong>${escapeHtml(key)}:</strong> ${escapeHtml(value)}</li>`).join("")}</ul><p>${escapeHtml(paymentText)}</p><p>O voucher confirmado segue anexado.</p></div>`,
      attachments: attachment,
    });
    return { status: "sent" };
  } catch (error) {
    console.error("[reservas/email] Failed to send reservation confirmation:", error);
    return { status: "failed" };
  }
}
