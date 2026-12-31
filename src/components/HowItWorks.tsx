const STEPS = [
  { title: "Choose", text: "Pick a service, or tell us what you need." },
  { title: "Book", text: "Book here or on WhatsApp in a few taps." },
  { title: "We deliver", text: "A verified expert does the work." },
] as const;

const HowItWorks = () => (
  <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-20 bg-surface py-8 sm:py-12">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2
        id="how-it-works-title"
        className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
      >
        How it works
      </h2>
      <ol className="mt-5 grid gap-3 md:grid-cols-3 md:gap-4">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-border bg-card p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-base font-bold text-primary-foreground">
              {index + 1}
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-foreground">{step.title}</h3>
              <p className="font-body text-sm leading-snug text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default HowItWorks;
