import type { Metadata } from "next";

import LegalPage, { Section } from "@/components/Legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for shopping with Litman Technologies.",
  alternates: { canonical: "/terms" },
};

const sections: Section[] = [
  ["About these terms", "These terms apply when you use this website or buy goods or services from Litman Technologies. They are governed by the laws of Kenya, including the Consumer Protection Act (Cap. 501) and the Sale of Goods Act (Cap. 31)."],
  ["Orders", "Buy now and checkout send your order to us on WhatsApp. An order is a request to buy. The sale is agreed once we confirm the item, total price, payment method and delivery date, and you accept them. You can correct or withdraw your order before then.", "Please keep our confirmation message as your copy of the agreement."],
  ["Prices and payment", "Prices are in Kenya Shillings. If a price or description is wrong, we will tell you before confirming and you may cancel. We will not change a confirmed price without your agreement. Pay only through details we give you from our official contacts, and ask for a receipt."],
  ["Delivery", "Delivery is free countrywide. We agree the delivery date with you when we confirm your order. If we have not delivered within 30 days after that date, or within 30 days of the order where no date was agreed, you may cancel before delivery and receive a refund."],
  ["Quality and warranty", "Goods we sell must be of reasonably merchantable quality and match their description. Any manufacturer warranty is in addition to your rights under Kenyan law. Returns are covered by our Refund Policy."],
  ["Repairs", "We give you an estimate and get your authorisation before repair work. We will not charge more than 10% above the estimate unless you agree to a change. We offer to return replaced parts, except parts that must go back under warranty. Please back up your data before leaving a device with us."],
  ["Movies, series, music and documentaries", "Content is supplied for lawful personal use, subject to the rights of its owners. Do not copy, share or resell it without their permission."],
  ["Your account", "Give accurate details, keep your password private and tell us about any unauthorised use. We may suspend accounts used for fraud or abuse."],
  ["Liability and disputes", "Nothing in these terms limits any right or remedy you have under Kenyan law. If something goes wrong, contact us first so we can try to resolve it. You may also take a dispute to a court in Kenya."],
  ["Changes", "We may update these terms. The version published when you order applies to that order."],
];

export default function TermsPage() {
  return <LegalPage sections={sections} title="Terms of Use" />;
}
