"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Moon, Phone, Sun } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { brandLinks, categoryLinks, mainLinks, PHONE } from "./menuData";
import AccountButton from "./AccountButton";
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";

import { useCart } from "@/hooks/useCart";
import { HeaderSetting } from "@/types/header-setting";
import { useAppSelector } from "@/redux/store";

const badge =
  "absolute -top-1 -right-1 h-[18px] min-w-[18px] rounded-full bg-brand-neon px-1 text-[10px] font-bold text-brand-black inline-flex items-center justify-center";
const iconButton =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-soft hover:text-accent";

const searchCategories = [
  { title: "Phones & Tablets", path: "/shop/mobile" },
  { title: "Laptops & PC", path: "/shop/laptops" },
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
    router.push(`/shop?${params}`);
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
    <details className="group border-b border-gray-3" open={title === "Categories"}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden className="h-4 w-4 transition group-open:rotate-180" />
      </summary>
      {links.map((l) => (
        <Link
          key={l.path}
          className="block px-6 py-2.5 text-sm text-brand-black hover:bg-soft hover:text-accent"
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
      <Moon aria-hidden className="h-5 w-5 dark:hidden" strokeWidth={1.5} />
      <Sun aria-hidden className="hidden h-5 w-5 dark:block" strokeWidth={1.5} />
    </button>
  );
}

const MainHeader = ({ headerData }: { headerData?: HeaderSetting | null }) => {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const pathname = usePathname();
  const { handleCartClick, cartCount } = useCart();
  const wishlistCount = useAppSelector(
    (state) => state.wishlistReducer.items,
  )?.length;
  const logo = headerData?.headerLogo || "/images/logo/logo.svg";

  const closeAll = () => {
    setOpen(false);
    setSearching(false);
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
          <div className="flex h-8 w-full items-center justify-between px-4 text-xs font-medium sm:px-6">
            <p>{headerData?.headerText || "Free delivery countrywide"}</p>
            <a
              className="text-brand-neon hover:underline"
              href={`tel:${PHONE.replace(/\s/g, "")}`}
            >
              Call us: {PHONE}
            </a>
          </div>
        </div>

        <div className="flex h-14 w-full items-center gap-1 px-3 sm:gap-2 sm:px-6 lg:h-16 lg:gap-10">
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
              className="h-9 w-auto dark:hidden lg:h-12"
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
              className="hidden h-9 w-auto dark:block lg:h-12"
              height={48}
              src="/images/logo/litman-dark.svg"
              width={120}
            />
          </Link>
          <div className="mx-auto hidden max-w-2xl flex-1 lg:block">
            <Search />
          </div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <button aria-expanded={searching} aria-label="Search" className={`${iconButton} sm:hidden [&_svg]:h-5 [&_svg]:w-5`} type="button" onClick={() => setSearching(!searching)}>
              <SearchIcon />
            </button>
            <span className="hidden sm:inline-flex">
              <ThemeToggle />
            </span>
            <AccountButton className={iconButton} />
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

        <div className="hidden px-4 pb-2 sm:block sm:px-6 lg:hidden">
          <Search />
        </div>
        {searching && (
          <div className="border-t border-line bg-card px-3 py-2 sm:hidden">
            <Search />
          </div>
        )}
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
                src="/images/logo/litman-dark.svg"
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
            <div className="mt-auto flex items-center gap-3 p-4">
              <a className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-neon text-sm font-semibold text-brand-black" href={`tel:${PHONE.replace(/\s/g, "")}`}>
                <Phone aria-hidden className="h-4 w-4" /> Call us
              </a>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MainHeader;
