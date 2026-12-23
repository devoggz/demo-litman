"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { brandLinks, categoryLinks, mainLinks, PHONE } from "./menuData";
import {
  CartIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from "./icons";

import { useCart } from "@/hooks/useCart";
import { HeaderSetting } from "@/types/header-setting";
import { useAppSelector } from "@/redux/store";

const badge =
  "absolute -top-1 -right-1 h-[18px] min-w-[18px] rounded-full bg-brand-neon px-1 text-[10px] font-bold text-brand-black inline-flex items-center justify-center";
const iconButton =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-soft hover:text-accent";

const searchCategories = [
  { title: "Phones & Tablets", path: "/category/mobile" },
  { title: "Laptops & PC", path: "/category/laptops" },
  ...categoryLinks,
];

function Search() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    router.push(`/shop-with-sidebar?${params}`);
  };

  return (
    <form
      className="header-search flex h-11 w-full items-center rounded-full border border-line bg-page p-1 transition focus-within:border-brand-neon"
      role="search"
      onSubmit={submit}
    >
      <select
        aria-label="Category"
        className="h-full w-28 shrink-0 cursor-pointer truncate border-0 border-r border-line bg-transparent py-0 pl-3 pr-7 text-xs font-semibold text-ink sm:w-44 sm:text-sm"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="">All Categories</option>
        {searchCategories.map((c) => (
          <option key={c.path} value={c.path.split("/").pop()}>
            {c.title}
          </option>
        ))}
      </select>
      <input
        aria-label="Search products"
        className="min-w-0 flex-1 border-0 bg-transparent px-3 text-base text-ink placeholder:text-dark-3 lg:text-sm"
        enterKeyHint="search"
        placeholder="Search products..."
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button
        aria-label="Search"
        className="inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-full bg-brand-neon text-brand-black [&_svg]:h-5 [&_svg]:w-5"
        type="submit"
      >
        <SearchIcon />
      </button>
    </form>
  );
}

function Group({
  title,
  links,
  onSelect,
}: {
  title: string;
  links: { title: string; path: string }[];
  onSelect: () => void;
}) {
  return (
    <details className="border-b border-gray-3" open={title === "Categories"}>
      <summary className="cursor-pointer px-4 py-3 text-sm font-bold uppercase text-ink marker:text-brand-neon">
        {title}
      </summary>
      {links.map((l) => (
        <Link
          key={l.path}
          className="block px-6 py-3 text-sm text-brand-black hover:bg-soft hover:text-accent"
          href={l.path}
          onClick={onSelect}
        >
          {l.title}
        </Link>
      ))}
    </details>
  );
}

function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");

    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  };

  return (
    <button
      aria-label="Toggle light or dark mode"
      className={iconButton}
      type="button"
      onClick={toggle}
    >
      <span aria-hidden className="text-xl dark:hidden">
        ☾
      </span>
      <span aria-hidden className="hidden text-xl dark:inline">
        ☀
      </span>
    </button>
  );
}

const MainHeader = ({ headerData }: { headerData?: HeaderSetting | null }) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { handleCartClick, cartCount } = useCart();
  const wishlistCount = useAppSelector(
    (state) => state.wishlistReducer.items,
  )?.length;
  const logo = headerData?.headerLogo || "/images/logo/logo.svg";

  const closeAll = () => {
    setOpen(false);
  };

  useEffect(closeAll, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAll();

    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className="fixed left-0 top-0 z-50 w-full bg-card shadow-sm">
        <div className="hidden bg-brand-black text-white lg:block">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 text-xs font-medium sm:px-8 xl:px-1">
            <p>{headerData?.headerText || "Free delivery around Kakamega"}</p>
            <a
              className="text-brand-neon hover:underline"
              href={`tel:${PHONE.replace(/\s/g, "")}`}
            >
              Call us: {PHONE}
            </a>
          </div>
        </div>

        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-8 lg:h-16 lg:gap-10 xl:px-0">
          <button
            aria-expanded={open}
            aria-label="Open menu"
            className={`${iconButton} -ml-2.5 lg:hidden`}
            type="button"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
          </button>
          <Link className="shrink-0" href="/">
            <Image
              priority
              alt="Logo"
              className="dark:hidden h-10 w-auto lg:h-12"
              height={48}
              src={logo}
              width={120}
              onError={(e) => {
                const fallbackLogo = "/images/logo/logo.svg";

                if (!e.currentTarget.src.endsWith(fallbackLogo))
                  e.currentTarget.src = fallbackLogo;
              }}
            />
            <Image
              priority
              alt="Logo"
              className="hidden dark:block h-10 w-auto lg:h-12"
              height={48}
              src="/images/logo/litman-dark.svg"
              width={120}
            />
          </Link>
          <div className="mx-auto hidden max-w-2xl flex-1 lg:block">
            <Search />
          </div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <ThemeToggle />
            <Link aria-label="Account" className={iconButton} href="/account">
              <UserIcon />
            </Link>
            <Link aria-label="Wishlist" className={iconButton} href="/wishlist">
              <HeartIcon />
              <span className={badge}>{wishlistCount || 0}</span>
            </Link>
            <button
              aria-label="Cart"
              className={iconButton}
              type="button"
              onClick={() => handleCartClick()}
            >
              <CartIcon />
              <span className={badge}>{cartCount || 0}</span>
            </button>
          </div>
        </div>

        <div className="px-4 pb-2 sm:px-8 lg:hidden">
          <Search />
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            aria-label="Close menu overlay"
            className="absolute inset-0 bg-brand-black/70"
            type="button"
            onClick={closeAll}
          />
          <div className="relative flex h-full w-[85%] max-w-xs flex-col overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b-2 border-brand-neon p-3">
              <Image
                alt="Logo"
                className="dark:hidden h-10 w-auto"
                height={40}
                src={logo}
                width={100}
                onError={(e) => {
                  const fallbackLogo = "/images/logo/logo.svg";

                  if (!e.currentTarget.src.endsWith(fallbackLogo))
                    e.currentTarget.src = fallbackLogo;
                }}
              />
              <Image
                alt="Logo"
                className="hidden dark:block h-10 w-auto"
                height={40}
                src="/litman-dark.png"
                width={100}
              />
              <button
                aria-label="Close menu"
                className={iconButton}
                type="button"
                onClick={closeAll}
              >
                <CloseIcon />
              </button>
            </div>
            <Group
              links={categoryLinks}
              title="Categories"
              onSelect={closeAll}
            />
            <Group links={brandLinks} title="Brands" onSelect={closeAll} />
            <Group links={mainLinks} title="Shop" onSelect={closeAll} />
            <a
              className="m-4 rounded-full bg-brand-black p-3 text-center text-sm font-bold text-brand-neon"
              href={`tel:${PHONE.replace(/\s/g, "")}`}
            >
              Call us: {PHONE}
            </a>
          </div>
        </div>
      )}
    </>
  );
};

export default MainHeader;
