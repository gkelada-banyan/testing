import Link from 'next/link';
import { FileText, BookOpen, Download, Coins } from 'lucide-react';

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-600 to-brand-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Worship World
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-brand-100">
            Generate beautiful worship presentations in Arabic, Franco-Arabic, and English.
            Create hymn slides from lyrics or Bible chapter presentations with multiple translations.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup" className="rounded-lg bg-white px-8 py-3 text-sm font-semibold text-brand-700 shadow hover:bg-brand-50 transition-colors">
              Get Started Free
            </Link>
            <Link href="/library" className="rounded-lg border border-white/30 px-8 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors">
              Browse Library
            </Link>
          </div>
          <p className="mt-4 text-sm text-brand-200">3 free credits on signup</p>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold text-gray-900">How It Works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<FileText className="h-8 w-8" />}
              title="Hymn Generator"
              description="Paste Arabic lyrics and get a PowerPoint with Arabic, Franco-Arabic transliteration, and English translation — auto-formatted."
            />
            <FeatureCard
              icon={<BookOpen className="h-8 w-8" />}
              title="Bible Generator"
              description="Select a book, chapter, and up to 4 translations. Get 1 verse per slide with all translations stacked beautifully."
            />
            <FeatureCard
              icon={<Download className="h-8 w-8" />}
              title="Shared Library"
              description="Every generated presentation is saved to the public library. Browse, search, and download what others have created."
            />
            <FeatureCard
              icon={<Coins className="h-8 w-8" />}
              title="Credit System"
              description="Download for 1 credit, generate for 2 credits. Buy credit packs starting at $2.99 for 10 credits."
            />
          </div>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="bg-gray-100 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900">Simple Credit Pricing</h2>
          <p className="mt-4 text-gray-600">No subscriptions. Buy credits and use them whenever you want.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-3 max-w-3xl mx-auto">
            <PriceCard credits={10} price="$2.99" />
            <PriceCard credits={50} price="$9.99" popular />
            <PriceCard credits={200} price="$29.99" />
          </div>
          <div className="mt-6 text-sm text-gray-500">
            <p>Download: 1 credit &bull; Generate hymn/Bible PPT: 2 credits</p>
          </div>
          <Link href="/pricing" className="mt-6 inline-block btn-primary">
            View Pricing Details
          </Link>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="card text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
    </div>
  );
}

function PriceCard({ credits, price, popular }: { credits: number; price: string; popular?: boolean }) {
  return (
    <div className={`card relative ${popular ? 'border-brand-500 ring-2 ring-brand-500' : ''}`}>
      {popular && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-0.5 text-xs font-semibold text-white">
          Popular
        </span>
      )}
      <p className="text-3xl font-bold text-gray-900">{credits}</p>
      <p className="text-sm text-gray-500">credits</p>
      <p className="mt-2 text-xl font-semibold text-brand-600">{price}</p>
    </div>
  );
}
