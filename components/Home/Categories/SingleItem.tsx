import React from "react";
import Link from "next/link";
import Image from "next/image";

import { Category } from "@/types/category";

type Props = {
  item: Category;
  active?: boolean;
  compact?: boolean;
};

const SingleItem = ({ item, active, compact }: Props) => {
  return (
    <Link aria-current={active ? "page" : undefined} href={active ? "/shop" : `/shop/${item.slug}`}>
      <div className={`category-item flex flex-col items-center rounded-lg transition-shadow ${compact ? "p-2" : "p-4"} ${active ? "ring-2 ring-inset ring-brand-neon" : ""}`}>
        <div className={`relative ${compact ? "mb-1.5 h-14 w-14" : "mb-3 h-24 w-24"}`}>
          <Image
            fill
            alt={item.title}
            className="object-contain"
            src={item.image}
          />
        </div>
        <h3 className={`text-center font-medium ${compact ? "text-xs" : "text-sm"}`}>{item.title}</h3>
        {/*{item.productCount > 0 && (*/}
        {/*    <p className="text-xs text-gray-500 mt-1">*/}
        {/*        {item.productCount} products*/}
        {/*    </p>*/}
        {/*)}*/}
      </div>
    </Link>
  );
};

export default SingleItem;
