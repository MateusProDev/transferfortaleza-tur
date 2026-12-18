import { z } from "zod";
import { TIPOS_RESERVA } from "@/types/reservas";
import { dateTimeToUtc, getMinimumBookingHours } from "@/lib/reserva-schedule";

const requiredDetails: Record<(typeof TIPOS_RESERVA)[number], string[]> = {
  passeio: ["tipoVeiculo", "dataPasseio", "horaPasseio", "horaSaida", "horaRetorno", "localSaida"],
  transfer_chegada: ["tipoVeiculo", "dataHoraChegada", "numeroVoo", "aeroporto", "destino"],
  transfer_chegada_saida: [
    "tipoVeiculo",
    "dataHoraChegada",
    "numeroVooChegada",
    "hotelDestino",
    "dataHoraSaida",
    "numeroVooSaida",
    "localSaida",
  ],
  transfer_saida: ["tipoVeiculo", "dataHoraSaida", "origemTransfer", "localSaida"],
  transfer_entre_hoteis: [
    "tipoVeiculo",
    "dataPasseio",
    "horaPasseio",
    "rotaTransfer",
    "hotelPartida",
    "hotelDestino",
  ],
};

const schema = z.object({
  submissionId: z.string().uuid(),
  tipo: z.enum(TIPOS_RESERVA),
  servicoId: z.string().trim().min(1).max(128),
  valorCotado: z.number().positive().max(10_000_000),
  responsavel: z.object({
    nome: z.string().trim().min(3).max(120),
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    ddi: z.string().regex(/^\+\d{1,4}$/),
    telefone: z.string().trim().min(7).max(30),
  }).strict(),
  quantidades: z.object({
    adultos: z.number().int().min(1).max(50),
    criancas: z.number().int().min(0).max(50),
    malas: z.number().int().min(0).max(100),
  }).strict(),
  passageiros: z.string().trim().min(3).max(5000),
  detalhes: z.record(z.string().trim().max(400)),
  observacoes: z.string().trim().max(2000).optional().default(""),
  aceitouPolitica: z.literal(true),
  aceitouPrivacidade: z.literal(true),
  website: z.string().max(300).optional().default(""),
}).strict();

export type CriarReservaInput = z.infer<typeof schema>;

function scheduledDateTime(input: CriarReservaInput): Date | null {
  const { tipo, detalhes } = input;
  if (tipo === "passeio" || tipo === "transfer_entre_hoteis") {
    const date = detalhes.dataPasseio;
    const time = tipo === "passeio" ? detalhes.horaSaida : detalhes.horaPasseio;
    return date && time ? dateTimeToUtc(`${date}T${time}`) : null;
  }
  const dateTime = tipo === "transfer_chegada" || tipo === "transfer_chegada_saida"
    ? detalhes.dataHoraChegada
    : detalhes.dataHoraSaida;
  return dateTime ? dateTimeToUtc(dateTime) : null;
}

export function parsePassengers(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(/^(.*?)\s*(?:\((CPF|RG|Passaporte)\s*:\s*([^)]+)\))?\s*(?:-\s*(\d{1,3}\s*(?:anos?)?))?$/i);
      const name = match?.[1]?.trim() || line;
      const documentType = match?.[2];
      return {
        id: index + 1,
        nome: name,
        documento: documentType && match?.[3]
          ? {
              tipo: documentType.toLowerCase() === "cpf"
                ? "CPF"
                : documentType.toLowerCase() === "rg"
                  ? "RG"
                  : "Passaporte",
              numero: match[3].trim(),
            }
          : null,
        idade: match?.[4]?.trim() || null,
      };
    });
}

export function validateBookingSchedule(input: CriarReservaInput, now = new Date()): string | null {
  const scheduled = [scheduledDateTime(input)];
  if (input.tipo === "transfer_chegada_saida") {
    const departure = input.detalhes.dataHoraSaida
      ? dateTimeToUtc(input.detalhes.dataHoraSaida)
      : null;
    if (scheduled[0] && departure && departure.getTime() <= scheduled[0].getTime()) {
      return "A data e o horário da saída devem ser posteriores à chegada.";
    }
    scheduled.push(departure);
  }
  if (scheduled.some((date) => !date)) return "Confira a data e o horário informados.";
  const minTime = now.getTime() + getMinimumBookingHours() * 60 * 60 * 1000;
  if (scheduled.some((date) => date && date.getTime() < minTime)) {
    return `A reserva precisa ser feita com pelo menos ${getMinimumBookingHours()} horas de antecedência.`;
  }
  return null;
}

export function validateReservationInput(value: unknown, now = new Date()) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return { success: false as const, error: "Revise os campos obrigatórios da reserva.", issues: parsed.error.issues };
  }

  const input = parsed.data;
  if (input.website) {
    return { success: false as const, error: "Não foi possível processar a solicitação.", issues: [] };
  }

  const required = requiredDetails[input.tipo];
  const missing = required.find((key) => !input.detalhes[key]?.trim());
  if (missing) {
    return { success: false as const, error: "Preencha todos os dados necessários do serviço.", issues: [] };
  }
  if (parsePassengers(input.passageiros).length !== input.quantidades.adultos + input.quantidades.criancas) {
    return {
      success: false as const,
      error: "A quantidade de passageiros deve corresponder aos adultos e crianças informados.",
      issues: [],
    };
  }

  const scheduleError = validateBookingSchedule(input, now);
  if (scheduleError) {
    return { success: false as const, error: scheduleError, issues: [] };
  }

  return { success: true as const, data: input };
}
