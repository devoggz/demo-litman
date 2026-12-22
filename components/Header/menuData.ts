const shop = "/shop-with-sidebar";

export const categoryLinks = [
  { title: "Power & Charging", path: "/category/power" },
  { title: "Audio", path: "/category/audio" },
  { title: "Smartwatches", path: "/category/watches" },
  { title: "Accessories", path: "/category/accessories" },
  { title: "Personal Care", path: "/category/care" },
  { title: "Home Appliances", path: "/category/appliances" },
];

export const brandLinks = ["Oraimo", "Itel", "Tecno"].map((title) => ({
  title,
  path: `${shop}?brand=${title.toLowerCase()}`,
}));

export const mainLinks = [
  { title: "Phones", path: "/category/mobile" },
  { title: "Laptops", path: "/category/laptops" },
  { title: "All Products", path: shop },
  { title: "New Arrivals", path: "/#new-arrivals" },
  { title: "Best Sellers", path: "/#best-sellers" },
];

export const PHONE = "+254 701 699 766";
