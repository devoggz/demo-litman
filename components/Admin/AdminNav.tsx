import Link from "next/link";

export default function AdminNav() {
  return (
    <nav aria-label="Admin" className="mb-6 flex gap-4 font-semibold">
      <Link className="underline" href="/admin">
        Products
      </Link>
      <Link className="underline" href="/admin/orders">
        Orders
      </Link>
    </nav>
  );
}
