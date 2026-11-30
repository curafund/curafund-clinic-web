import { PriceList } from "@/components/PriceList";
import messages from "@/messages/en.json";

const t = messages.home;

export default function Home() {
  return (
    <main className="mx-auto max-w-[72rem] px-4 py-12 md:px-8 md:py-16">
      <section aria-labelledby="title" className="max-w-3xl">
        <h1 id="title" className="text-[2rem] md:text-[2.5rem]">
          {t.title}
        </h1>
        <p className="mt-4 text-[1.125rem] text-chart">{t.lead}</p>
        <div className="mt-8">
          <button
            type="button"
            disabled
            aria-describedby="connect-note"
            className="min-h-11 rounded-md bg-scrub px-6 font-semibold text-on-scrub disabled:opacity-60"
          >
            {t.connect}
          </button>
          <p id="connect-note" className="mt-3 text-sm text-chart">
            {t.connectSoon}
          </p>
        </div>
      </section>

      <section aria-labelledby="how" className="mt-16">
        <h2 id="how" className="text-[1.5rem] md:text-[2rem]">
          {t.howTitle}
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {t.steps.map((step, index) => (
            <li key={step.title} className="rounded-md border border-line bg-card p-6">
              <p className="font-mono text-sm text-scrub" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 text-[1.125rem]">{step.title}</h3>
              <p className="mt-2 text-chart">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="prices" className="mt-16 grid gap-8 md:grid-cols-2">
        <div>
          <h2 id="prices" className="text-[1.5rem]">
            {t.exampleTitle}
          </h2>
          <div className="mt-4 rounded-md border border-line bg-card p-4 md:p-6">
            <PriceList caption={t.exampleCaption} headers={t.exampleHeaders} rows={t.exampleServices} assetCode="USDC" />
          </div>
        </div>
        <div>
          <h2 className="text-[1.5rem]">{t.privacyTitle}</h2>
          <p className="mt-4 text-chart">{t.privacyBody}</p>
          <h2 className="mt-10 text-[1.5rem]">{t.buildTitle}</h2>
          <p className="mt-4 text-chart">{t.buildBody}</p>
          <p className="mt-3">
            <a className="text-scrub underline underline-offset-4" href="https://github.com/curafund">
              {t.githubLink}
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
