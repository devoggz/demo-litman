const WHATSAPP_LINK = "https://chat.whatsapp.com/YOUR-LINK";

export default function NewsletterForm() {
  return (
    <div className="flex lg:justify-end">
      <a
        className="inline-flex w-full items-center justify-center rounded-lg bg-brand-neon px-7 py-3 font-medium text-brand-black duration-200 ease-out hover:opacity-85 sm:w-auto"
        href={WHATSAPP_LINK}
        rel="noopener noreferrer"
        target="_blank"
      >
        Join our WhatsApp channel
      </a>
    </div>
  );
}
