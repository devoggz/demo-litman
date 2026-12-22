"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { brandLinks, categoryLinks, mainLinks, PHONE } from "./menuData";
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "./icons";

import { useCart } from "@/hooks/useCart";
import { HeaderSetting } from "@/types/header-setting";
import { useAppSelector } from "@/redux/store";

const badge =
  "absolute -top-1 -right-1 h-[18px] min-w-[18px] rounded-full bg-dark px-1 text-[10px] font-bold text-white inline-flex items-center justify-center";
const iconButton = "relative inline-flex h-11 w-11 items-center justify-center rounded-lg text-dark hover:bg-gray-3";
const navLink = "flex h-11 items-center px-3 text-sm font-semibold text-dark hover:bg-gray-3 rounded-lg whitespace-nowrap";

function Search({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/shop-with-sidebar?q=${encodeURIComponent(q.trim())}`);
    onDone?.();
  };

  return (
    <form className="flex w-full overflow-hidden rounded-lg border-2 border-dark" role="search" onSubmit={submit}>
      <input
        aria-label="Search products"
        className="min-w-0 flex-1 px-3 py-2 text-base text-dark outline-none"
        placeholder="Search chargers, earbuds, watches..."
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button aria-label="Search" className="bg-dark px-4 text-white" type="submit">
        <SearchIcon />
      </button>
    </form>
  );
}

function Group({ title, links, onSelect }: { title: string; links: { title: string; path: string }[]; onSelect: () => void }) {
  return (
    <details className="border-b border-gray-3" open={title === "Categories"}>
      <summary className="cursor-pointer px-4 py-3 text-sm font-bold uppercase text-dark">{title}</summary>
      {links.map((l) => (
        <Link key={l.path} className="block px-6 py-3 text-sm text-dark hover:bg-gray-3" href={l.path} onClick={onSelect}>
          {l.title}
        </Link>
      ))}
    </details>
  );
}

const MainHeader = ({ headerData }: { headerData?: HeaderSetting | null }) => {
  const [open, setOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const pathname = usePathname();
  const { handleCartClick, cartCount } = useCart();
  const wishlistCount = useAppSelector((state) => state.wishlistReducer.items)?.length;
  const logo = headerData?.headerLogo || "/images/logo/logo.svg";

  const closeAll = () => {
    setOpen(false);
    setCategoriesOpen(false);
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
      <header className="fixed left-0 top-0 z-50 w-full border-b border-gray-3 bg-white">
        <div className="hidden bg-dark text-white lg:block">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-4 text-xs font-medium xl:px-0">
            <p>{headerData?.headerText || "Free delivery around Kakamega"}</p>
            <a href={`tel:${PHONE.replace(/\s/g, "")}`}>Call us: {PHONE}</a>
          </div>
        </div>

        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 lg:h-16 lg:gap-8 xl:px-0">
          <button aria-expanded={open} aria-label="Open menu" className={`${iconButton} lg:hidden`} type="button" onClick={() => setOpen(true)}>
            <MenuIcon />
          </button>
          <Link className="shrink-0" href="/">
            <Image priority alt="Logo" className="h-10 w-auto lg:h-12" height={48} src={logo} width={120} />
          </Link>
          <div className="hidden max-w-2xl flex-1 lg:block">
            <Search />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Link aria-label="Wishlist" className={iconButton} href="/wishlist">
              <HeartIcon />
              <span className={badge}>{wishlistCount || 0}</span>
            </Link>
            <button aria-label="Cart" className={iconButton} type="button" onClick={() => handleCartClick()}>
              <CartIcon />
              <span className={badge}>{cartCount || 0}</span>
            </button>
          </div>
        </div>

        <div className="px-3 pb-2 lg:hidden">
          <Search />
        </div>

        <nav aria-label="Main" className="hidden border-t border-gray-3 lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 xl:px-0">
            <div className="relative" onMouseEnter={() => setCategoriesOpen(true)} onMouseLeave={() => setCategoriesOpen(false)}>
              <button
                aria-expanded={categoriesOpen}
                className="flex h-11 items-center gap-2 bg-dark px-4 text-sm font-bold text-white"
                type="button"
                onClick={() => setCategoriesOpen(true)}
              >
                <MenuIcon /> All Categories
              </button>
              {categoriesOpen && (
                <div className="absolute left-0 top-full w-64 rounded-b-xl border border-gray-3 bg-white p-2 shadow-xl">
                  {categoryLinks.map((l) => (
                    <Link key={l.path} className={navLink} href={l.path} onClick={closeAll}>
                      {l.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {mainLinks.map((l) => (
              <Link key={l.path} className={navLink} href={l.path}>
                {l.title}
              </Link>
            ))}
            <div className="ml-auto flex items-center">
              <span className="pr-2 text-xs font-bold uppercase text-dark-3">Brands</span>
              {brandLinks.map((l) => (
                <Link key={l.path} className={navLink} href={l.path}>
                  {l.title}
                </Link>
              ))}
            </div>
          </div>
        </nav>
      </header>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button aria-label="Close menu overlay" className="absolute inset-0 bg-dark/60" type="button" onClick={closeAll} />
          <div className="relative flex h-full w-[85%] max-w-xs flex-col overflow-y-auto bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-3 p-3">
              <Image alt="Logo" className="h-10 w-auto" height={40} src={logo} width={100} />
              <button aria-label="Close menu" className={iconButton} type="button" onClick={closeAll}>
                <CloseIcon />
              </button>
            </div>
            <Group links={categoryLinks} title="Categories" onSelect={closeAll} />
            <Group links={brandLinks} title="Brands" onSelect={closeAll} />
            <Group links={mainLinks} title="Shop" onSelect={closeAll} />
            <a className="m-4 rounded-lg bg-dark p-3 text-center text-sm font-bold text-white" href={`tel:${PHONE.replace(/\s/g, "")}`}>
              Call us: {PHONE}
            </a>
          </div>
        </div>
      )}
    </>
  );
};

export default MainHeader;
