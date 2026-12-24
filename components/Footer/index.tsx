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
          <p className="text-base font-bold">Litman Technologies</p>
          <p>Ambwere Plaza, ground floor, Cannon Awori Street, Kakamega</p>
          <p>
            <a className={link} href="https://wa.me/254747896429">WhatsApp 0747 896 429</a>
            {" | "}
            <a className={link} href="tel:+254701699766">Call 0701 699 766</a>
          </p>
          <p><a className={link} href="mailto:support@litman.co.ke">support@litman.co.ke</a></p>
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
      <p className="border-t border-line px-4 py-3 text-center text-xs">
        &copy; {new Date().getFullYear()} Litman Technologies. Free delivery countrywide.
      </p>
    </footer>
  );
}
