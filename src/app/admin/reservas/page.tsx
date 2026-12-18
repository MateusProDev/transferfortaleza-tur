"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getFreshAdminIdToken } from "@/lib/firebase/client";
import type { Reserva, ReservaStatus, TipoReserva } from "@/types/reservas";
import { RESERVA_STATUS_LABELS, TIPO_RESERVA_LABELS, TIPOS_RESERVA } from "@/types/reservas";

interface ReservationRecord extends Reserva {
  criadaEm?: string;
  atualizadaEm?: string;
}

interface ReservationListResponse {
  reservations: ReservationRecord[];
  summary: Record<string, number>;
}

const fieldClass = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-100";

const detailLabels: Record<string, string> = {
  dataPasseio: "Data",
  horaPasseio: "Horário do passeio",
  horaSaida: "Horário de saída",
  horaRetorno: "Horário de retorno",
  localSaida: "Local de saída",
  tipoVeiculo: "Veículo",
  destinoTransfer: "Rota/destino",
  origemTransfer: "Origem",
  dataHoraChegada: "Chegada",
  dataHoraSaida: "Saída",
  numeroVoo: "Voo",
  numeroVooChegada: "Voo de chegada",
  numeroVooSaida: "Voo de saída",
  aeroporto: "Aeroporto",
  destino: "Hotel/endereço de destino",
  hotelDestino: "Hotel de destino",
  hotelPartida: "Hotel de partida",
  rotaTransfer: "Rota",
};

