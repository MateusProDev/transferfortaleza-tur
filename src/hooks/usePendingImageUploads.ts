"use client";

import { useCallback, useState } from "react";

export function usePendingImageUploads() {
  const [uploads, setUploads] = useState<ReadonlySet<string>>(() => new Set());

  const trackUpload = useCallback((id: string, uploading: boolean) => {
    setUploads((current) => {
      if (current.has(id) === uploading) return current;

      const next = new Set(current);
      if (uploading) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  return {
    hasPendingUploads: uploads.size > 0,
    trackUpload,
  };
}
