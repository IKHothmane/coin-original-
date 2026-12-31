"use client";

import { useCallback, useRef, useState } from "react";

import { compressForD1 } from "@/lib/cloudinary";
import { MAX_PRODUCT_PHOTOS } from "@/lib/products/limits";

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

async function preparePhoto(file: File): Promise<string> {
  if (!/^(image\/(?:jpeg|png|webp))$/.test(file.type)) throw new Error("Formats acceptes : JPG, PNG et WebP.");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("Photo trop lourde : maximum 20 Mo avant compression.");
  const source = URL.createObjectURL(file);
  try { return await compressForD1(source); }
  finally { URL.revokeObjectURL(source); }
}

export function useAdminProductImages({ initialImageUrls = [] }: { initialImageUrls?: string[] }) {
  const [dataUrls, setDataUrls] = useState<string[]>(initialImageUrls);
  const busy = useRef(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);

  const addFiles = useCallback(async (files: FileList | File[], replaceIndex?: number) => {
    if (busy.current) return;
    const selected = Array.from(files);
    if (replaceIndex === undefined ? dataUrls.length + selected.length > MAX_PRODUCT_PHOTOS : selected.length > 1) {
      setProcessError("Maximum 5 photos par produit.");
      return;
    }
    if (selected.length === 0) return;
    if (typeof replaceIndex === "number" && (replaceIndex < 0 || replaceIndex > 4)) return;

    setProcessError(null);
    busy.current = true;
    setIsProcessing(true);
    try {
      const previews: string[] = [];
      // Treat one photo at a time to limit RAM on phones.
      for (const file of selected) previews.push(await preparePhoto(file));
      setDataUrls((current) => {
        if (typeof replaceIndex !== "number") return [...new Set([...current, ...previews])];
        const next = [...current];
        previews.forEach((preview, offset) => {
          next[Math.min(replaceIndex, current.length) + offset] = preview;
        });
        return [...new Set(next)].slice(0, MAX_PRODUCT_PHOTOS);
      });
    } catch (error) {
      setProcessError(error instanceof Error ? error.message : "Image illisible. Choisissez un fichier JPG, PNG ou WebP.");
    } finally {
      busy.current = false;
      setIsProcessing(false);
    }
  }, [dataUrls.length]);

  const moveImage = useCallback((index: number, target: number) => {
    if (index === target) return;
    setDataUrls((current) => {
      if (index < 0 || target < 0 || index >= current.length || target >= current.length) return current;
      const next = [...current];
      const [photo] = next.splice(index, 1);
      next.splice(target, 0, photo);
      return next;
    });
  }, []);

  const removeImage = useCallback((index: number) => {
    setDataUrls((current) => current.filter((_, i) => i !== index));
  }, []);

  return {
    displayedUrls: dataUrls,
    primaryPreview: dataUrls[0],
    isProcessing,
    processError,
    addFiles,
    moveImage,
    removeImage,
  };
}
