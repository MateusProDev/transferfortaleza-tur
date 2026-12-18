import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";

export const metadata: Metadata = {
  title: "Não foi possível registrar a solicitação",
  robots: "noindex, nofollow",
};

export default function ReservationFailurePage() {
  return (
    <main className="min-h-screen bg-slate-50 pt-24">
      <Header />
      <section className="container mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Não foi possível registrar</h1>
        <p className="mt-3 text-slate-600">Nenhum pagamento foi realizado. Tente enviar a solicitação novamente ou fale com a agência pelo WhatsApp.</p>
        <Link href="/reservas" className="mt-6 inline-flex rounded-lg bg-primary-700 px-5 py-3 font-semibold text-white hover:bg-primary-800">Voltar às reservas</Link>
      </section>
      <Footer />
    </main>
  );
}
