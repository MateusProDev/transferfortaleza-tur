import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";

export const metadata: Metadata = {
  title: "Política de reservas e cancelamento",
  description: "Entenda como funcionam as solicitações, confirmações, pagamentos e cancelamentos.",
};

export default function ReservationPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 pt-24">
      <Header />
      <article className="container mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-primary-700">Informações importantes</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Política de reservas e cancelamento</h1>
        <div className="mt-7 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 leading-7 text-slate-700 shadow-sm sm:p-8">
          <section>
            <h2 className="font-semibold text-slate-900">Solicitação e confirmação</h2>
            <p className="mt-2">O formulário registra uma solicitação. A reserva só será considerada confirmada depois que a agência revisar os dados e confirmar a disponibilidade diretamente com o responsável.</p>
          </section>
          <section>
            <h2 className="font-semibold text-slate-900">Valor e pagamento</h2>
            <p className="mt-2">O valor, a forma e as condições de pagamento são combinados com a agência pelo WhatsApp. O formulário não cobra, não processa pagamentos e não comprova pagamento.</p>
          </section>
          <section>
            <h2 className="font-semibold text-slate-900">Alterações e cancelamentos</h2>
            <p className="mt-2">Para alterar ou cancelar uma solicitação, entre em contato com a agência pelo canal usado na confirmação. Prazos, disponibilidade e eventuais condições de reembolso serão informados antes da confirmação do serviço.</p>
          </section>
          <section>
            <h2 className="font-semibold text-slate-900">Dados dos passageiros</h2>
            <p className="mt-2">Informe os dados necessários para organizar o atendimento e confira datas, horários, voos e endereços antes de enviar.</p>
          </section>
        </div>
        <Link href="/reservas" className="mt-6 inline-block font-semibold text-primary-700 underline">Ir para as reservas</Link>
      </article>
      <Footer />
    </main>
  );
}
