import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";
import ReservationForm from "@/components/public/ReservationForm";
import { TIPOS_RESERVA, TIPO_RESERVA_LABELS, type TipoReserva } from "@/types/reservas";

interface PageProps {
  params: { tipo: string };
  searchParams?: { servico?: string };
}

const slugs: Record<string, TipoReserva> = {
  passeio: "passeio",
  "transfer-chegada": "transfer_chegada",
  "transfer-chegada-e-saida": "transfer_chegada_saida",
  "transfer-saida": "transfer_saida",
  "transfer-entre-hoteis": "transfer_entre_hoteis",
};

const serviceLabels: Record<TipoReserva, string> = {
  passeio: "Passeio",
  transfer_chegada: "Transfer/rota",
  transfer_chegada_saida: "Transfer/rota",
  transfer_saida: "Transfer/rota",
  transfer_entre_hoteis: "Transfer/rota",
};

export function generateStaticParams() {
  return Object.keys(slugs).map((tipo) => ({ tipo }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const type = slugs[params.tipo];
  if (!type) return { title: "Reserva não encontrada", robots: "noindex, nofollow" };
  return {
    title: `Solicitar ${TIPO_RESERVA_LABELS[type]}`,
    description: `Envie os dados para solicitar ${TIPO_RESERVA_LABELS[type].toLowerCase()} com a Transfer Fortaleza Tur.`,
    alternates: { canonical: `/reservas/${params.tipo}` },
    robots: { index: false, follow: false },
  };
}

export default function ReservationTypePage({ params, searchParams }: PageProps) {
  const type = slugs[params.tipo];
  if (!type || !TIPOS_RESERVA.includes(type)) notFound();

  return (
    <main className="min-h-screen bg-slate-50 pt-24">
      <Header />
      <section className="container mx-auto max-w-4xl px-4 py-8 sm:py-12">
        <Link href="/reservas" className="text-sm font-semibold text-primary-700 hover:text-primary-900">
          ← Voltar aos tipos de reserva
        </Link>
        <div className="mb-6 mt-5">
          <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary-700">Nova solicitação</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{TIPO_RESERVA_LABELS[type]}</h1>
          <p className="mt-2 text-slate-600">
            Preencha os dados e informe a cotação passada pelo consultor no WhatsApp. A equipe conferirá as informações antes de confirmar o serviço.
          </p>
        </div>
        <ReservationForm
          type={type}
          config={{ label: TIPO_RESERVA_LABELS[type], serviceLabel: serviceLabels[type] }}
          initialServiceId={searchParams?.servico || ""}
        />
      </section>
      <Footer />
    </main>
  );
}
