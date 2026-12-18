import assert from "node:assert/strict";
import test from "node:test";
import {
  parsePassengers,
  validateReservationInput,
} from "../src/schemas/reservasSchemas";
import { dateTimeToUtc } from "../src/lib/reserva-schedule";

function futureDateTime(hoursFromNow = 72) {
  const date = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value || "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    dateTime: `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`,
    time: `${part("hour")}:${part("minute")}`,
  };
}

function validBooking() {
  const future = futureDateTime();
  return {
    submissionId: "5be6a443-8421-48c0-b70f-e09090fe7b2f",
    tipo: "passeio",
    servicoId: "active-tour",
    valorCotado: 350,
    responsavel: {
      nome: "Maria da Silva",
      email: "maria@example.com",
      ddi: "+55",
      telefone: "(85) 99999-9999",
    },
    quantidades: { adultos: 2, criancas: 1, malas: 2 },
    passageiros: "Maria da Silva\nJoão da Silva\nAna da Silva (RG: 1234567) - 8 anos",
    detalhes: {
      tipoVeiculo: "Carro privativo",
      dataPasseio: future.date,
      horaPasseio: future.time,
      horaSaida: future.time,
      horaRetorno: "18:00",
      localSaida: "Hotel em Fortaleza",
    },
    observacoes: "",
    aceitouPolitica: true,
    aceitouPrivacidade: true,
    website: "",
  };
}

test("validates a future booking and normalizes passenger identities", () => {
  const validation = validateReservationInput(validBooking());
  assert.equal(validation.success, true);

  const passengers = parsePassengers("Maria da Silva (CPF: 12345678900) - 34 anos");
  assert.deepEqual(passengers[0], {
    id: 1,
    nome: "Maria da Silva",
    documento: { tipo: "CPF", numero: "12345678900" },
    idade: "34 anos",
  });
});

test("requires a positive customer quote within the supported range", () => {
  const booking = validBooking();
  assert.equal(validateReservationInput({ ...booking, valorCotado: 0 }).success, false);
  assert.equal(validateReservationInput({ ...booking, valorCotado: -10 }).success, false);
  assert.equal(validateReservationInput({ ...booking, valorCotado: 10_000_001 }).success, false);
  assert.equal(validateReservationInput({ ...booking, valorCotado: 0.01 }).success, true);

  const { valorCotado: _quote, ...withoutQuote } = booking;
  assert.equal(validateReservationInput(withoutQuote).success, false);
});

test("validates required details for every transfer request type", () => {
  const future = futureDateTime(72);
  const cases = [
    {
      tipo: "transfer_chegada",
      detalhes: {
        tipoVeiculo: "Van",
        dataHoraChegada: future.dateTime,
        numeroVoo: "AB123",
        aeroporto: "Aeroporto de Fortaleza",
        destino: "Hotel Fortaleza",
      },
    },
    {
      tipo: "transfer_saida",
      detalhes: {
        tipoVeiculo: "Van",
        dataHoraSaida: future.dateTime,
        origemTransfer: "Fortaleza",
        localSaida: "Hotel Fortaleza",
      },
    },
    {
      tipo: "transfer_entre_hoteis",
      detalhes: {
        tipoVeiculo: "Van",
        dataPasseio: future.date,
        horaPasseio: future.time,
        rotaTransfer: "Fortaleza - Aquiraz",
        hotelPartida: "Hotel Fortaleza",
        hotelDestino: "Hotel Aquiraz",
      },
    },
  ];

  for (const booking of cases) {
    assert.equal(
      validateReservationInput({ ...validBooking(), ...booking }).success,
      true,
      `${booking.tipo} should accept complete future details`,
    );
  }
});

test("requires passenger count to match the adults and children", () => {
  const booking = validBooking();
  booking.passageiros = "Maria da Silva";
  const parsed = validateReservationInput(booking);
  assert.equal(parsed.success, false);
  assert.equal(parsePassengers(booking.passageiros).length, 1);
});

test("rejects malformed or less-than-24-hour dates", () => {
  const booking = validBooking();
  booking.detalhes.dataPasseio = "2026-02-31";
  assert.equal(validateReservationInput(booking).success, false);

  const tooSoon = validBooking();
  const soon = futureDateTime(12);
  tooSoon.detalhes.dataPasseio = soon.date;
  tooSoon.detalhes.horaSaida = soon.time;
  tooSoon.detalhes.horaPasseio = soon.time;
  assert.equal(validateReservationInput(tooSoon).success, false);
});

test("rejects transfers whose return date is too soon", () => {
  const arrival = futureDateTime(72);
  const departure = futureDateTime(96);
  const booking = {
    ...validBooking(),
    tipo: "transfer_chegada_saida",
    detalhes: {
      tipoVeiculo: "Van",
      dataHoraChegada: arrival.dateTime,
      numeroVooChegada: "AB123",
      hotelDestino: "Hotel Fortaleza",
      dataHoraSaida: departure.dateTime,
      numeroVooSaida: "CD456",
      localSaida: "Hotel Fortaleza",
    },
  };
  assert.equal(validateReservationInput(booking).success, true);

  booking.detalhes.dataHoraSaida = futureDateTime(12).dateTime;
  assert.equal(validateReservationInput(booking).success, false);

  const returnBeforeArrival = {
    ...booking,
    detalhes: {
      ...booking.detalhes,
      dataHoraChegada: futureDateTime(72).dateTime,
      dataHoraSaida: futureDateTime(48).dateTime,
    },
  };
  assert.equal(validateReservationInput(returnBeforeArrival).success, false);
});

test("converts agency-local dates across daylight-saving transitions", () => {
  const originalTimezone = process.env.NEXT_PUBLIC_AGENCY_TIMEZONE;
  process.env.NEXT_PUBLIC_AGENCY_TIMEZONE = "America/New_York";
  try {
    assert.equal(dateTimeToUtc("2026-03-08T02:30"), null);
    assert.equal(dateTimeToUtc("2026-03-08T03:30")?.toISOString(), "2026-03-08T07:30:00.000Z");
  } finally {
    if (originalTimezone === undefined) delete process.env.NEXT_PUBLIC_AGENCY_TIMEZONE;
    else process.env.NEXT_PUBLIC_AGENCY_TIMEZONE = originalTimezone;
  }
});
