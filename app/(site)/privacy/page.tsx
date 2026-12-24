import type { Metadata } from "next";

import LegalPage, { Section } from "@/components/Legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Litman Technologies handles your personal data.",
  alternates: { canonical: "/privacy" },
};

const sections: Section[] = [
  ["Who we are", "Litman Technologies is responsible for your personal data. We handle it under the Constitution of Kenya, the Data Protection Act, 2019 and its regulations."],
  ["What we collect", "Account details: your name, email, phone number if given, and a protected (hashed) form of your password.", "Order details: items, prices, order reference, and what you send us on WhatsApp, such as your phone number and delivery location. We also process technical data such as IP address to run and protect the site."],
  ["Why we use it", "To run your account and to take, deliver and support your orders (to perform our agreement with you); to keep records the law requires; and to prevent fraud and abuse (our legitimate interest). We do not sell your data."],
  ["Who receives it", "Our hosting and database providers, WhatsApp (Meta), delivery partners, payment providers, and authorities where the law requires. They receive what they need for their task.", "Some providers process data outside Kenya. Such transfers must meet the safeguards in the Data Protection Act."],
  ["Cookies and device storage", "We use one sign-in cookie that lasts seven days. Your cart, wishlist and display preference are stored in your browser. Services that load on our pages, such as web fonts, can see your IP address."],
  ["How long we keep it", "Account data is kept until you ask us to delete the account. Order and payment records are kept for as long as tax and other laws require, generally at least five years."],
  ["Your rights", "You may ask to be informed how your data is used, to access it, correct it, delete it, object to or restrict its use, or receive a copy in a portable format. Some requests are limited by law. Contact us and we will respond within the legal time limits.", "You may also complain to the Office of the Data Protection Commissioner (www.odpc.go.ke)."],
  ["Children", "Accounts are for adults. A child’s data is processed only with a parent or guardian’s consent and in the child’s best interests."],
  ["Changes", "We will post any change on this page."],
];

export default function PrivacyPage() {
  return <LegalPage sections={sections} title="Privacy Policy" />;
}