function formatDate(value: unknown): string {
  if (!value) return "Data não informada";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Data não informada" : date.toLocaleString("pt-BR");
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function ReservationCard({
  reservation,
  onRefresh,
}: {
  reservation: ReservationRecord;
  onRefresh: () => void;
}) {
  const [status, setStatus] = useState<ReservaStatus>(reservation.status);
  const [amount, setAmount] = useState(
    reservation.pagamento.valorTotal ? String(reservation.pagamento.valorTotal) : "",
  );
  const [paymentMethod, setPaymentMethod] = useState(reservation.pagamento.forma || "Outro");
  const [paymentStatus, setPaymentStatus] = useState(reservation.pagamento.status || "pendente");
  const [saving, setSaving] = useState(false);

  async function save(patch: Record<string, unknown>, successMessage: string) {
    setSaving(true);
    try {
      const token = await getFreshAdminIdToken();
      if (!token) throw new Error("Sua sessão expirou. Entre novamente no painel.");
      const response = await fetch(`/api/admin/reservas?id=${encodeURIComponent(reservation.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível atualizar a reserva.");
      if (payload.emailStatus && payload.emailStatus !== "sent") {
        toast.error(
          payload.emailStatus === "not_configured"
            ? "Status salvo, mas o SMTP não está configurado; o cliente não recebeu o voucher de confirmação."
            : "Status salvo, mas não foi possível enviar o voucher de confirmação. Verifique os logs do servidor.",
        );
        onRefresh();
        return;
      }
      toast.success(successMessage);
      onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a reserva.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteReservation() {
    if (!window.confirm(`Excluir a solicitação RES-${reservation.id.slice(0, 8).toUpperCase()}? Esta ação não pode ser desfeita.`)) return;
    setSaving(true);
    try {
      const token = await getFreshAdminIdToken();
      if (!token) throw new Error("Sua sessão expirou. Entre novamente no painel.");
      const response = await fetch(`/api/admin/reservas/${encodeURIComponent(reservation.id)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ confirmation: reservation.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível excluir a reserva.");
      toast.success("Reserva excluída.");
      onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir a reserva.");
    } finally {
      setSaving(false);
    }
  }

  const amountNumber = Number(amount.replace(",", "."));

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold text-slate-900">RES-{reservation.id.slice(0, 8).toUpperCase()}</h2>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800">
              {TIPO_RESERVA_LABELS[reservation.tipo]}
            </span>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-800">{reservation.servico?.nome || "Serviço"}</p>
          <p className="mt-1 text-sm text-slate-600">
            {reservation.responsavel.nome} · {reservation.responsavel.email} · {reservation.responsavel.ddi} {reservation.responsavel.telefone}
          </p>
          <p className="mt-1 text-xs text-slate-500">Recebida em {formatDate(reservation.criadaEm)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Status da reserva"
            className={fieldClass}
            value={status}
            onChange={(event) => setStatus(event.target.value as ReservaStatus)}
          >
            {Object.entries(RESERVA_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={saving || status === reservation.status}
            onClick={() => void save({ status }, "Status atualizado.")}
            className="rounded-lg bg-primary-700 px-3 py-2 text-sm font-semibold text-white hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Salvar status
          </button>
        </div>
      </div>

      <details className="mt-4 border-t border-slate-100 pt-3">
        <summary className="cursor-pointer text-sm font-semibold text-primary-700">Ver detalhes e registrar cotação</summary>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <section className="space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900">Passageiros e serviço</h3>
            <p>{reservation.quantidades.adultos} adulto(s), {reservation.quantidades.criancas} criança(s), {reservation.quantidades.malas} mala(s)</p>
            <ul className="list-inside list-disc space-y-1">
              {reservation.passageirosLista.map((passenger) => (
                <li key={passenger.id}>
                  {passenger.nome}
                  {passenger.documento ? ` · ${passenger.documento.tipo}: ${passenger.documento.numero}` : ""}
                  {passenger.idade ? ` · ${passenger.idade}` : ""}
                </li>
              ))}
            </ul>
            <dl className="grid gap-2 sm:grid-cols-2">
              {Object.entries(reservation.detalhes || {}).map(([key, value]) => value && (
                <div key={key}>
                  <dt className="text-xs text-slate-500">{detailLabels[key] || key}</dt>
                  <dd className="break-words font-medium text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
            {reservation.observacoes && <p><strong>Observações:</strong> {reservation.observacoes}</p>}
          </section>

          <section className="space-y-3 rounded-lg bg-slate-50 p-4">
            <div>
              <h3 className="font-semibold text-slate-900">Cotação e pagamento</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Valor informado pelo cliente conforme a cotação do WhatsApp:{" "}
                {reservation.cotacaoCliente == null ? "não informado" : formatCurrency(reservation.cotacaoCliente)}.
                Confira ou ajuste abaixo. Isso não cria nem valida uma cobrança.
              </p>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Valor combinado (R$)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={`${fieldClass} mt-1 w-full`}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Forma de pagamento
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as typeof paymentMethod)} className={`${fieldClass} mt-1 w-full`}>
                <option value="Pix">Pix</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Cartao">Cartão</option>
                <option value="Link">Link de pagamento</option>
                <option value="Outro">Outro</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Status do pagamento (registro manual)
              <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value as typeof paymentStatus)} className={`${fieldClass} mt-1 w-full`}>
                <option value="pendente">Pendente</option>
                <option value="aprovado">Recebido</option>
                <option value="recusado">Não recebido</option>
              </select>
            </label>
            <button
              type="button"
              disabled={saving || !Number.isFinite(amountNumber) || amountNumber <= 0}
              onClick={() => void save({
                pagamento: {
                  forma: paymentMethod,
                  valorTotal: amountNumber,
                  status: paymentStatus,
                },
              }, "Cotação salva.")}
              className="rounded-lg border border-primary-700 px-4 py-2 text-sm font-semibold text-primary-800 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Salvar cotação
            </button>
          </section>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={() => void deleteReservation()} disabled={saving} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">
            Excluir solicitação
          </button>
        </div>
      </details>
    </article>
  );
}

export default function AdminReservationsPage() {
  const [data, setData] = useState<ReservationListResponse>({ reservations: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status) params.set("status", status);
    if (type) params.set("tipo", type);
    setLoading(true);
    setError("");

    getFreshAdminIdToken()
      .then((token) => {
        if (!token) throw new Error("Sua sessão expirou. Entre novamente no painel.");
        return fetch(`/api/admin/reservas?${params.toString()}`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${token}` },
        });
      })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Não foi possível carregar as reservas.");
        setData(payload as ReservationListResponse);
      })
      .catch((loadError) => {
        if (loadError instanceof Error && loadError.name !== "AbortError") {
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, status, type, refreshKey]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">Atendimento</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Reservas</h1>
        <p className="mt-2 text-sm text-slate-600">Consulte solicitações, confirme serviços e registre os valores combinados pelo WhatsApp.</p>
      </div>

      <section aria-label="Totais por status" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ["Total", data.summary.total || 0],
          ["Pendentes", data.summary.pendente || 0],
          ["Confirmadas", data.summary.confirmada || 0],
          ["Canceladas", data.summary.cancelada || 0],
          ["Concluídas", data.summary.concluida || 0],
        ].map(([label, count]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{String(count)}</p>
          </div>
        ))}
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(search);
        }}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_200px_220px_auto]"
      >
        <input
          className={fieldClass}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por cliente, e-mail ou reserva"
          aria-label="Buscar reservas"
        />
        <select className={fieldClass} value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {Object.entries(RESERVA_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select className={fieldClass} value={type} onChange={(event) => setType(event.target.value)} aria-label="Filtrar por tipo">
          <option value="">Todos os tipos</option>
          {TIPOS_RESERVA.map((value) => <option key={value} value={value}>{TIPO_RESERVA_LABELS[value as TipoReserva]}</option>)}
        </select>
        <button type="submit" className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-800">Buscar</button>
      </form>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {loading ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Carregando reservas...</p>
      ) : data.reservations.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Nenhuma solicitação encontrada.</p>
      ) : (
        <div className="space-y-3">
          {data.reservations.map((reservation) => (
            <ReservationCard key={reservation.id} reservation={reservation} onRefresh={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}
