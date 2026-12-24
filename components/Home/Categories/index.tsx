import { getCategories } from "@/components/get-api-data/category";
import CategoryCarouselArea from "@/components/Home/Categories//CategoryCarouselArea";

const Categories = async () => {
  const categories = await getCategories();

  return (
    <section className="overflow-hidden pt-5">
      <div className="w-full px-4 mx-auto max-w-7xl sm:px-8 xl:px-0">
        <div className="bg-card rounded-2xl p-4 sm:p-6">
          <CategoryCarouselArea categories={categories} />
        </div>
      </div>
    </section>
  );
};

export default Categories;
