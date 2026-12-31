"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminPageIntro } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";
import { uploadProductImageUrlsToCloudinary } from "@/lib/cloudinary";
import type { ProductFormData } from "@/lib/products/schema";
import { slugifyProductName } from "@/lib/products/utils";
import { getProductRepository } from "@/lib/products/repository";

export default function AdminNewProductPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const handleSubmit = async (data: ProductFormData) => {
    setIsSubmitting(true);
    setSaveMessage("");

    const productSlug = slugifyProductName(data.name);
    const galleryUrls = data.gallery.map((item) => item.src);

    const uploadResult = await uploadProductImageUrlsToCloudinary(productSlug, galleryUrls);
    if (uploadResult.error) {
      setSaveMessage(uploadResult.error);
      setIsSubmitting(false);
      return;
    }

    const imageUrls = uploadResult.urls;

    const result = await getProductRepository().create({
      ...data,
      slug: productSlug,
      image: imageUrls[0],
      gallery: imageUrls.map((src, index) => ({
        src,
        alt: `${data.name.trim()} image ${index + 1}`,
      })),
    });

    if (result.error || !result.data) {
      setSaveMessage(result.error ?? "Impossible d'enregistrer le produit.");
      setIsSubmitting(false);
      return;
    }

    setSaveMessage("Produit enregistre.");
    setIsSubmitting(false);
    router.push(`/coin/products/edit?slug=${result.data.slug}`);
  };

  return (
    <>
      <div className="min-h-screen space-y-6 pb-24 pt-6">
        <AdminPageIntro
          eyebrow="Catalogue"
          title="Ajouter un produit"
          description="Ajoutez les photos, le prix et le stock. Le produit est enregistre dans D1."
          badge="Cloudflare D1"
        />

        <ProductForm
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          submitLabel="ENREGISTRER LE PRODUIT"
        />

        {saveMessage ? (
          <div className="mt-6 border border-[#f5838a] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[#ffdbd0]">
            {saveMessage}
          </div>
        ) : null}
      </div>
    </>
  );
}
