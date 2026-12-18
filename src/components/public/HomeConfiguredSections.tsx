"use client";

import Image from "next/image";
import { shouldOptimizeImage } from "@/lib/image-optimization";
import { normalizeBrazilianPhone } from "@/lib/phone";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { GoogleReviewsContent, SitePageCopy, SiteSettings } from "@/types";

type ContentRecord = Record<string, unknown>;

interface HomeConfiguredSectionsProps {
  services: unknown;
  differentials: unknown;
  imageCarousel: unknown;
  transferBeberibe: unknown;
  googleReviews: GoogleReviewsContent | null;
  settings: SiteSettings | null;
  copy?: Partial<SitePageCopy>;
}

function asRecord(value: unknown): ContentRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as ContentRecord
    : {};
}

function text(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function items(value: unknown): ContentRecord[] {
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function imageUrl(value: unknown): string {
  if (typeof value === "string") return value;
  const image = asRecord(value);
  return text(image.url, image.image, image.src);
}

function isActive(section: ContentRecord): boolean {
  return section.active !== false;
}

function whatsappHref(number: string, message: string): string {
  const digits = normalizeBrazilianPhone(number);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function TransferBeberibeSection({
  value,
  whatsappNumber,
  copy,
}: {
  value: unknown;
  whatsappNumber: string;
  copy?: Partial<SitePageCopy>;
}) {
  const section = asRecord(value);
  if (Object.keys(section).length === 0 || !isActive(section)) return null;

  const blocks = items(section.blocks ?? section.sections);
  const title = text(section.title, section.titulo, section.heading);
  const description = text(section.description, section.descricao, section.subtitle, section.subtitulo);
  const buttonText = text(section.whatsappButtonText, section.botaoWhatsappTexto)
    || copy?.transferBeberibeButtonFallback
    || "Consultar pelo WhatsApp";
  const number = text(section.whatsappNumber, whatsappNumber);
  const tripadvisorLink = text(section.tripadvisorLink);
  const contentBlocks = blocks.length > 0
    ? blocks
    : title || description
      ? [{ title, description }]
      : [];

  if (contentBlocks.length === 0 && !tripadvisorLink) return null;

  return (
    <section className="bg-sky-50 py-14">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-4xl">
          {contentBlocks.map((block, index) => {
            const blockTitle = text(block.title, block.titulo, block.heading);
            const blockDescription = text(block.description, block.descricao, block.subtitle, block.subtitulo);
            if (!blockTitle && !blockDescription) return null;

            return (
              <div className="mb-6 text-center last:mb-0" key={text(block.id) || `beberibe-${index}`}>
                {blockTitle && <h2 className="mb-3 text-3xl font-bold text-gray-900">{blockTitle}</h2>}
                {blockDescription && <p className="mx-auto max-w-3xl text-gray-700">{blockDescription}</p>}
              </div>
            );
          })}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {number && (
              <a
                href={whatsappHref(
                  number,
                  text(copy?.transferBeberibeWhatsappMessage)
                    || "Olá! Gostaria de saber mais sobre o Transfer Beberibe.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
              >
                {buttonText}
              </a>
            )}
            {tripadvisorLink && (
              <a
                href={tripadvisorLink}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-gray-400 px-6 py-3 font-semibold text-gray-800 hover:bg-white"
              >
                {copy?.transferBeberibeTripadvisorText || "Ver no TripAdvisor"}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomeConfiguredSections({
  services: servicesValue,
  differentials: differentialsValue,
  imageCarousel: imageCarouselValue,
  transferBeberibe,
  googleReviews,
  settings,
  copy,
}: HomeConfiguredSectionsProps) {
  const [expandedServices, setExpandedServices] = useState<Set<string>>(new Set());

  const toggleService = (id: string) => {
    setExpandedServices((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const services = asRecord(servicesValue);
  const differentials = asRecord(differentialsValue);
  const imageCarousel = asRecord(imageCarouselValue);
  const whatsappNumber = text(settings?.whatsappConfig?.number, settings?.contactInfo?.whatsapp);
  const serviceItems = items(services.services);
  const differentialItems = items(differentials.differentials);
  const gallery = (Array.isArray(imageCarousel.images) ? imageCarousel.images : [])
    .map((value, index) => {
      const image = asRecord(value);
      return {
        id: text(image.id) || `gallery-${index}`,
        url: imageUrl(value),
        alt: text(image.alt) || `Galeria de passeios ${index + 1}`,
      };
    })
    .filter((image) => image.url);
  const galleryRows = Array.from({ length: 3 }, (_, rowIndex) =>
    gallery.filter((_, imageIndex) => imageIndex % 3 === rowIndex)
  );
  const collage = asRecord(differentials.collageImages);
  const collageImages = Object.entries(collage)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([id, value]) => ({
      id,
      url: imageUrl(value),
      alt: text(asRecord(value).alt) || "Experiência turística em Fortaleza e região",
    }))
    .filter((image) => image.url);
  const reviewImages = [
    {
      url: googleReviews?.homeGoogleReviewsImage || "/avaliacao-google.jpg",
      alt: googleReviews?.homeGoogleReviewsImageAlt || "Avaliação excelente da Transfer Fortaleza Tur com mais de 260 avaliações no Google",
    },
    {
      url: googleReviews?.homeTripAdvisorImage || "/avaliacao-tripadvisor.jpg",
      alt: googleReviews?.homeTripAdvisorImageAlt || "Avaliação excelente da Transfer Fortaleza Tur com mais de 160 avaliações no TripAdvisor",
    },
  ];

  return (
    <>
      {isActive(services) && serviceItems.length > 0 && (
        <section className="bg-white py-14">
          <div className="container mx-auto px-4">
            <div className="mb-10 text-center">
              {text(services.badge) && <p className="mb-2 font-semibold uppercase text-primary-700">{text(services.badge)}</p>}
              <h2 className="mb-3 text-3xl font-bold text-gray-900 md:text-4xl">
                {text(services.title, copy?.servicesTitleFallback) || "Nossos serviços"}
              </h2>
              {text(services.subtitle) && <p className="mx-auto max-w-2xl text-gray-600">{text(services.subtitle)}</p>}
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {serviceItems.map((service, index) => {
                const title = text(service.title);
                const image = text(service.image);
                const link = text(service.link);
                const linkTarget = /^https?:\/\//i.test(link) ? "_blank" : undefined;
                const linkRel = linkTarget ? "noopener noreferrer" : undefined;
                const serviceId = text(service.id) || `service-${index}`;
                const isExpanded = expandedServices.has(serviceId);
                return (
                  <div
                    key={serviceId}
                    className="group overflow-hidden rounded-xl border border-gray-100 bg-gray-50 shadow-sm transition-transform hover:scale-105 hover:shadow-md"
                    style={service.color ? { borderTopColor: String(service.color), borderTopWidth: 4 } : undefined}
                  >
                    {image && (link ? (
                      <a href={link} target={linkTarget} rel={linkRel} className="block">
                        <div className="relative h-48">
                          <Image src={image} alt={text(service.alt) || title} fill unoptimized={!shouldOptimizeImage(image)} sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                        </div>
                      </a>
                    ) : (
                      <div className="relative h-48">
                        <Image src={image} alt={text(service.alt) || title} fill unoptimized={!shouldOptimizeImage(image)} sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                      </div>
                    ))}
                    <div className="p-5 flex flex-col h-full">
                      {link ? (
                        <a href={link} target={linkTarget} rel={linkRel} className="mb-2 block">
                          <h3 className="text-xl font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">{title}</h3>
                        </a>
                      ) : (
                        <h3 className="mb-2 text-xl font-semibold text-gray-900">{title}</h3>
                      )}
                      {text(service.description) && (
                        <div className="mb-4">
                          <p className={`text-gray-600 min-h-[40px] ${isExpanded ? '' : 'line-clamp-2'}`}>{text(service.description)}</p>
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              toggleService(serviceId);
                            }}
                            className="flex items-center mt-2 text-primary-600 text-xs font-medium"
                          >
                            {isExpanded ? (
                              <span className="flex items-center gap-1">
                                Ver menos <ChevronDown size={14} className="rotate-180" />
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                Ver mais <ChevronDown size={14} />
                              </span>
                            )}
                          </button>
                        </div>
                      )}
                      {link && (
                        <a
                          href={link}
                          target={linkTarget}
                          rel={linkRel}
                          className="mt-auto font-semibold text-primary-800 hover:text-primary-950 transition-colors"
                        >
                          {text(service.linkText)
                            || `${text(copy?.serviceLinkTextPrefix) || "Saiba mais sobre"} ${title}`}
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {isActive(differentials) && differentialItems.length > 0 && (
        <section className="bg-gray-50 py-14">
          <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-2 lg:items-center">
            <div>
              {text(differentials.badge) && <p className="mb-2 font-semibold uppercase text-primary-700">{text(differentials.badge)}</p>}
              <h2 className="mb-3 text-3xl font-bold text-gray-900 md:text-4xl">
                {text(differentials.title, copy?.differentialsTitleFallback) || "Diferenciais da Transfer Fortaleza Tur"}
              </h2>
              {text(differentials.description) && <p className="mb-7 text-gray-600">{text(differentials.description)}</p>}
              <div className="grid gap-5 sm:grid-cols-2">
                {differentialItems.map((item, index) => (
                  <article key={text(item.id) || `differential-${index}`} className="rounded-lg bg-white p-5 shadow-sm">
                    <h3 className="mb-2 font-semibold text-gray-900">{text(item.title)}</h3>
                    {text(item.description) && <p className="text-sm text-gray-600">{text(item.description)}</p>}
                  </article>
                ))}
              </div>
            </div>
            {collageImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {collageImages.map((image, index) => (
                  <div key={image.id} className={`relative min-h-36 overflow-hidden rounded-xl ${index === 0 ? "row-span-2 min-h-72" : ""}`}>
                    <Image src={image.url} alt={image.alt} fill unoptimized={!shouldOptimizeImage(image.url)} sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="container mx-auto mt-8 grid gap-4 px-4 sm:grid-cols-2 sm:gap-6">
            {reviewImages.map((image) => (
              <div key={image.url} className="relative aspect-[16/9] overflow-hidden rounded-xl bg-white shadow-sm">
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  unoptimized={!shouldOptimizeImage(image.url)}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="object-contain"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {isActive(imageCarousel) && gallery.length > 0 && (
        <section
          className="overflow-hidden bg-[var(--color-home-orange-bg)] py-12 sm:py-16"
          aria-label={text(copy?.imageCarouselLabel) || "Galeria de passeios"}
        >
          <div className="mb-8 px-4 text-center">
            {text(imageCarousel.badge) && (
              <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary-700">
                {text(imageCarousel.badge)}
              </p>
            )}
            <h2 className="text-3xl font-bold text-[var(--color-text-primary)] md:text-4xl">
              {text(imageCarousel.title, copy?.imageCarouselTitleFallback) || "Experiências em imagens"}
            </h2>
            {text(imageCarousel.subtitle) && (
              <p className="mx-auto mt-3 max-w-2xl text-[var(--color-text-secondary)]">
                {text(imageCarousel.subtitle)}
              </p>
            )}
          </div>
          <div className="space-y-4">
            {galleryRows.map((row, rowIndex) => {
              const sourceImages = row.length > 0 ? row : gallery;
              const rowImages = Array.from(
                { length: Math.max(1, Math.ceil(4 / sourceImages.length)) },
                () => sourceImages
              ).flat();
              const direction = rowIndex === 1 ? "left" : "right";
              const rowLabel = `Linha ${rowIndex + 1} da galeria`;

              return (
                <div
                  className="home-gallery-marquee"
                  aria-label={rowLabel}
                  key={`gallery-row-${rowIndex}`}
                >
                  <div className={`home-gallery-track home-gallery-track-${direction}`}>
                    {[0, 1].map((copy) => (
                      <div
                        className="home-gallery-group"
                        aria-hidden={copy === 1 ? true : undefined}
                        key={`gallery-row-${rowIndex}-copy-${copy}`}
                      >
                        {rowImages.map((image, imageIndex) => (
                          <div
                            className="home-gallery-card"
                            key={`${image.id}-${imageIndex}`}
                          >
                            <Image
                              src={image.url}
                              alt={copy === 0 ? image.alt : ""}
                              fill
                              unoptimized={!shouldOptimizeImage(image.url)}
                              sizes="(min-width: 1024px) 320px, 72vw"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <TransferBeberibeSection value={transferBeberibe} whatsappNumber={whatsappNumber} copy={copy} />
    </>
  );
}
