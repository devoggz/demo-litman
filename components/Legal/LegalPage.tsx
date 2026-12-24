export type Section = [heading: string, ...paragraphs: string[]];

export default function LegalPage({ title, sections }: { title: string; sections: Section[] }) {
  return (
    <main className="pt-35 pb-16 lg:pt-28">
      <article className="mx-auto max-w-3xl px-4 text-dark sm:px-8">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-dark-4">Last updated 24 December 2026</p>
        {sections.map(([heading, ...paragraphs]) => (
          <section key={heading} className="mt-8">
            <h2 className="mb-2 text-lg font-semibold">{heading}</h2>
            {paragraphs.map((text) => (
              <p key={text} className="mb-3 leading-relaxed">{text}</p>
            ))}
          </section>
        ))}
        <section className="mt-8 border-t border-line pt-6">
          <h2 className="mb-2 text-lg font-semibold">Contact us</h2>
          <p>Litman Technologies, Ambwere Plaza, ground floor, Cannon Awori Street, Kakamega, next to Equity Bank and Premier Building.</p>
          <p>WhatsApp 0747 896 429. Phone 0701 699 766. Email support@litman.co.ke.</p>
        </section>
      </article>
    </main>
  );
}
