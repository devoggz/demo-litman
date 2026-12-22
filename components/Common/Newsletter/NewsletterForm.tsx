export default function NewsletterForm() {
  return (
    <form>
      <div className="flex flex-col gap-4 sm:flex-row">
        <input
          className="w-full px-5 py-3 border rounded-lg bg-page border-line focus:border-brand-neon outline-hidden placeholder:text-dark-4"
          id="email"
          name="email"
          placeholder="Enter your email"
          type="email"
        />
        <button
          className="inline-flex items-center justify-center py-3 font-medium text-brand-black duration-200 ease-out rounded-lg px-7 bg-brand-neon hover:opacity-85"
          type="submit"
        >
          Subscribe
        </button>
      </div>
    </form>
  );
}
