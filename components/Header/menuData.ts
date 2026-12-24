const shop = "/shop";

export const categoryLinks = [
  { title: "Power & Charging", path: "/shop/power" },
  { title: "Audio", path: "/shop/audio" },
  { title: "Smartwatches", path: "/shop/watches" },
  { title: "Accessories", path: "/shop/accessories" },
  { title: "Personal Care", path: "/shop/care" },
  { title: "Home Appliances", path: "/shop/appliances" },
];

export const brandLinks = ["Oraimo", "Itel", "Tecno"].map((title) => ({
  title,
  path: `${shop}?brand=${title.toLowerCase()}`,
}));

export const mainLinks = [
  { title: "Phones", path: "/shop/mobile" },
  { title: "Laptops", path: "/shop/laptops" },
  { title: "All Products", path: shop },
  { title: "New Arrivals", path: "/#new-arrivals" },
  { title: "Best Sellers", path: "/#best-sellers" },
];

export const PHONE = "+254 701 699 766";
