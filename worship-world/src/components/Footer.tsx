import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <p className="text-sm text-gray-500">
            Worship World &mdash; Generate worship presentations with ease.
          </p>
          <div className="flex gap-6 text-sm text-gray-500">
            <Link href="/library" className="hover:text-gray-700">Library</Link>
            <Link href="/pricing" className="hover:text-gray-700">Pricing</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
