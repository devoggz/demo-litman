"use client";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectFade } from "swiper/modules";
// Import Swiper styles
import "swiper/css/pagination";
import "swiper/css";
import "swiper/css/effect-fade";
import Image from "next/image";
import Link from "next/link";

import { IHeroSlider } from "@/types/hero";

const HeroCarousel = ({ sliders }: { sliders: IHeroSlider[] }) => {
  return (
    <Swiper
      autoplay={{
        delay: 4500,
        disableOnInteraction: false,
      }}
      centeredSlides={true}
      className="hero-carousel h-full"
      effect="slide"
      fadeEffect={{
        crossFade: true,
      }}
      modules={[Autoplay, Pagination, EffectFade]}
      pagination={{
        clickable: true,
      }}
      spaceBetween={30}
      speed={800}
    >
      {sliders?.map((slider: IHeroSlider, key: number) => (
        <SwiperSlide key={key} className="h-full">
          <div className="flex flex-col-reverse items-center justify-center bg-card h-full sm:flex-row">
            <div className="max-w-[396px] py-10 sm:py-8 lg:py-24.5 pl-4 z-10 sm:pl-7.5 lg:pl-8">
              {!!slider.product?.discountedPrice && slider.product.discountedPrice < slider.product.price && (
                <p className="mb-5 text-3xl font-bold text-accent">
                  {Math.round((1 - slider.product.discountedPrice / slider.product.price) * 100)}% off
                </p>
              )}
              <h1 className="mb-3 text-xl font-semibold text-muted sm:text-3xl">
                <Link href={`/products/${slider.product?.slug}`}>{slider.product?.title}</Link>
              </h1>
              <p className="text-base text-muted">
                {slider?.product?.shortDescription?.slice(0, 100)}
              </p>
              <Link
                className="inline-flex py-3 mt-10 font-medium text-brand-black duration-200 ease-out rounded-lg text-custom-sm bg-brand-neon px-9 hover:bg-green-bright/50"
                href={`/products/${slider.product?.slug}`}
              >
                Shop Now
              </Link>
            </div>
            <div className="flex items-center justify-center">
              <Image
                alt={slider?.product?.title || "Product"}
                height={440}
                loading="eager"
                src={slider?.sliderImage || "/no-image.png"}
                width={340}
              />
            </div>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
};

export default HeroCarousel;
