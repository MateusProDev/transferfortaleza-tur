export const TIPOS_RESERVA = [
  "passeio",
  "transfer_chegada",
  "transfer_chegada_saida",
  "transfer_saida",
  "transfer_entre_hoteis",
] as const;

export type TipoReserva = (typeof TIPOS_RESERVA)[number];
export type ReservaStatus = "pendente" | "confirmada" | "cancelada" | "concluida";
export type FormaPagamento = "Pix" | "Dinheiro" | "Cartao" | "Link" | "Outro";
export type StatusPagamento = "pendente" | "aprovado" | "recusado";

export interface PassageiroReserva {
  id: number;
  nome: string;
  documento: { tipo: "CPF" | "RG" | "Passaporte"; numero: string } | null;
  idade: string | null;
}

export interface Reserva {
  id: string;
  tipo: TipoReserva;
  status: ReservaStatus;
  servico: { id: string; nome: string };
  responsavel: {
    nome: string;
    email: string;
    ddi: string;
    telefone: string;
  };
  quantidades: { adultos: number; criancas: number; malas: number };
  passageiros: string;
  passageirosLista: PassageiroReserva[];
  cotacaoCliente?: number;
  pagamento: {
    forma: FormaPagamento;
    valorTotal: number | null;
    status: StatusPagamento;
  };
  observacoes?: string;
  detalhes: Record<string, string>;
  aceitouPolitica?: boolean;
  politicaAceitaEm?: unknown;
  aceitouPrivacidade?: boolean;
  privacidadeAceitaEm?: unknown;
  criadaEm?: unknown;
  atualizadaEm?: unknown;
}

export const RESERVA_STATUS_LABELS: Record<ReservaStatus, string> = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  concluida: "Concluída",
};

export const TIPO_RESERVA_LABELS: Record<TipoReserva, string> = {
  passeio: "Passeio",
  transfer_chegada: "Transfer de chegada",
  transfer_chegada_saida: "Transfer de chegada e saída",
  transfer_saida: "Transfer de saída",
  transfer_entre_hoteis: "Transfer entre hotéis",
};
