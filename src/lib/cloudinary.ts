import { MAX_PHOTO_CHARS, MAX_PRODUCT_PHOTOS } from "./products/limits";

const cloudinaryCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const cloudinaryUploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const cloudinaryFolder = process.env.NEXT_PUBLIC_CLOUDINARY_FOLDER ?? "coin-original";
const cloudinaryUploadPathSegment = "/image/upload/";

type CloudinaryUploadResponse = {
  secure_url?: string;
};

export function isCloudinaryConfigured() {
  return Boolean(cloudinaryCloudName && cloudinaryUploadPreset);
}

export function getCloudinaryConfigErrorMessage() {
  return "Cloudinary n'est pas configure. Ajoute NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME et NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.";
}

export function getCloudinaryBackgroundRemovedUrl(url: string) {
  if (
    !url.includes("res.cloudinary.com") ||
    !url.includes(cloudinaryUploadPathSegment) ||
    url.includes("/e_background_removal/")
  ) {
    return url;
  }

  const [baseUrl, queryString] = url.split("?");
  const [prefix, suffix] = baseUrl.split(cloudinaryUploadPathSegment);

  if (!prefix || !suffix) {
    return url;
  }

  const transformedUrl = `${prefix}${cloudinaryUploadPathSegment}e_background_removal/f_png/${suffix}`;
  return queryString ? `${transformedUrl}?${queryString}` : transformedUrl;
}

export function getCloudinaryOriginalUrl(url: string) {
  if (!url.includes("res.cloudinary.com") || !url.includes(cloudinaryUploadPathSegment)) {
    return url;
  }

  const [baseUrl, queryString] = url.split("?");
  const [prefix, suffix] = baseUrl.split(cloudinaryUploadPathSegment);

  if (!prefix || !suffix) {
    return url;
  }

  const originalSuffix = suffix.replace(/^e_background_removal\/f_png\//, "");
  const originalUrl = `${prefix}${cloudinaryUploadPathSegment}${originalSuffix}`;
  return queryString ? `${originalUrl}?${queryString}` : originalUrl;
}

export async function uploadImagesToCloudinary(files: Array<File | Blob>, targetFolder?: string) {
  if (!isCloudinaryConfigured()) {
    return {
      data: null,
      error: getCloudinaryConfigErrorMessage(),
    };
  }

  try {
    const uploadedUrls: string[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", cloudinaryUploadPreset!);
      formData.append("folder", targetFolder ? `${cloudinaryFolder}/${targetFolder}` : cloudinaryFolder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        return {
          data: null,
          error: "Impossible d'envoyer l'image vers Cloudinary.",
        };
      }

      const payload = (await response.json()) as CloudinaryUploadResponse;

      if (!payload.secure_url) {
        return {
          data: null,
          error: "Cloudinary n'a retourne aucune URL d'image.",
        };
      }

      uploadedUrls.push(payload.secure_url);
    }

    return {
      data: uploadedUrls,
      error: null,
    };
  } catch {
    return {
      data: null,
      error: "Erreur reseau pendant l'envoi des images vers Cloudinary.",
    };
  }
}

function isDataUrl(url: string) {
  return url.startsWith("data:");
}

/** Environ 45 Ko par photo : assez net sur téléphone, léger pour la base. */

export async function compressForD1(url: string): Promise<string> {
  // Déjà assez légère : la réencoder ne ferait que perdre en qualité.
  if (/^data:image\/(?:webp|jpeg);base64,/.test(url) && url.length <= MAX_PHOTO_CHARS) return url;
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Image illisible. Choisissez un fichier JPG, PNG ou WebP."));
    image.src = url;
  });
  if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("Photo trop grande : maximum 40 megapixels.");
  if (!image.naturalWidth || !image.naturalHeight) throw new Error("Image invalide.");
  const canvas = document.createElement("canvas");
  const format = canvas.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
  for (const limit of [1200, 1000, 800, 640, 480, 360, 280, 200]) {
    const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Compression impossible.");
    if (format === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.7, 0.6, 0.5]) {
      const data = canvas.toDataURL(format, quality);
      if (/^data:image\/(?:webp|png|jpeg);base64,/.test(data) && data.length <= MAX_PHOTO_CHARS) return data;
    }
  }
  throw new Error("Image trop complexe pour D1. Reduisez sa taille ou utilisez une photo plus legere.");
}

async function dataUrlToBlob(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Impossible de lire l'image locale.");
  }
  return response.blob();
}

export async function uploadProductImageUrlsToCloudinary(
  productSlug: string,
  urls: string[],
): Promise<{ urls: string[]; error: string | null }> {
  if (!urls.length || urls.length > MAX_PRODUCT_PHOTOS) return { urls: [], error: "Ajoutez entre 1 et 5 photos." };
  try {
    const optimized: string[] = [];
    for (const url of urls) {
      const value = isDataUrl(url) ? await compressForD1(url) : url;
      if (!optimized.includes(value)) optimized.push(value);
    }
    urls = optimized;
    if (!isCloudinaryConfigured()) return { urls, error: null };

    // Keep gallery order, including existing URLs and newly uploaded images.
    const updated = [...urls];
    const positions = urls.flatMap((url, i) => isDataUrl(url) ? [i] : []);
    if (positions.length) {
      const files = await Promise.all(positions.map(i => dataUrlToBlob(urls[i])));
      const upload = await uploadImagesToCloudinary(files, productSlug);
      if (upload.error || !upload.data || upload.data.length !== positions.length)
        return { urls: [], error: upload.error ?? "Echec de l'upload Cloudinary." };
      positions.forEach((position, i) => { updated[position] = upload.data![i]; });
    }
    return { urls: updated, error: null };
  } catch (error) {
    return { urls: [], error: error instanceof Error ? error.message : "Impossible de preparer les images." };
  }
}
