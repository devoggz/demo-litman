"use client";
/* eslint-disable @next/next/no-img-element */

import { ChangeEvent, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";

import { saveProduct } from "@/app/actions/products";
import { button, input } from "@/components/Auth/AuthForm";

type Props = {
  categories: { id: number; title: string }[];
  product?: {
    id: string;
    title: string;
    price: number;
    discountedPrice: number | null;
    quantity: number;
    sku: string | null;
    description: string | null;
    categoryId: number | null;
    images: string[];
  };
};

// Resizes photos in the browser so uploads stay small and pages load fast
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.82),
  );

  if (!blob || blob.size >= file.size) return file;
  // Some browsers cannot write WebP and return PNG instead
  const extension = blob.type.split("/")[1];

  return new File([blob], file.name.replace(/\.\w+$/, `.${extension}`), {
    type: blob.type,
  });
}

function Save({ busy }: { busy: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button className={button} disabled={pending || busy} type="submit">
      {busy ? "Preparing images..." : pending ? "Saving..." : "Save product"}
    </button>
  );
}

export default function ProductForm({ categories, product }: Props) {
  const [state, action] = useFormState(
    saveProduct.bind(null, product?.id ?? null),
    { error: "" },
  );
  const [busy, setBusy] = useState(false);

  const prepare = async (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.currentTarget;

    setBusy(true);
    try {
      const list = new DataTransfer();

      for (const file of Array.from(field.files ?? []))
        list.items.add(await shrink(file));
      field.files = list.files;
    } catch {
      // Keep the originals; the server still checks them
    }
    setBusy(false);
  };

  const field = (
    label: string,
    name: string,
    value: string | number | null | undefined,
    type = "text",
    required = false,
  ) => (
    <label className="block text-sm font-semibold text-dark">
      {label}
      <input
        className={input}
        defaultValue={value ?? ""}
        min={type === "number" ? 0 : undefined}
        name={name}
        required={required}
        type={type}
      />
    </label>
  );

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-gray-3 bg-white p-6"
    >
      {field(
        "Title (start with the brand)",
        "title",
        product?.title,
        "text",
        true,
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {field("Price (KES)", "price", product?.price, "number", true)}
        {field(
          "Sale price",
          "discountedPrice",
          product?.discountedPrice,
          "number",
        )}
        {field("Stock", "quantity", product?.quantity ?? 1, "number")}
      </div>
      {field("SKU", "sku", product?.sku)}
      <label className="block text-sm font-semibold text-dark">
        Category
        <select
          className={input}
          defaultValue={product?.categoryId ?? ""}
          name="categoryId"
        >
          <option value="">None</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold text-dark">
        Description
        <textarea
          className={input}
          defaultValue={product?.description ?? ""}
          name="description"
          rows={4}
        />
      </label>
      {!!product?.images.length && (
        <div className="flex flex-wrap gap-3">
          {product.images.map((src) => (
            <label key={src} className="text-center text-sm text-dark">
              <img
                alt={product.title}
                className="h-28 w-28 rounded-lg border border-gray-3 object-contain"
                src={src}
              />
              <input name="remove" type="checkbox" value={src} /> Remove
            </label>
          ))}
        </div>
      )}
      <label className="block text-sm font-semibold text-dark">
        Add images (you can choose several, up to 8 in total)
        <input
          multiple
          accept="image/jpeg,image/png,image/webp"
          className={input}
          name="images"
          type="file"
          onChange={prepare}
        />
      </label>
      {field("Or image link", "imageUrl", "")}
      {state.error && (
        <p className="text-sm font-semibold text-red" role="alert">
          {state.error}
        </p>
      )}
      <Save busy={busy} />
    </form>
  );
}
