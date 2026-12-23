"use client";
/* eslint-disable @next/next/no-img-element */

import { useFormState, useFormStatus } from "react-dom";

import { saveProduct } from "@/app/actions/products";
import { button, input } from "@/components/Auth/AuthForm";
import Image from "next/image";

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
    image: string;
  };
};

function Save() {
  const { pending } = useFormStatus();

  return (
    <button className={button} disabled={pending} type="submit">
      {pending ? "Saving..." : "Save product"}
    </button>
  );
}

export default function ProductForm({ categories, product }: Props) {
  const [state, action] = useFormState(
    saveProduct.bind(null, product?.id ?? null),
    { error: "" },
  );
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
      {}
      {product?.image && (
        <Image
          alt={product.title}
          className="h-32 w-32 rounded-lg object-contain"
          src={product.image}
        />
      )}
      <label className="block text-sm font-semibold text-dark">
        Upload image (JPG, PNG or WebP, up to 2 MB)
        <input
          accept="image/jpeg,image/png,image/webp"
          className={input}
          name="image"
          type="file"
        />
      </label>
      {field("Or image link", "imageUrl", "")}
      {state.error && (
        <p className="text-sm font-semibold text-red" role="alert">
          {state.error}
        </p>
      )}
      <Save />
    </form>
  );
}
