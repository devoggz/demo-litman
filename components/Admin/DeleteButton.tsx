"use client";

import { useTransition } from "react";

import { deleteProduct } from "@/app/actions/products";

export default function DeleteButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [pending, start] = useTransition();

  return (
    <button
      className="font-semibold text-red disabled:opacity-50"
      disabled={pending}
      type="button"
      onClick={() => {
        if (
          window.confirm(
            `Delete "${title}"? Any home banner using it is removed too.`,
          )
        )
          start(() => {
            void deleteProduct(id);
          });
      }}
    >
      Delete
    </button>
  );
}
