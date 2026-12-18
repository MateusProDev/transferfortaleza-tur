"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TipoReserva } from "@/types/reservas";
import { dateTimeToUtc, getMinimumBookingHours } from "@/lib/reserva-schedule";

interface ServiceOption {
  id: string;
  name: string;
  vehicleType?: string;
}

interface ReservationTypeConfig {
  label: string;
  serviceLabel: string;
}

interface ReservationFormProps {
  type: TipoReserva;
  config: ReservationTypeConfig;
  initialServiceId?: string;
}

interface ReservationResult {
  id: string;
  number: string;
  voucherToken: string;
  whatsappUrl: string | null;
  emailStatus: "sent" | "not_configured" | "failed";
}

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-100";

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = true,
  placeholder,
  min,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  min?: string | number;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        className={inputClass}
        type={type}
        name={name}
        value={value}
        onChange={(event) => onChange(name, event.target.value)}
        required={required}
        placeholder={placeholder}
        min={min}
      />
    </label>
  );
}

const serviceEndpoint = (type: TipoReserva) =>
  type === "passeio" ? "/api/tours?active=true" : "/api/transfers?active=true";

export default function ReservationForm({
  type,
  config,
  initialServiceId = "",
}: ReservationFormProps) {
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReservationResult | null>(null);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [contact, setContact] = useState({
    nome: "",
    email: "",
    ddi: "+55",
    telefone: "",
  });
  const [quantities, setQuantities] = useState({
    adultos: "1",
    criancas: "0",
    malas: "0",
  });
  const [passengers, setPassengers] = useState("");
  const [details, setDetails] = useState<Record<string, string>>({});
  const [quotedAmount, setQuotedAmount] = useState("");
  const [observations, setObservations] = useState("");
  const submissionId = useRef("");

  const minimumHours = getMinimumBookingHours();
  const validateSchedule = () => {
    const dates = type === "passeio" || type === "transfer_entre_hoteis"
      ? [dateTimeToUtc(`${details.dataPasseio || ""}T${type === "passeio" ? details.horaSaida || "" : details.horaPasseio || ""}`)?.getTime() ?? Number.NaN]
      : [dateTimeToUtc(type === "transfer_saida" ? details.dataHoraSaida || "" : details.dataHoraChegada || "")?.getTime() ?? Number.NaN];
    if (type === "transfer_chegada_saida") {
      const departure = dateTimeToUtc(details.dataHoraSaida || "")?.getTime() ?? Number.NaN;
      if (Number.isFinite(dates[0]) && departure <= dates[0]) {
        return "A data e o horário da saída devem ser posteriores à chegada.";
      }
      dates.push(departure);
    }
    if (dates.some((date) => !Number.isFinite(date) || date < Date.now() + minimumHours * 60 * 60 * 1000)) {
      return `As datas precisam respeitar pelo menos ${minimumHours} horas de antecedência no fuso horário da agência.`;
    }
    return "";
  };

  useEffect(() => {
    let active = true;
    setLoadingServices(true);
    fetch(serviceEndpoint(type))
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Não foi possível carregar os serviços.");
        const available = Array.isArray(payload)
          ? payload.map((item) => ({
              id: String(item.id),
              name: String(item.name || "Serviço"),
              vehicleType: typeof item.vehicleType === "string" ? item.vehicleType : "",
            }))
          : [];
        if (active) {
          setServices(available);
          setServiceId((current) =>
            available.some((item) => item.id === current)
              ? current
              : initialServiceId && available.some((item) => item.id === initialServiceId)
                ? initialServiceId
                : "",
          );
        }
      })
      .catch((loadError) => {
        if (active) setServicesError(loadError instanceof Error ? loadError.message : "Erro ao carregar serviços.");
      })
      .finally(() => {
        if (active) setLoadingServices(false);
      });

    return () => {
      active = false;
    };
  }, [type, initialServiceId]);

  const selectedService = useMemo(
    () => services.find((service) => service.id === serviceId),
    [serviceId, services],
  );

  const updateDetail = (name: string, value: string) =>
    setDetails((current) => ({ ...current, [name]: value }));

  async function downloadVoucher() {
    if (!result) return;
    try {
      const response = await fetch(`/api/reservas/${result.id}/voucher`, {
        headers: { Authorization: `Bearer ${result.voucherToken}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error || "Não foi possível baixar o voucher.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `voucher-${result.number}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Não foi possível baixar o voucher.");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const passengerCount = passengers.split(/\r?\n/).filter((line) => line.trim()).length;
      if (passengerCount !== Number(quantities.adultos) + Number(quantities.criancas)) {
        throw new Error("Informe uma linha para cada adulto e criança da reserva.");
      }
      const amount = Number(quotedAmount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
        throw new Error("Informe o valor da cotação que recebeu pelo WhatsApp.");
      }
      const scheduleError = validateSchedule();
      if (scheduleError) throw new Error(scheduleError);
      if (!submissionId.current) submissionId.current = crypto.randomUUID();
      const response = await fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submissionId.current,
          tipo: type,
          servicoId: serviceId,
          valorCotado: amount,
          responsavel: contact,
          quantidades: {
            adultos: Number(quantities.adultos),
            criancas: Number(quantities.criancas),
            malas: Number(quantities.malas),
          },
          passageiros: passengers,
          detalhes: {
            ...details,
            tipoVeiculo: details.tipoVeiculo || selectedService?.vehicleType || "",
          },
          observacoes: observations,
          aceitouPolitica: true,
          aceitouPrivacidade: true,
          website: String(new FormData(event.currentTarget).get("website") || ""),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível registrar a solicitação.");
      setResult(payload as ReservationResult);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Não foi possível registrar a solicitação.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8" aria-live="polite">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Solicitação registrada</h2>
          <p className="mt-2 text-slate-600">
            Número <strong>{result.number}</strong>. A agência ainda precisa confirmar os detalhes.
            A cotação informada será conferida pela agência. Nenhuma cobrança foi feita.
          </p>
          {result.emailStatus !== "sent" && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              A solicitação está salva, mas o envio de e-mail não está disponível no momento. Guarde o número acima.
            </p>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={downloadVoucher} className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-800">
              Baixar voucher
            </button>
            {result.whatsappUrl && (
              <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-emerald-600 px-5 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">
                Confirmar pelo WhatsApp
              </a>
            )}
          </div>
          <p className="mt-5 text-xs text-slate-500">
            O voucher comprova o envio da solicitação; não confirma a prestação do serviço nem o pagamento.
          </p>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Serviço e passageiros</h2>
        <label className="block text-sm font-medium text-slate-700">
          {config.serviceLabel}
          <select
            className={inputClass}
            value={serviceId}
            onChange={(event) => {
              setServiceId(event.target.value);
              setDetails((current) => ({ ...current, tipoVeiculo: "" }));
            }}
            required
            disabled={loadingServices || services.length === 0}
          >
            <option value="">{loadingServices ? "Carregando serviços..." : "Selecione um serviço"}</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select>
        </label>
        {servicesError && <p role="alert" className="text-sm text-red-700">{servicesError}</p>}
        {!loadingServices && services.length === 0 && !servicesError && (
          <p className="text-sm text-amber-800">Não há serviços ativos disponíveis para esta categoria.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          {([
            ["adultos", "Adultos"],
            ["criancas", "Crianças"],
            ["malas", "Malas"],
          ] as const).map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-slate-700">
              {label}
              <input
                className={inputClass}
                type="number"
                min={key === "adultos" ? 1 : 0}
                max={key === "malas" ? 100 : 50}
                value={quantities[key]}
                onChange={(event) => setQuantities((current) => ({ ...current, [key]: event.target.value }))}
                required
              />
            </label>
          ))}
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Relação completa dos passageiros
          <textarea
            className={inputClass}
            rows={4}
            value={passengers}
            onChange={(event) => setPassengers(event.target.value)}
            placeholder={"Uma pessoa por linha. Ex.: Maria Silva (CPF: 00000000000) - 32 anos"}
            required
            minLength={3}
          />
        </label>
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-lg font-semibold text-slate-900">Dados do serviço</h2>
        <Field label="Tipo de veículo" name="tipoVeiculo" value={details.tipoVeiculo || selectedService?.vehicleType || ""} onChange={updateDetail} placeholder="Ex.: carro privativo, van" />
        {type === "passeio" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data do passeio" name="dataPasseio" type="date" value={details.dataPasseio || ""} onChange={updateDetail} />
            <Field label="Horário do passeio" name="horaPasseio" type="time" value={details.horaPasseio || ""} onChange={updateDetail} />
            <Field label="Horário de saída" name="horaSaida" type="time" value={details.horaSaida || ""} onChange={updateDetail} />
            <Field label="Horário de retorno" name="horaRetorno" type="time" value={details.horaRetorno || ""} onChange={updateDetail} />
            <Field label="Local de saída" name="localSaida" value={details.localSaida || ""} onChange={updateDetail} placeholder="Hotel e endereço" />
          </div>
        )}
        {type === "transfer_chegada" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data e hora da chegada" name="dataHoraChegada" type="datetime-local" value={details.dataHoraChegada || ""} onChange={updateDetail} />
            <Field label="Número do voo" name="numeroVoo" value={details.numeroVoo || ""} onChange={updateDetail} />
            <Field label="Aeroporto" name="aeroporto" value={details.aeroporto || ""} onChange={updateDetail} placeholder="Ex.: Aeroporto de Fortaleza" />
            <Field label="Hotel/endereço de destino" name="destino" value={details.destino || ""} onChange={updateDetail} />
          </div>
        )}
        {type === "transfer_chegada_saida" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data e hora da chegada" name="dataHoraChegada" type="datetime-local" value={details.dataHoraChegada || ""} onChange={updateDetail} />
            <Field label="Número do voo de chegada" name="numeroVooChegada" value={details.numeroVooChegada || ""} onChange={updateDetail} />
            <Field label="Hotel/endereço de destino" name="hotelDestino" value={details.hotelDestino || ""} onChange={updateDetail} />
            <Field label="Data e hora da saída" name="dataHoraSaida" type="datetime-local" value={details.dataHoraSaida || ""} onChange={updateDetail} />
            <Field label="Número do voo de saída" name="numeroVooSaida" value={details.numeroVooSaida || ""} onChange={updateDetail} />
            <Field label="Local de saída" name="localSaida" value={details.localSaida || ""} onChange={updateDetail} />
          </div>
        )}
        {type === "transfer_saida" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data e hora da saída" name="dataHoraSaida" type="datetime-local" value={details.dataHoraSaida || ""} onChange={updateDetail} />
            <Field label="Origem/rota" name="origemTransfer" value={details.origemTransfer || ""} onChange={updateDetail} />
            <Field label="Hotel/endereço de saída" name="localSaida" value={details.localSaida || ""} onChange={updateDetail} />
            <Field label="Número do voo (se aplicável)" name="numeroVoo" value={details.numeroVoo || ""} onChange={updateDetail} required={false} />
          </div>
        )}
        {type === "transfer_entre_hoteis" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Rota" name="rotaTransfer" value={details.rotaTransfer || ""} onChange={updateDetail} placeholder="Cidade/trecho" />
            <Field label="Data" name="dataPasseio" type="date" value={details.dataPasseio || ""} onChange={updateDetail} />
            <Field label="Horário" name="horaPasseio" type="time" value={details.horaPasseio || ""} onChange={updateDetail} />
            <Field label="Hotel de partida e endereço" name="hotelPartida" value={details.hotelPartida || ""} onChange={updateDetail} />
            <Field label="Hotel de destino e endereço" name="hotelDestino" value={details.hotelDestino || ""} onChange={updateDetail} />
          </div>
        )}
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-lg font-semibold text-slate-900">Cotação recebida pelo WhatsApp</h2>
        <p className="text-sm text-slate-600">
          Informe o valor total passado pelo consultor. A agência conferirá a cotação; este formulário não realiza cobrança.
        </p>
        <label className="block text-sm font-medium text-slate-700">
          Valor da cotação (R$)
          <input
            className={inputClass}
            type="number"
            min="0.01"
            max="10000000"
            step="0.01"
            value={quotedAmount}
            onChange={(event) => setQuotedAmount(event.target.value)}
            required
          />
        </label>
      </section>

      <section className="space-y-4 border-t border-slate-100 pt-5">
        <h2 className="text-lg font-semibold text-slate-900">Responsável pela reserva</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome completo" name="nome" value={contact.nome} onChange={(_, value) => setContact((current) => ({ ...current, nome: value }))} placeholder="Nome do responsável" />
          <Field label="E-mail" name="email" type="email" value={contact.email} onChange={(_, value) => setContact((current) => ({ ...current, email: value }))} />
          <label className="block text-sm font-medium text-slate-700">
            DDI
            <select className={inputClass} value={contact.ddi} onChange={(event) => setContact((current) => ({ ...current, ddi: event.target.value }))}>
              <option value="+55">Brasil (+55)</option>
              <option value="+1">Estados Unidos/Canadá (+1)</option>
              <option value="+351">Portugal (+351)</option>
              <option value="+34">Espanha (+34)</option>
              <option value="+44">Reino Unido (+44)</option>
              <option value="+54">Argentina (+54)</option>
              <option value="+57">Colômbia (+57)</option>
              <option value="+52">México (+52)</option>
            </select>
          </label>
          <Field label="Telefone" name="telefone" type="tel" value={contact.telefone} onChange={(_, value) => setContact((current) => ({ ...current, telefone: value }))} placeholder="DDD e número" />
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Observações
          <textarea className={inputClass} rows={3} value={observations} onChange={(event) => setObservations(event.target.value)} maxLength={2000} />
        </label>
      </section>

      <div className="rounded-lg bg-sky-50 p-4 text-sm text-sky-950">
        O valor informado será conferido pela agência. O envio deste formulário não gera cobrança nem confirma a disponibilidade do serviço.
      </div>
      <label className="flex items-start gap-3 text-sm text-slate-700">
        <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 text-primary-700" required />
        <span>
          Li e aceito a <Link href="/politica" target="_blank" className="font-semibold text-primary-700 underline">política de reservas e cancelamento</Link>.
        </span>
      </label>
      <label className="flex items-start gap-3 text-sm text-slate-700">
        <input type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300 text-primary-700" required />
        <span>
          Li a <Link href="/politica-de-privacidade" target="_blank" className="font-semibold text-primary-700 underline">política de privacidade</Link> e concordo com o uso dos dados informados para atendimento desta solicitação.
        </span>
      </label>
      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button
        type="submit"
        disabled={submitting || loadingServices || services.length === 0}
        className="w-full rounded-lg bg-primary-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? "Enviando solicitação..." : "Registrar solicitação"}
      </button>
    </form>
  );
}
