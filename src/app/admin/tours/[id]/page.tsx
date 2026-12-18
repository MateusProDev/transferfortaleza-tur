"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useRouter, useParams } from "next/navigation";
import toast from "react-hot-toast";
import ImageUpload from "@/components/ui/ImageUpload";
import ImageGalleryUpload from "@/components/ui/ImageGalleryUpload";
import { GalleryImage } from "@/types";
import { useTours } from "@/hooks/useApi";
import { DEFAULT_TOUR_FAQS } from "@/components/public/TourFAQ";
import type { TourFAQ } from "@/types";
import RichTextEditor from "@/components/admin/RichTextEditor";
import PackageLocationField from "@/components/admin/PackageLocationField";
import { getAdminApiError } from "@/lib/admin-api-client";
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

export default function EditTour() {
  const router = useRouter();
  const params = useParams();
  const { data: tours, refetch } = useTours(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { hasPendingUploads, trackUpload } = usePendingImageUploads();
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    seo: { title: "", description: "" },
    longDescription: "",
    location: "",
    duration: "",
    price: "",
    order: "",
    active: true,
    featured: false,
    mainImageUrl: "",
    mainImageAlt: "",
    galleryImages: [] as GalleryImage[],
    includesItems: "",
    excludesItems: "",
    faqs: DEFAULT_TOUR_FAQS,
    recommendedTourIds: [] as string[],
  });

  useEffect(() => {
    const fetchTour = async () => {
      try {
        const response = await fetch(`/api/tours/${params.id}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          if (response.status === 404) {
            toast.error("Tour não encontrado");
            router.push("/admin/tours");
            return;
          }
          throw new Error("Failed to fetch tour");
        }
        const tour = await response.json();
        setFormData({
          name: tour.name || "",
          slug: tour.slug || "",
          description: tour.description || "",
          seo: {
            title: tour.seo?.title || tour.metaTitle || tour.seoTitle || "",
            description: tour.seo?.description || tour.metaDescription || tour.seoDescription || "",
          },
          longDescription: tour.longDescription || "",
          location: tour.location || "",
          duration: tour.duration || "",
          price: tour.price !== undefined && tour.price !== null ? String(tour.price) : "",
          order: tour.order !== undefined && tour.order !== null ? String(tour.order) : "",
          active: tour.active ?? true,
          featured: tour.featured ?? false,
          mainImageUrl: tour.mainImageUrl || "",
          mainImageAlt: tour.mainImageAlt || "",
          galleryImages: Array.isArray(tour.galleryImages) ? tour.galleryImages.slice(0, 2) : [],
          includesItems: Array.isArray(tour.includesItems) ? tour.includesItems.join(", ") : "",
          excludesItems: Array.isArray(tour.excludesItems) ? tour.excludesItems.join(", ") : "",
          faqs: Array.isArray(tour.faqs) && tour.faqs.length ? tour.faqs : DEFAULT_TOUR_FAQS,
          recommendedTourIds: Array.isArray(tour.recommendedTourIds) ? tour.recommendedTourIds : [],
        });
      } catch (error) {
        toast.error("Erro ao carregar tour");
        router.push("/admin/tours");
      } finally {
        setLoading(false);
      }
    };

    fetchTour();
  }, [params.id, router]);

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
    setSaving(true);

    try {
      const payload = {
        ...formData,
        price: formData.price ? Number(formData.price) : undefined,
        order: formData.order ? Number(formData.order) : undefined,
        includesItems: formData.includesItems
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
        excludesItems: formData.excludesItems
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      };

      console.log("Payload enviado:", JSON.stringify(payload, null, 2));

      const response = await fetch(`/api/tours/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw await getAdminApiError(response, "Não foi possível atualizar o passeio.");

      toast.success("Passeio atualizado com sucesso");
      refetch();
      router.push("/admin/tours");
    } catch (error) {
      console.error("Error updating tour:", error);
      toast.error(error instanceof Error ? error.message : "Erro ao atualizar passeio");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Editar Passeio</h1>
        <p className="text-muted-foreground">Editar informações do passeio</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações do Passeio</CardTitle>
          <CardDescription>Atualize os detalhes do passeio</CardDescription>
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
                placeholder="ex: passeio-beach-park"
              />
              <p className="text-xs text-gray-500 mt-1">Gerado automaticamente a partir do nome. Espaços serão convertidos em hífens.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Descrição Curta</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
                rows={3}
              />
            </div>
            <CatalogSeoFields
              value={formData.seo}
              onChange={(seo) => setFormData((current) => ({ ...current, seo }))}
            />
            <div>
              <label className="block text-sm font-medium mb-2">Descrição Longa</label>
              <RichTextEditor
                label="Descrição longa do passeio"
                value={formData.longDescription}
                onChange={(longDescription) => setFormData({ ...formData, longDescription })}
              />
            </div>
            <PackageLocationField
              value={formData.location}
              onChange={(location) => setFormData((current) => ({ ...current, location }))}
            />
            <div>
              <label className="block text-sm font-medium mb-2">Duração</label>
              <input
                type="text"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                required
                className="w-full px-3 py-2 border rounded"
                placeholder="Ex: 4 horas"
              />
            </div>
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
            <ImageUpload
              label="Imagem Principal"
              currentImage={formData.mainImageUrl}
              currentAlt={formData.mainImageAlt}
              banner
              onUploadingChange={(uploading) => trackUpload("main", uploading)}
              onImageUpload={(url, alt) => setFormData((current) => ({ ...current, mainImageUrl: url, mainImageAlt: alt || current.mainImageAlt }))}
              onAltChange={(mainImageAlt) => setFormData((current) => ({ ...current, mainImageAlt }))}
            />
            <ImageGalleryUpload
              label="Imagens adicionais"
              images={formData.galleryImages}
              onImagesChange={(galleryImages) => setFormData((current) => ({ ...current, galleryImages }))}
              onUploadingChange={(index, uploading) => trackUpload(`gallery-${index}`, uploading)}
            />
            <p className="text-sm text-blue-800">
              A imagem de destaque das avaliações usada nas páginas de passeios e transfers é editada em{" "}
              <a className="font-medium underline" href="/admin/content?section=googleReviews">
                Textos e seções &gt; Avaliações do Google
              </a>
              .
            </p>
            <div>
              <label className="block text-sm font-medium mb-2">Itens Incluídos (separados por vírgula)</label>
              <textarea
                value={formData.includesItems}
                onChange={(e) => setFormData({ ...formData, includesItems: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                rows={3}
                placeholder="Ex: Almoço, Transporte, Guia turístico"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Itens Excluídos (separados por vírgula)</label>
              <textarea
                value={formData.excludesItems}
                onChange={(e) => setFormData({ ...formData, excludesItems: e.target.value })}
                className="w-full px-3 py-2 border rounded"
                rows={3}
                placeholder="Ex: Bebidas alcoólicas, Gorjetas"
              />
            </div>
            <div className="space-y-4 border-t pt-4">
              <div>
                <h2 className="text-lg font-semibold">Perguntas Frequentes</h2>
                <p className="text-sm text-muted-foreground">Edite as perguntas e respostas exibidas na página deste passeio.</p>
              </div>
              {formData.faqs.map((faq: TourFAQ, index: number) => (
                <div key={index} className="space-y-2 rounded border p-4">
                  <label className="block text-sm font-medium">Pergunta {index + 1}</label>
                  <input
                    type="text"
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
                </div>
              ))}
            </div>
            <div className="space-y-3 border-t pt-4">
              <div>
                <h2 className="text-lg font-semibold">Passeios recomendados</h2>
                <p className="text-sm text-muted-foreground">Escolha até 3 passeios para aparecerem nesta página.</p>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {(tours || []).filter((tour) => tour.id !== params.id).map((tour) => (
                  <label key={tour.id} className="flex items-center gap-2 rounded border p-3 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.recommendedTourIds.includes(tour.id)}
                      disabled={!formData.recommendedTourIds.includes(tour.id) && formData.recommendedTourIds.length >= 3}
                      onChange={(e) => {
                        const recommendedTourIds = e.target.checked
                          ? [...formData.recommendedTourIds, tour.id].slice(0, 3)
                          : formData.recommendedTourIds.filter((id) => id !== tour.id);
                        setFormData({ ...formData, recommendedTourIds });
                      }}
                      className="w-4 h-4"
                    />
                    <span>{tour.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-4">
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
                  checked={formData.featured}
                  onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  className="w-4 h-4"
                />
                <label className="text-sm font-medium">Destaque</label>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" disabled={saving || hasPendingUploads}>
                {saving ? "Salvando..." : hasPendingUploads ? "Enviando imagens..." : "Salvar Alterações"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/tours")}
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