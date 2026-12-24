import Link from "next/link";

import BestSellerSectionTitle from "./BestSellerSectionTitle";
import ProductItem from "@/components/Common/ProductItem";

import { getHomePicks } from "@/components/Home/pickProducts";

const BestSeller = async () => {
  const bestSellProducts = (await getHomePicks()).bestSellers;

  return (
    <section className="overflow-hidden scroll-mt-36" id="best-sellers">
      <div className="w-full px-4 mx-auto max-w-7xl sm:px-8 mb-16 xl:px-0">
        <BestSellerSectionTitle />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7.5">
          {bestSellProducts.length > 0 &&
            bestSellProducts.map((item, key) => (
              <ProductItem key={key} item={item} />
            ))}
        </div>

        <div className="text-center mt-12.5">
          <Link
            className="inline-flex font-medium text-custom-sm py-3 px-7 sm:px-12.5 rounded-lg border-gray-3 border bg-gray-1 text-dark-6 ease-out duration-200 hover:bg-green-bright hover:text-white hover:border-transparent"
            href="/shop"
          >
            View All
          </Link>
        </div>
      </div>
    </section>
  );
};

export default BestSeller;
