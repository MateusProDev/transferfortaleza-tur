import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CarFront, Hotel, PlaneLanding, PlaneTakeoff, Sparkles } from "lucide-react";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";

export const metadata: Metadata = {
  title: "Solicitar uma reserva",
  description: "Envie os dados da sua solicitação de passeio ou transfer à Transfer Fortaleza Tur.",
  alternates: { canonical: "/reservas" },
  robots: { index: false, follow: false },
};

const reservationOptions = [
  {
    href: "/reservas/passeio",
    title: "Passeio",
    description: "Informe o passeio, data, horários, local de saída e passageiros.",
    icon: Sparkles,
  },
  {
    href: "/reservas/transfer-chegada",
    title: "Transfer de chegada",
    description: "Organize o traslado do aeroporto até seu hotel ou endereço.",
    icon: PlaneLanding,
  },
  {
    href: "/reservas/transfer-chegada-e-saida",
    title: "Transfer de chegada e saída",
    description: "Envie os dados dos voos de chegada e de retorno em uma solicitação.",
    icon: PlaneTakeoff,
  },
  {
    href: "/reservas/transfer-saida",
    title: "Transfer de saída",
    description: "Informe o horário de saída do hotel e os dados do voo, se houver.",
    icon: CarFront,
  },
  {
    href: "/reservas/transfer-entre-hoteis",
    title: "Transfer entre hotéis",
    description: "Informe a rota, hospedagem de origem e destino.",
    icon: Hotel,
  },
];

export default function ReservationsPage() {
  return (
    <main className="min-h-screen bg-slate-50 pt-24">
      <Header />
      <section className="container mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-700">Transfer Fortaleza Tur</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Solicite sua reserva</h1>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Escolha o serviço e envie seus dados, incluindo o valor da cotação que recebeu pelo WhatsApp. A agência revisará a solicitação antes de confirmar o serviço.
          </p>
        </div>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reservationOptions.map((option) => (
            <article key={option.href} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <option.icon size={24} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{option.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{option.description}</p>
              <Link href={option.href} className="mt-5 inline-flex items-center gap-2 font-semibold text-primary-700 hover:text-primary-900">
                Reservar agora <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-slate-500">
          O envio registra uma solicitação e não realiza cobrança nem confirma a disponibilidade do serviço.
          Consulte a <Link href="/politica" className="font-medium text-primary-700 underline">política de reservas</Link>.
        </p>
      </section>
      <Footer />
    </main>
  );
}
