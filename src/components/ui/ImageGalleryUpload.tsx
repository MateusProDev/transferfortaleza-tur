"use client";

import { useRef } from "react";
import ImageUpload from "@/components/ui/ImageUpload";
import { GalleryImage } from "@/types";

interface ImageGalleryUploadProps {
  images: GalleryImage[];
  onImagesChange: (images: GalleryImage[]) => void;
  onUploadingChange?: (index: number, uploading: boolean) => void;
  label: string;
  maxImages?: number;
}

export default function ImageGalleryUpload({
  images,
  onImagesChange,
  onUploadingChange,
  label,
  maxImages = 2,
}: ImageGalleryUploadProps) {
  const slots = Array.from({ length: maxImages }, (_, index) => images[index]);
  const imagesRef = useRef(images);
  imagesRef.current = images;

  const updateImage = (index: number, url: string, alt?: string) => {
    const nextImages = [...imagesRef.current];
    if (url) {
      nextImages[index] = {
        id: nextImages[index]?.id || `${Date.now()}-${index}`,
        url,
        alt: alt ?? nextImages[index]?.alt ?? "",
        order: index,
      };
    } else {
      nextImages.splice(index, 1);
    }
    const normalizedImages = nextImages
      .slice(0, maxImages)
      .map((image, imageIndex) => ({ ...image, order: imageIndex }));
    imagesRef.current = normalizedImages;
    onImagesChange(normalizedImages);
  };

  const updateAlt = (index: number, alt: string) => {
    const nextImages = [...imagesRef.current];
    if (!nextImages[index]) return;
    nextImages[index] = { ...nextImages[index], alt };
    const normalizedImages = nextImages
      .slice(0, maxImages)
      .map((image, imageIndex) => ({ ...image, order: imageIndex }));
    imagesRef.current = normalizedImages;
    onImagesChange(normalizedImages);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">Adicione até {maxImages} imagens adicionais (máximo de 3 com a principal)</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {slots.map((image, index) => (
          <ImageUpload
            key={image?.id || `gallery-slot-${index}`}
            label={`Imagem ${index + 1}`}
            currentImage={image?.url}
            currentAlt={image?.alt || ""}
            banner
            onUploadingChange={(uploading) => onUploadingChange?.(index, uploading)}
            onImageUpload={(url, alt) => updateImage(index, url, alt)}
            onAltChange={(alt) => updateAlt(index, alt)}
          />
        ))}
      </div>
    </div>
  );
}