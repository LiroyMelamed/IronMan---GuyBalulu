import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, House, MessageSquare } from "lucide-react";
import { IshHaBarzelLogo } from "@/components/brand/IshHaBarzelLogo";

const materials = [
  { slug: "copper", label: "נחושת" },
  { slug: "battery", label: "מצברים" },
  { slug: "cable", label: "כבלים" },
];

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-white text-terex-charcoal">
      <header className="border-b border-terex-gray">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-10">
          <Link href="/" aria-label="איש הברזל, דף הבית" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terex-blue">
            <IshHaBarzelLogo variant="full" />
          </Link>
          <span className="hidden text-sm font-bold text-terex-navy sm:block">קנייה ומיחזור מתכות</span>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-7 px-5 py-8 sm:px-10 sm:py-12 lg:grid-cols-2 lg:items-stretch lg:gap-12 lg:py-16">
        <div className="relative isolate flex min-h-[150px] items-center justify-center overflow-hidden bg-terex-navy sm:min-h-[250px] lg:min-h-[460px]" aria-hidden="true">
          <Image src="/images/hero-metal.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-t from-terex-navy via-terex-navy/50 to-transparent" />
          <div className="relative border-y border-white/50 px-5 py-2 font-mono text-[clamp(3.4rem,12vw,8rem)] leading-none tracking-tight text-white" dir="ltr">404</div>
        </div>
        <section aria-labelledby="missing-heading" className="self-center lg:py-6">
          <span className="inline-block border-r-4 border-terex-blue pr-3 text-sm font-bold text-terex-blue">איש הברזל · שגיאה 404</span>
          <h1 id="missing-heading" className="mt-4 text-4xl font-black leading-tight text-terex-navy sm:text-5xl lg:text-6xl">העמוד לא נמצא</h1>
          <p className="mb-6 mt-3 max-w-md text-base leading-relaxed text-terex-charcoal/80 sm:text-lg">ייתכן שהכתובת השתנתה. תוכלו לחזור לדף הבית או לבחור את סוג המתכת שחיפשתם.</p>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/" className="inline-flex min-h-12 items-center justify-center gap-2 bg-terex-blue px-4 py-2 font-bold text-white hover:bg-terex-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terex-blue">
              <House size={18} aria-hidden="true" /> לדף הבית
            </Link>
            <Link href="/#contact" className="inline-flex min-h-12 items-center justify-center gap-2 border border-terex-blue px-4 py-2 font-bold text-terex-navy hover:bg-terex-gray focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terex-blue">
              <MessageSquare size={18} aria-hidden="true" /> יצירת קשר
            </Link>
          </div>
          <nav aria-label="חומרי מיחזור נפוצים" className="mt-7 border-t border-terex-gray pt-4">
            <p className="mb-1 text-sm font-bold text-terex-navy">אולי חיפשתם</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {materials.map(({ slug, label }) => (
                <li key={slug}>
                  <Link href={`/materials/${slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-terex-blue hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terex-blue">
                    {label} <ArrowLeft size={15} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </main>
    </div>
  );
}
