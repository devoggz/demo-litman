import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { siteUrl } from "@/config/url";
import { formatPrice } from "@/utils/formatePrice";
import { getProductBySlug } from "@/components/get-api-data/product";
import ProductPageClient from "@/components/Shop/ProductPageClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return {};
  const price = formatPrice(product.discountedPrice ?? product.price);
  const title = `${product.title} Price in Kenya - ${price}`;
  const description = `Buy ${product.title} for ${price} at Litman Technologies, Kakamega. Order on WhatsApp.`;
  const image = product.productVariants[0]?.image;

  return {
    title,
    description,
    alternates: { canonical: `/products/${slug}` },
    openGraph: { title, description, images: image ? [image] : undefined },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  // Serialize the product data to make it safe for client components
  const serializedProduct = {
    ...product,
    slug:
      typeof product.slug === "string" ? product.slug : String(product.slug),
    body: product.body ?? undefined, // Convert null to undefined
    discountedPrice: product.discountedPrice ?? undefined, // Convert null to undefined
    updatedAt:
      typeof product.updatedAt === "string"
        ? product.updatedAt
        : product.updatedAt.toISOString(),
    category: product.category
      ? {
          ...product.category,
          slug:
            typeof product.category.slug === "string"
              ? product.category.slug
              : String(product.category.slug),
        }
      : undefined,
    description: product.description ?? undefined, // Convert null to undefined
    sku: product.sku ?? undefined, // Convert null to undefined
    tags: product.tags ?? undefined, // Convert null to undefined
    offers: product.offers ?? undefined, // Convert null to undefined
  };

  const price = product.discountedPrice ?? product.price;
  // Lets Google show the price and stock under the search result
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.shortDescription || product.title,
    sku: product.sku ?? undefined,
    image: product.productVariants.map((v) =>
      new URL(v.image, siteUrl).toString(),
    ),
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${slug}`,
      priceCurrency: "KES",
      price,
      availability: `https://schema.org/${product.quantity > 0 ? "InStock" : "OutOfStock"}`,
    },
  };

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
        type="application/ld+json"
      />
      <ProductPageClient product={serializedProduct} />
    </>
  );
}
