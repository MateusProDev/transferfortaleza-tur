"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ImageUpload from "@/components/ui/ImageUpload";
import ImageGalleryUpload from "@/components/ui/ImageGalleryUpload";
import { GalleryImage, TourFAQ } from "@/types";
import { useTransfers } from "@/hooks/useApi";
import RichTextEditor from "@/components/admin/RichTextEditor";
import PackageLocationField from "@/components/admin/PackageLocationField";
import { getAdminApiError } from "@/lib/admin-api-client";
import { getTransferCreateValidationError } from "@/lib/catalog-validation";
import { usePendingImageUploads } from "@/hooks/usePendingImageUploads";
import CatalogSeoFields from "@/components/admin/CatalogSeoFields";

// Função para gerar slug amigável
function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-z0-9\s-]/g, '') // Remove caracteres especiais
    .trim()
    .replace(/\s+/g, '-') // Substitui espaços por hífens
    .replace(/-+/g, '-'); // Remove hífens duplicados
}

export default function NewTransfer() {
  const router = useRouter();
  const { data: transfers, refetch } = useTransfers(false);
  const [loading, setLoading] = useState(false);
  const { hasPendingUploads, trackUpload } = usePendingImageUploads();
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    seo: { title: "", description: "" },
    longDescription: "",
    location: "",
    price: "",
    order: "",
    capacity: "",
    vehicleType: "",
    active: true,
    featuredOnHome: false,
    imageUrl: "",
    imageAlt: "",
    galleryImages: [] as GalleryImage[],
    includesItems: "",
    excludesItems: "",
    faqs: [] as TourFAQ[],
    recommendedTransferIds: [] as string[],
  });

  // Gera slug automaticamente quando o nome é alterado
  useEffect(() => {
    if (formData.name) {
      setFormData((current) => current.slug
        ? current
        : { ...current, slug: generateSlug(current.name) });
    }
  }, [formData.name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPendingUploads) {
      toast.error("Aguarde o envio de todas as imagens terminar.");
      return;
    }
    const validationError = getTransferCreateValidationError({
      ...formData,
      capacity: Number(formData.capacity),
    });
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setLoading(true);

    try {
      const response = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
          seo: formData.seo,
          longDescription: formData.longDescription,
          location: formData.location,
          price: formData.price ? Number(formData.price) : undefined,
          order: formData.order ? Number(formData.order) : undefined,
          capacity: parseInt(formData.capacity),
          vehicleType: formData.vehicleType,
          imageUrl: formData.imageUrl,
          imageAlt: formData.imageAlt,
          galleryImages: formData.galleryImages,
          active: formData.active,
          featuredOnHome: formData.featuredOnHome,
          includesItems: formData.includesItems.split(",").map((item) => item.trim()).filter(Boolean),
          excludesItems: formData.excludesItems.split(",").map((item) => item.trim()).filter(Boolean),
          faqs: formData.faqs.filter((faq) => faq.question.trim() && faq.answer.trim()),
          recommendedTransferIds: formData.recommendedTransferIds,
        }),
      });

      if (!response.ok) throw await getAdminApiError(response, "Não foi possível criar o transfer.");

      toast.success("Transfer criado com sucesso");
      refetch();
      router.push("/admin/transfers");
    } catch (error) {
      console.error("Error creating transfer:", error);
      toast.error(error instanceof Error ? error.message : "Erro ao criar transfer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Novo Transfer</h1>
        <p className="text-muted-foreground">Criar um novo transfer</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações do Transfer</CardTitle>
          <CardDescription>Preencha os detalhes do transfer</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nome</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">URL amigável (slug)</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: generateSlug(e.target.value) })}
                className="w-full px-3 py-2 border rounded"
                placeholder="ex: transfer-beberibe-praia-das-fontes"
              />
              <p className="text-xs text-gray-500 mt-1">Gerado automaticamente a partir do nome. Espaços serão convertidos em hífens.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Descrição</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
                rows={4}
              />
            </div>
            <CatalogSeoFields
              value={formData.seo}
              onChange={(seo) => setFormData((current) => ({ ...current, seo }))}
            />
            <div>
              <label className="block text-sm font-medium mb-2">Descrição completa</label>
              <RichTextEditor
                label="Descrição completa do transfer"
                value={formData.longDescription}
                onChange={(longDescription) => setFormData({ ...formData, longDescription })}
              />
            </div>
            <PackageLocationField
              value={formData.location}
              onChange={(location) => setFormData((current) => ({ ...current, location }))}
            />
            <div>
              <label className="block text-sm font-medium mb-2">Preço (opcional)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Ordem de exibição</label>
              <input
                type="number"
                min="0"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: e.target.value })}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Capacidade (pessoas)</label>
              <input
                type="number"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
                placeholder="Ex: 4"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Tipo de Veículo</label>
              <input
                type="text"
                value={formData.vehicleType}
                onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
                placeholder="Ex: Sedan, SUV, Van"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">O que está incluído (separado por vírgulas)</label>
              <textarea
                value={formData.includesItems}
                onChange={(e) => setFormData({ ...formData, includesItems: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                rows={3}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">O que não está incluído (separado por vírgulas)</label>
              <textarea
                value={formData.excludesItems}
                onChange={(e) => setFormData({ ...formData, excludesItems: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                rows={3}
              />
            </div>
            <div className="space-y-4 border-t pt-4">
              <div>
                <h2 className="text-lg font-semibold">Perguntas frequentes deste transfer</h2>
                <p className="text-sm text-muted-foreground">Inclua respostas específicas deste serviço. Perguntas gerais do site continuam aparecendo se esta lista ficar vazia.</p>
              </div>
              {formData.faqs.map((faq, index) => (
                <div key={index} className="space-y-2 rounded border p-4">
                  <label className="block text-sm font-medium">Pergunta {index + 1}</label>
                  <input
                    value={faq.question}
                    onChange={(e) => {
                      const faqs = [...formData.faqs];
                      faqs[index] = { ...faqs[index], question: e.target.value };
                      setFormData({ ...formData, faqs });
                    }}
                    className="w-full px-3 py-2 border rounded"
                  />
                  <label className="block text-sm font-medium">Resposta</label>
                  <textarea
                    value={faq.answer}
                    onChange={(e) => {
                      const faqs = [...formData.faqs];
                      faqs[index] = { ...faqs[index], answer: e.target.value };
                      setFormData({ ...formData, faqs });
                    }}
                    className="w-full px-3 py-2 border rounded"
                    rows={3}
                  />
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, faqs: formData.faqs.filter((_, faqIndex) => faqIndex !== index) })}
                    className="text-sm text-destructive hover:underline"
                  >
                    Remover pergunta
                  </button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormData({ ...formData, faqs: [...formData.faqs, { question: "", answer: "" }] })}
              >
                Adicionar pergunta
              </Button>
            </div>
            <ImageUpload
              label="Imagem do Veículo (obrigatória)"
              currentImage={formData.imageUrl}
              currentAlt={formData.imageAlt}
              banner
              onUploadingChange={(uploading) => trackUpload("main", uploading)}
              onImageUpload={(url, alt) => setFormData((current) => ({ ...current, imageUrl: url, imageAlt: alt || current.imageAlt }))}
              onAltChange={(imageAlt) => setFormData((current) => ({ ...current, imageAlt }))}
            />
            <ImageGalleryUpload
              label="Imagens adicionais"
              images={formData.galleryImages}
              onImagesChange={(galleryImages) => setFormData((current) => ({ ...current, galleryImages }))}
              onUploadingChange={(index, uploading) => trackUpload(`gallery-${index}`, uploading)}
            />
            <div className="space-y-3 border-t pt-4">
              <h2 className="text-lg font-semibold">Transfers recomendados</h2>
              <div className="grid gap-2 md:grid-cols-2">
                {(transfers || []).map((item) => (
                  <label key={item.id} className="flex items-center gap-2 rounded border p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.recommendedTransferIds.includes(item.id)}
                      disabled={!formData.recommendedTransferIds.includes(item.id) && formData.recommendedTransferIds.length >= 3}
                      onChange={(e) => {
                        const recommendedTransferIds = e.target.checked
                          ? [...formData.recommendedTransferIds, item.id].slice(0, 3)
                          : formData.recommendedTransferIds.filter((id) => id !== item.id);
                        setFormData({ ...formData, recommendedTransferIds });
                      }}
                      className="w-4 h-4"
                    />
                    <span>{item.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.active}
                onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                className="w-4 h-4"
              />
              <label className="text-sm font-medium">Ativo</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.featuredOnHome}
                disabled={!formData.featuredOnHome && (transfers || []).filter((item) => item.featuredOnHome).length >= 3}
                onChange={(e) => setFormData({ ...formData, featuredOnHome: e.target.checked })}
                className="w-4 h-4"
              />
              <label className="text-sm font-medium">Exibir na página inicial (até 3 transfers)</label>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" disabled={loading || hasPendingUploads}>
                {loading ? "Criando..." : hasPendingUploads ? "Enviando imagens..." : "Criar Transfer"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/transfers")}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
