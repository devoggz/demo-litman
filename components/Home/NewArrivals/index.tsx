import NewArrivalTitle from "./NewArrivalTitle";

import ProductItem from "@/components/Common/ProductItem";
import { getHomePicks } from "@/components/Home/pickProducts";

const NewArrival = async () => {
  const newProducts = (await getHomePicks()).newArrivals;

  return (
    <section className="overflow-hidden pt-15 scroll-mt-36" id="new-arrivals">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 xl:px-0">
        <NewArrivalTitle />
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-6 sm:gap-x-7.5 sm:gap-y-9">
          {newProducts.map((item, key) => (
            <ProductItem key={key} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default NewArrival;
