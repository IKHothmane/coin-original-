"use client";

import { useEffect, useMemo, useRef, type ChangeEvent, type DragEvent, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Truck, ArrowUp, ArrowDown, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import type { AdminProductRecord } from "@/lib/products/types";
import { productSchema, type ProductFormData } from "@/lib/products/schema";
import {
  createInitialSizeStock,
  getBadgeConfig,
  getSizeLabelsByCategory,
  SHOE_SIZE_LABELS,
  CLOTHING_SIZE_LABELS,
  ACCESSORY_SIZE_LABELS,
  getStatusFromProduct,
  normalizeCategory,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  slugifyProductName,
} from "@/lib/products/utils";
import { MAX_PRODUCT_NAME, MAX_PRODUCT_DESCRIPTION, MAX_SIZE_LABEL, MAX_PRICE, MAX_PRODUCT_SIZES } from "@/lib/products/limits";
import { useAdminProductImages } from "@/components/use-admin-product-images";

export type ProductFormProps = {
  initialProduct?: AdminProductRecord;
  onSubmit: (data: ProductFormData) => Promise<void>;
  isSubmitting: boolean;
  submitLabel: string;
};

export function ProductForm({ initialProduct, onSubmit, isSubmitting, submitLabel }: ProductFormProps) {
  const isEditMode = Boolean(initialProduct);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetImageIndexRef = useRef<number | null>(null);

  const defaultValues: ProductFormData = useMemo(() => {
    if (initialProduct) {
      const normalizedCategory = normalizeCategory(initialProduct.category);
      const baseStock = createInitialSizeStock(normalizedCategory);
      const selectedSizes = initialProduct.sizes ?? [];

      return {
        slug: initialProduct.slug,
        brand: initialProduct.brand,
        category: normalizedCategory,
        name: initialProduct.name,
        priceValue: initialProduct.priceValue,
        compareAtPriceValue: initialProduct.compareAtPriceValue,
        description: initialProduct.description,
        image: initialProduct.image,
        gallery: initialProduct.gallery,
        stockBySize: {
          ...baseStock,
          ...initialProduct.stockBySize,
          ...selectedSizes.reduce<Record<string, number>>((accumulator, size) => {
            accumulator[size] = Math.max(initialProduct.stockBySize[size] ?? 0, 1);
            return accumulator;
          }, {}),
        },
        badge: initialProduct.badge,
        soldOut: initialProduct.soldOut,
        hidden: initialProduct.hidden,
        authenticityLabel: initialProduct.authenticityLabel,
        deliveryLabel: initialProduct.deliveryLabel,
        deliveryRegion: initialProduct.deliveryRegion,
      };
    }

    return {
      brand: "BLOC 212",
      category: "Vetements",
      name: "",
      priceValue: 0,
      description: "",
      image: "",
      gallery: [],
      stockBySize: createInitialSizeStock("Vetements"),
      authenticityLabel: "Original Authentique",
      deliveryLabel: "PAIEMENT A LA LIVRAISON",
      deliveryRegion: "MAROC",
    };
  }, [initialProduct]);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    getValues,
    control,
    formState: { errors },
  } = useForm<ProductFormData>({
    resolver: zodResolver(productSchema) as Resolver<ProductFormData>,
    defaultValues,
  });

  const category = useWatch({ control, name: "category" });
  const stockBySize = useWatch({ control, name: "stockBySize" });
  const soldOut = useWatch({ control, name: "soldOut" });
  const hidden = useWatch({ control, name: "hidden" });
  const badge = useWatch({ control, name: "badge" });
  const status = badge ? getStatusFromProduct({ soldOut: soldOut ?? false, badge }) : "Aucun";
  const [customSize, setCustomSize] = useState("");
  const addCustomSize = () => {
    const size = customSize.trim().toUpperCase();
    if (!size || size.length > MAX_SIZE_LABEL || ["__PROTO__", "CONSTRUCTOR", "PROTOTYPE"].includes(size)) return;
    if (!(size in (stockBySize ?? {})) && Object.keys(stockBySize ?? {}).length >= MAX_PRODUCT_SIZES) return;
    setValue("stockBySize", { ...(stockBySize ?? {}), [size]: stockBySize?.[size] || 1 }, { shouldValidate: true });
    setCustomSize("");
  };
  const sizeLabels = useMemo(() => getSizeLabelsByCategory(category ?? "Vetements"), [category]);

  const initialImageUrls = useMemo(
    () => (initialProduct?.gallery.length ? initialProduct.gallery.map((item) => item.src) : [initialProduct?.image ?? ""].filter(Boolean)),
    [initialProduct],
  );

  const {
    displayedUrls,
    primaryPreview,
    isProcessing,
    processError,
    addFiles,
    moveImage,
    removeImage,
  } = useAdminProductImages({
    initialImageUrls,
  });

  useEffect(() => {
    setValue("image", displayedUrls[0] ?? "", { shouldValidate: true });
    setValue(
      "gallery",
      displayedUrls.map((src, index) => ({ src, alt: `Produit image ${index + 1}` })),
      { shouldValidate: true },
    );
  }, [displayedUrls, setValue]);

  const watchedName = useWatch({ control, name: "name" });

  useEffect(() => {
    const currentGallery = getValues("gallery");
    if (currentGallery.length > 0 && watchedName) {
      setValue(
        "gallery",
        currentGallery.map((item, index) => ({
          ...item,
          alt: `${watchedName.trim() || "Produit"} image ${index + 1}`,
        })),
        { shouldValidate: false },
      );
    }
  }, [watchedName, setValue, getValues]);

  useEffect(() => {
    const nextStock = createInitialSizeStock(category ?? "Vetements");
    let hasChanged = false;

    const presets = [...SHOE_SIZE_LABELS, ...CLOTHING_SIZE_LABELS, ...ACCESSORY_SIZE_LABELS];
    Object.entries(stockBySize ?? {}).forEach(([size, quantity]) => {
      // Les tailles ajoutees a la main sont conservees.
      if (size in nextStock || (quantity > 0 && !presets.includes(size))) {
        nextStock[size] = quantity;
      }
    });

    const currentKeys = Object.keys(stockBySize ?? {});
    const nextKeys = Object.keys(nextStock);

    if (currentKeys.length !== nextKeys.length) {
      hasChanged = true;
    } else {
      hasChanged = nextKeys.some((size) => (stockBySize?.[size] ?? 0) !== nextStock[size]);
    }

    if (hasChanged) {
      setValue("stockBySize", nextStock, { shouldValidate: true });
    }
  }, [category, setValue, stockBySize]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return;
    void addFiles(event.target.files, targetImageIndexRef.current ?? undefined);
    targetImageIndexRef.current = null;
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.files.length > 0) {
      void addFiles(event.dataTransfer.files, displayedUrls.length > 0 ? 0 : undefined);
    }
  };

  const openFilePickerForIndex = (index?: number) => {
    targetImageIndexRef.current = typeof index === "number" ? index : null;
    fileInputRef.current?.click();
  };

  const handleStatusChange = (nextStatus: string) => {
    const config = getBadgeConfig(nextStatus);
    if (config) {
      setValue("badge", { label: config.label, tone: config.tone }, { shouldValidate: true });
      setValue("soldOut", config.soldOut ?? false, { shouldValidate: true });
    } else {
      setValue("badge", undefined, { shouldValidate: true });
      setValue("soldOut", false, { shouldValidate: true });
    }
  };

  const moveGalleryImage = (index: number, direction: "up" | "down") => {
    moveImage(index, direction);
  };

  const handleRemoveImage = (index: number) => {
    removeImage(index);
    const currentGallery = getValues("gallery");
    const newGallery = currentGallery.filter((_, i) => i !== index);
    setValue("gallery", newGallery, { shouldValidate: true });
    if (newGallery.length > 0) {
      setValue("image", newGallery[0].src, { shouldValidate: true });
    } else {
      setValue("image", "", { shouldValidate: true });
    }
  };

  const onFormSubmit = (data: ProductFormData) => {
    const payload: ProductFormData = {
      ...data,
      slug: isEditMode ? data.slug : slugifyProductName(data.name),
    };
    if (!payload.gallery.length) { setError("image", { message: "Ajoutez au moins une photo." }); return; }
    if (!payload.name.trim() || payload.priceValue <= 0) { setError("priceValue", { message: "Le nom et un prix positif sont obligatoires." }); return; }
    void onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit as never)} className="grid grid-cols-12 gap-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="col-span-12 md:col-span-5 min-w-0 space-y-4">
        <div
          role="button"
          tabIndex={0}
          onClick={() => openFilePickerForIndex(displayedUrls.length > 0 ? 0 : undefined)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openFilePickerForIndex(displayedUrls.length > 0 ? 0 : undefined);
            }
          }}
          className={`relative aspect-square w-full cursor-pointer overflow-hidden border-2 border-dashed border-[var(--border-soft)] bg-[var(--surface)] transition-colors hover:border-[#f5838a] ${
            primaryPreview ? "bg-[repeating-linear-gradient(45deg,#111_0,#111_14px,#1A1A1A_14px,#1A1A1A_28px)]" : ""
          }`}
        >
          {primaryPreview ? (
            <Image
              key={primaryPreview}
              src={primaryPreview}
              alt="Apercu du produit"
              fill
              sizes="(max-width: 1023px) 100vw, 40vw"
              className="object-contain"
            />
          ) : null}
          {isProcessing ? (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/70 px-6 text-center">
              <p className="font-mono text-xs uppercase text-white">Préparation des photos...</p>
            </div>
          ) : null}
          {!primaryPreview && !isProcessing ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/30 px-6 text-center">
              <ImagePlus size={52} className="mb-4 text-[var(--foreground)]" />
              <p className="font-mono text-xs uppercase text-[var(--foreground)]">Glisser & deposer</p>
              <p className="mt-1 text-xs text-[var(--foreground)]">PNG, JPG, WebP · 5 photos max. · compression automatique WebP (45 Ko cible)</p>
            </div>
          ) : null}
        </div>

        {errors.image ? (
          <p className="text-xs text-red-400">{errors.image.message}</p>
        ) : null}

        {processError ? (
          <div className="border border-red-500 bg-red-900/30 px-3 py-2 text-xs text-red-200">
            {processError}
          </div>
        ) : null}

        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => {
            const imageIndex = index + 1;
            const hasImage = displayedUrls[imageIndex];
            return (
              <div key={index} className="relative">
                <button
                  type="button"
                  onClick={() => openFilePickerForIndex(imageIndex)}
                  className={`relative aspect-square w-full overflow-hidden border-2 border-dashed border-[var(--border-soft)] transition-all hover:border-[#f5838a] ${
                    hasImage
                      ? "bg-[repeating-linear-gradient(45deg,#111_0,#111_14px,#1A1A1A_14px,#1A1A1A_28px)]"
                      : "bg-[var(--surface)]"
                  }`}
                >
                  {hasImage ? (
                    <>
                      <Image
                        key={displayedUrls[imageIndex]}
                        src={displayedUrls[imageIndex]}
                        alt={`Apercu supplementaire ${imageIndex}`}
                        fill
                        sizes="120px"
                        className="object-contain"
                      />
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemoveImage(imageIndex);
                        }}
                        className="absolute left-1 top-1 z-30 flex h-5 w-5 items-center justify-center border border-red-500/60 bg-red-900/70 text-red-400 transition-colors hover:bg-red-500 hover:text-white"
                        title="Supprimer l'image"
                      >
                        <X size={10} />
                      </button>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--foreground)]">
                      <ImagePlus size={22} />
                    </div>
                  )}
                </button>
                {hasImage && displayedUrls.length > 2 ? (
                  <div className="absolute -bottom-7 left-0 right-0 flex justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveGalleryImage(imageIndex, "up")}
                      disabled={index === 0}
                      className="flex h-5 w-5 items-center justify-center border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:border-[#f5838a] hover:text-[var(--primary-strong)] disabled:opacity-30"
                      title="Deplacer avant"
                    >
                      <ArrowUp size={10} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveGalleryImage(imageIndex, "down")}
                      disabled={index >= displayedUrls.length - 2}
                      className="flex h-5 w-5 items-center justify-center border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--foreground)] transition-colors hover:border-[#f5838a] hover:text-[var(--primary-strong)] disabled:opacity-30"
                      title="Deplacer apres"
                    >
                      <ArrowDown size={10} />
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="col-span-12 md:col-span-7 min-w-0 flex flex-col gap-4">
        <section className="relative overflow-hidden space-y-6 border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-sm">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:26px_26px]" />
          <div className="relative z-10 flex items-center gap-2">
            <span className="h-[2px] w-8 bg-[#f5838a]" />
            <h3 className="font-mono text-xs uppercase text-[var(--primary-strong)]">Informations de Base</h3>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-6">
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">Nom du Produit</label>
              <input
                type="text"
                {...register("name")}
                maxLength={MAX_PRODUCT_NAME}
                placeholder="ex: OVERSIZED TEE CASABLANCA"
                className="border-2 border-[var(--border-soft)] bg-transparent px-3 py-3 text-base text-[var(--foreground)] outline-none transition-all focus:border-[#f5838a] focus:shadow-[0_0_10px_rgba(255,181,158,0.2)]"
              />
              {errors.name ? <p className="text-xs text-red-400">{errors.name.message}</p> : null}
            </div>
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">Categorie</label>
              <input type="hidden" {...register("category")} />
              <div className="grid grid-cols-2 gap-2">
                {PRODUCT_CATEGORIES.map((productCategory) => {
                  const isActive = category === productCategory;

                  return (
                    <button
                      key={productCategory}
                      type="button"
                      onClick={() => setValue("category", productCategory, { shouldValidate: true })}
                      className={`border px-2 py-3 text-left [overflow-wrap:anywhere] font-mono text-xs uppercase transition-all ${
                        isActive
                          ? "border-[#f0404b] bg-[linear-gradient(135deg,#ffc2c6_0%,#e30613_100%)] text-[#3b1205] shadow-sm"
                          : "border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--foreground)] hover:border-[#f5838a] hover:text-[var(--primary-strong)]"
                      }`}
                    >
                      {productCategory}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-6">
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">Prix de Vente (MAD)</label>
              <div className="relative">
                <input
                  type="number"
                  {...register("priceValue")}
                  min={0}
                  max={MAX_PRICE}
                  placeholder="0.00"
                  className="w-full border-2 border-[var(--border-soft)] bg-transparent px-3 py-3 pr-16 text-base text-[var(--foreground)] outline-none transition-all focus:border-[#f5838a]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs text-[var(--primary-strong)]">
                  MAD
                </span>
              </div>
              {errors.priceValue ? <p className="text-xs text-red-400">{errors.priceValue.message}</p> : null}
            </div>
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">
                Prix Avant Solde (MAD)
              </label>
              <div className="relative">
                <input
                  type="number"
                  {...register("compareAtPriceValue")}
                  min={0}
                  max={MAX_PRICE}
                  placeholder="0.00"
                  className="w-full border-2 border-[var(--border-soft)] bg-transparent px-3 py-3 pr-16 text-base text-[var(--foreground)] outline-none transition-all focus:border-[#f5838a]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs text-[var(--primary-strong)]">
                  MAD
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">Statut Produit</label>
              <select
                value={status}
                onChange={(event) => handleStatusChange(event.target.value)}
                className="border-2 border-[var(--border-soft)] bg-[var(--surface-soft)] px-3 py-3 text-base text-[var(--foreground)] outline-none transition-all focus:border-[#f5838a]"
              >
                {PRODUCT_STATUSES.map((productStatus) => (
                  <option key={productStatus} value={productStatus}>
                    {productStatus}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-6">
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs uppercase text-[var(--foreground)]">Visibilite</label>
              <button
                type="button"
                onClick={() => setValue("hidden", !(hidden ?? false), { shouldValidate: true })}
                className={`border-2 px-3 py-3 text-center font-mono text-xs uppercase transition-all ${
                  hidden
                    ? "border-red-500 bg-red-900/30 text-red-400"
                    : "border-[#f5838a] bg-[#f5838a] text-[#5e1700]"
                }`}
              >
                {hidden ? "Produit Masque" : "Produit Visible"}
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-col gap-2">
            <label className="font-mono text-xs uppercase text-[var(--foreground)]">Description du Produit (optionnel)</label>
            <textarea
              rows={4}
              {...register("description")}
              maxLength={MAX_PRODUCT_DESCRIPTION}
              placeholder="Details sur la coupe, la matiere et l'inspiration..."
              className="border-2 border-[var(--border-soft)] bg-transparent px-3 py-3 text-base text-[var(--foreground)] outline-none transition-all focus:border-[#f5838a]"
            />
            {errors.description ? <p className="text-xs text-red-400">{errors.description.message}</p> : null}
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="h-[2px] w-8 bg-[#f5838a]" />
              <h3 className="font-mono text-xs uppercase text-[var(--primary-strong)]">Tailles</h3>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[...sizeLabels, ...Object.keys(stockBySize ?? {}).filter((size) => !sizeLabels.includes(size) && (stockBySize?.[size] ?? 0) > 0)].map((size) => {
                const isActive = (stockBySize?.[size] ?? 0) > 0;

                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() =>
                      setValue(
                        "stockBySize",
                        {
                          ...(stockBySize ?? {}),
                          [size]: isActive ? 0 : 1,
                        },
                        { shouldValidate: true },
                      )
                    }
                    className={`border px-3 py-3 text-center font-mono text-xs uppercase transition-all ${
                      isActive
                        ? "border-[#f0404b] bg-[linear-gradient(135deg,#ffc2c6_0%,#e30613_100%)] text-[#3b1205] shadow-sm"
                        : "border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--foreground)] hover:border-[#f5838a] hover:text-[var(--primary-strong)]"
                    }`}
                    aria-pressed={isActive}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                value={customSize}
                maxLength={MAX_SIZE_LABEL}
                onChange={(event) => setCustomSize(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomSize();
                  }
                }}
                placeholder="Autre taille (ex : 47, 4XL)"
                aria-label="Autre taille"
                className="h-11 min-w-0 flex-1 border border-[var(--border-soft)] bg-[var(--surface)] px-3 text-base"
              />
              <button type="button" onClick={addCustomSize} className="h-11 border border-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary)]">
                Ajouter
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                setValue(
                  "stockBySize",
                  {
                    ...(stockBySize ?? {}),
                    ...Object.fromEntries(sizeLabels.map((size) => [size, stockBySize?.[size] || 1])),
                  },
                  { shouldValidate: true },
                )
              }
              className="h-11 bg-[var(--primary)] text-sm font-semibold text-white"
            >
              Tout cocher
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4">
          <Link
            href="/coin/products"
            className="border border-white py-5 text-center font-[var(--font-display)] uppercase text-white transition-all hover:bg-white hover:text-black active:scale-95"
          >
            ANNULER
          </Link>
          <button
            type="submit"
            disabled={isSubmitting || isProcessing}
            className="border border-[#f0404b] bg-[linear-gradient(135deg,#ffc2c6_0%,#e30613_100%)] py-5 font-[var(--font-display)] uppercase text-[#5e1700] shadow-sm transition-all hover:brightness-110 active:scale-95"
          >
            {isSubmitting ? "ENREGISTREMENT..." : submitLabel}
          </button>
        </div>

        <div className="mt-8 flex justify-end">
          <div className="flex w-full max-w-xl flex-col gap-4 border border-[#f5838a] bg-[var(--surface)] px-6 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <Truck size={24} className="text-[var(--primary-strong)]" />
              <div>
                <p className="font-mono text-xs uppercase text-white">Compatible COD</p>
                <p className="text-xs text-[var(--foreground)]">Pret pour le paiement a la livraison au Maroc.</p>
              </div>
            </div>
            <div className="h-px bg-[var(--surface-soft)]" />
            <div className="flex items-center gap-2">
              <Truck size={18} className="text-[var(--primary-strong)]" />
              <span className="font-mono text-xs uppercase text-white">ORIGINE: MA</span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
