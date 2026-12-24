"use client";

import { Check, Eye, MessageCircle, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";

import WishlistButton from "../Wishlist/AddWishlistButton";

import { useModalContext } from "@/app/context/QuickViewModalContext";
import { useCart } from "@/hooks/useCart";
import { updateQuickView } from "@/redux/features/quickView-slice";
import { addItemToWishlist } from "@/redux/features/wishlist-slice";
import { AppDispatch } from "@/redux/store";
import { Product } from "@/types/product";
import { calculateDiscountPercentage } from "@/utils/calculateDiscountPercentage";
import { formatPrice } from "@/utils/formatePrice";
import { sendWhatsAppOrder } from "@/utils/whatsappOrder";

const iconButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-page text-dark transition hover:ring-1 hover:ring-brand-neon disabled:opacity-40";

const ProductItem = ({ item }: { item: Product }) => {
  const variant = item.productVariants.find((v) => v.isDefault);
  const image = variant?.image ?? "";
  const price = item.discountedPrice || item.price;
  const soldOut = item.quantity < 1;
  const url = `/products/${item.slug}`;

  const { openModal } = useModalContext();
  const dispatch = useDispatch<AppDispatch>();
  const { addItem, cartDetails } = useCart();
  const inCart = Object.values(cartDetails ?? {}).some((c) => c.id === item.id);

  const buyNow = () =>
    sendWhatsAppOrder([
      {
        id: item.id,
        title: item.title,
        slug: item.slug,
        price,
        quantity: 1,
        options: [variant?.color, variant?.size].filter(Boolean).join(", "),
      },
    ]);

  const addToCart = () => {
    // @ts-ignore
    addItem({
      id: item.id,
      name: item.title,
      price,
      currency: "kes",
      image,
      slug: item.slug,
      availableQuantity: item.quantity,
      color: variant?.color ?? "",
      size: variant?.size ?? "",
    });
    toast.success("Added to cart");
  };

  const quickView = () => {
    openModal();
    dispatch(
      updateQuickView({
        ...item,
        updatedAt: new Date(item.updatedAt).toISOString(),
      }),
    );
  };

  const addToWishlist = () => {
    dispatch(
      addItemToWishlist({
        id: item.id,
        title: item.title,
        slug: item.slug,
        image,
        price,
        quantity: item.quantity,
        color: variant?.color ?? "",
      }),
    );
  };

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-3">
      <div className="relative aspect-square rounded-xl bg-card">
        <Link aria-label={item.title} className="absolute inset-0" href={url}>
          <Image
            fill
            alt={item.title}
            className="object-contain p-5"
            sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
            src={image}
          />
        </Link>
        {!soldOut && !!item.discountedPrice && (
          <span className="absolute left-3 top-3 rounded-md bg-brand-neon px-2 py-1 text-xs font-semibold text-brand-black">
            {calculateDiscountPercentage(item.discountedPrice, item.price)}% off
          </span>
        )}
        <div className="absolute right-3 top-3">
          <WishlistButton handleItemToWishList={addToWishlist} item={item} />
        </div>
        <button
          aria-label="Quick view"
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-lg bg-page text-dark"
          type="button"
          onClick={quickView}
        >
          <Eye size={18} />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3">
        <h3 className="line-clamp-2 min-h-12 font-semibold text-dark">
          <Link href={url}>{item.title}</Link>
        </h3>
        <p className="mb-3 mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-bold text-dark">
            {formatPrice(price)}
          </span>
          {!!item.discountedPrice && (
            <span className="text-sm text-dark-4 line-through">
              {formatPrice(item.price)}
            </span>
          )}
        </p>

        <div className="mt-auto flex gap-2">
          <button
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-neon text-sm font-semibold text-brand-black transition hover:brightness-95 disabled:opacity-40"
            disabled={soldOut}
            type="button"
            onClick={buyNow}
          >
            {soldOut ? (
              "Out of stock"
            ) : (
              <>
                <MessageCircle size={18} /> Buy now
              </>
            )}
          </button>
          {inCart ? (
            <Link
              aria-label="In cart, go to checkout"
              className={iconButton}
              href="/checkout"
            >
              <Check size={18} />
            </Link>
          ) : (
            <button
              aria-label="Add to cart"
              className={iconButton}
              disabled={soldOut}
              type="button"
              onClick={addToCart}
            >
              <ShoppingCart size={18} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductItem;
