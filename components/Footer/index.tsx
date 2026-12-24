import { MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const columns = [
  {
    title: "Shop",
    links: [
      ["All products", "/shop"],
      ["Cart", "/checkout"],
      ["Wishlist", "/wishlist"],
      ["My account", "/signin"],
    ],
  },
  {
    title: "Help",
    links: [
      ["About us", "/about"],
      ["Terms of Use", "/terms"],
      ["Privacy Policy", "/privacy"],
      ["Refund Policy", "/refunds"],
    ],
  },
];

const link = "hover:underline underline-offset-4";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-card text-sm text-dark">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-8 md:grid-cols-4 xl:px-0">
        <div className="col-span-2 space-y-1.5">
          <Link aria-label="Litman Technologies home" className="inline-block" href="/">
            <Image alt="Litman Technologies" className="h-12 w-auto dark:hidden" height={48} src="/images/logo/logo.svg" width={120} />
            <Image alt="Litman Technologies" className="hidden h-12 w-auto dark:block" height={48} src="/images/logo/litman-dark.svg" width={120} />
          </Link>
          <p>Ambwere Plaza, ground floor, Cannon Awori Street, Kakamega</p>
          <p><a className={link} href="tel:+254701699766">Call 0701 699 766</a></p>
          <p><a className={link} href="mailto:support@litman.co.ke">support@litman.co.ke</a></p>
          <a aria-label="Chat with us on WhatsApp" className="!mt-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand-neon text-brand-black transition hover:brightness-95" href="https://wa.me/254747896429" rel="noopener noreferrer" target="_blank">
            <MessageCircle aria-hidden size={22} />
          </a>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="mb-2 font-semibold">{column.title}</p>
            <ul className="space-y-1.5">
              {column.links.map(([label, href]) => (
                <li key={href}><Link className={link} href={href}>{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-1 px-4 py-3 text-xs sm:flex-row sm:justify-between sm:px-8 xl:px-0">
          <p>&copy; {new Date().getFullYear()} Litman Technologies. All rights reserved.</p>
          <p>Developed by Attlab Studios</p>
        </div>
      </div>
    </footer>
  );
}
