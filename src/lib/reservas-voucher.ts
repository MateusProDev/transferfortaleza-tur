import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Reserva } from "@/types/reservas";

function pdfText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, " ");
}

export async function createReservationVoucher(reservation: Reserva): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const width = 595.28;
  const height = 841.89;
  const margin = 48;
  let page = document.addPage([width, height]);
  let y = height - margin;

  const addPageIfNeeded = (requiredHeight = 24) => {
    if (y - requiredHeight < margin) {
      page = document.addPage([width, height]);
      y = height - margin;
    }
  };
  const drawLine = (text: string, isBold = false, size = 10, indent = 0) => {
    const activeFont = isBold ? bold : font;
    const maxWidth = width - margin * 2 - indent;
    const words = pdfText(text).split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (activeFont.widthOfTextAtSize(candidate, size) > maxWidth && line) {
        addPageIfNeeded(size + 6);
        page.drawText(line, { x: margin + indent, y, size, font: activeFont, color: rgb(0.15, 0.2, 0.28) });
        y -= size + 5;
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) {
      addPageIfNeeded(size + 6);
      page.drawText(line, { x: margin + indent, y, size, font: activeFont, color: rgb(0.15, 0.2, 0.28) });
      y -= size + 5;
    }
  };
  const section = (title: string) => {
    y -= 8;
    addPageIfNeeded(30);
    page.drawText(pdfText(title), {
      x: margin,
      y,
      size: 12,
      font: bold,
      color: rgb(0.02, 0.35, 0.55),
    });
    y -= 20;
  };
  const field = (label: string, value: unknown) => {
    if (value === undefined || value === null || String(value).trim() === "") return;
    drawLine(`${label}: ${value}`);
  };

  page.drawRectangle({
    x: 0,
    y: height - 90,
    width,
    height: 90,
    color: rgb(0.02, 0.35, 0.55),
  });
  page.drawText("VOUCHER DE RESERVA", {
    x: margin,
    y: height - 55,
    size: 20,
    font: bold,
    color: rgb(1, 1, 1),
  });
  y = height - 120;
  drawLine(process.env.AGENCY_BRAND || "Transfer Fortaleza Tur", true, 14);
  drawLine(`Numero da solicitacao: RES-${reservation.id.slice(0, 8).toUpperCase()}`, true, 11);
  const confirmed = reservation.status === "confirmada";
  drawLine(`Status: ${confirmed ? "confirmada pela agencia" : "aguardando confirmacao da agencia"}`, true, 10);

  section("Responsavel");
  field("Nome", reservation.responsavel.nome);
  field("E-mail", reservation.responsavel.email);
  field("Telefone", `${reservation.responsavel.ddi} ${reservation.responsavel.telefone}`);

  section("Servico e passageiros");
  field("Servico", reservation.servico.nome);
  field("Adultos", reservation.quantidades.adultos);
  field("Criancas", reservation.quantidades.criancas);
  field("Malas", reservation.quantidades.malas);
  for (const passenger of reservation.passageirosLista) {
    const documentText = passenger.documento
      ? ` - ${passenger.documento.tipo}: ${passenger.documento.numero}`
      : "";
    const ageText = passenger.idade ? ` - ${passenger.idade}` : "";
    drawLine(`${passenger.id}. ${passenger.nome}${documentText}${ageText}`, false, 9, 8);
  }

  section("Detalhes do servico");
  const detailLabels: Record<string, string> = {
    dataPasseio: "Data",
    horaPasseio: "Horario",
    horaSaida: "Hora de saida",
    horaRetorno: "Hora de retorno",
    localSaida: "Local de saida",
    tipoVeiculo: "Veiculo",
    destinoTransfer: "Rota/destino",
    origemTransfer: "Origem",
    dataHoraChegada: "Chegada",
    dataHoraSaida: "Saida",
    numeroVoo: "Voo",
    numeroVooChegada: "Voo de chegada",
    numeroVooSaida: "Voo de saida",
    aeroporto: "Aeroporto",
    destino: "Hotel/endereco de destino",
    hotelDestino: "Hotel de destino",
    hotelPartida: "Hotel de partida",
    rotaTransfer: "Rota",
  };
  for (const [key, value] of Object.entries(reservation.detalhes)) {
    field(detailLabels[key] || key, value);
  }

  section("Pagamento e confirmacao");
  const quotedAmount = confirmed
    ? reservation.pagamento.valorTotal ?? reservation.cotacaoCliente
    : reservation.cotacaoCliente ?? reservation.pagamento.valorTotal;
  field(
    confirmed ? "Valor confirmado pela agencia" : "Cotacao informada pelo cliente",
    quotedAmount == null
      ? "Nao informada"
      : formatCurrency(quotedAmount),
  );
  drawLine(
    confirmed
      ? reservation.pagamento.status === "aprovado"
        ? "O servico foi confirmado e o pagamento foi registrado pela agencia."
        : "O servico foi confirmado; o pagamento ainda nao foi registrado como recebido."
      : "A cotacao sera conferida pela agencia. Nenhum pagamento foi processado.",
    true,
    10,
  );
  field("Observacoes", reservation.observacoes);
  y -= 10;
  drawLine(
    confirmed
      ? "A agencia confirmou o servico. Esta confirmacao nao significa que o pagamento foi processado."
      : "Esta solicitacao ainda nao confirma a prestacao do servico nem o pagamento.",
    true,
    10,
  );
  drawLine("Aguarde a confirmacao da agencia e apresente documento com foto no dia do servico.");
  field("Contato", process.env.AGENCY_PHONE_DISPLAY || process.env.NEXT_PUBLIC_BUSINESS_PHONE || "");
  field("E-mail da agencia", process.env.AGENCY_EMAIL || process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "");

  return document.save();
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
