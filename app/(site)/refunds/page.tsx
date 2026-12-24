import type { Metadata } from "next";

import LegalPage, { Section } from "@/components/Legal/LegalPage";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "Returns, replacements and refunds at Litman Technologies.",
  alternates: { canonical: "/refunds" },
};

const sections: Section[] = [
  ["Faulty, wrong or damaged goods", "If an item is faulty, damaged, wrong or not as described, contact us as soon as you notice. After checking it we will repair, replace or refund, as your rights under Kenyan law require. We pay the reasonable cost of returning it."],
  ["Change of mind", "You may return an unused item within 7 days of delivery, sealed or in its original packaging with all accessories and proof of purchase. You pay the return cost."],
  ["Items we cannot take back for change of mind", "Opened earphones and personal care items, software, and copied or downloaded movies, series, music and documentaries. This does not affect your rights if the item is faulty."],
  ["Cancelling an order", "You may cancel free of charge before dispatch. You may also cancel if delivery is more than 30 days late, as set out in our Terms of Use."],
  ["How to request a return", "Message us on WhatsApp with your order reference, a description and photos. Please wait for our return instructions before sending the item."],
  ["Refunds", "Approved refunds are paid to your original payment method or by M-Pesa within 7 working days after we receive and check the item, or after cancellation if nothing was delivered."],
  ["Repairs we carried out", "If a fault we repaired returns, tell us promptly and we will inspect it and put right any failure in our work."],
];

export default function RefundsPage() {
  return <LegalPage sections={sections} title="Refund Policy" />;
}
