import type { Tour, Transfer } from "@/types";

export function getTourSeoMetadata(tour: Pick<Tour, "name" | "description" | "seo">) {
  const title = tour.seo?.title.trim()
    || (tour.name.length > 50 ? `${tour.name.substring(0, 50)}...` : tour.name);
  const description = tour.seo?.description.trim()
    || (tour.description
      ? tour.description.length > 140
        ? `${tour.description.substring(0, 140)}... Reserve agora!`
        : `${tour.description} Reserve agora!`
      : `Reserve ${tour.name} em Fortaleza. Passeio turístico com guia, transporte inclusivo. Garantia de satisfação. Reserve agora!`);

  return { title, description };
}

export function getTransferSeoMetadata(transfer: Pick<Transfer, "name" | "description" | "seo">) {
  return {
    title: transfer.seo?.title.trim() || transfer.name,
    description: transfer.seo?.description.trim()
      || transfer.description
      || `Solicite um orçamento para ${transfer.name} com a Transfer Fortaleza Tur.`,
  };
}
