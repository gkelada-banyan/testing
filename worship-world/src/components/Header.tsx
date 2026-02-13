'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';
import { Menu, X, LogOut, Coins } from 'lucide-react';

export default function Header() {
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) {
        supabase
          .from('credit_balances')
          .select('balance')
          .eq('user_id', user.id)
          .single()
          .then(({ data }) => setBalance(data?.balance ?? 0));
      }
    });
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="text-xl font-bold text-brand-700">
            Worship World
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/library" className="text-sm text-gray-600 hover:text-gray-900">
              Library
            </Link>
            <Link href="/pricing" className="text-sm text-gray-600 hover:text-gray-900">
              Pricing
            </Link>
            {user ? (
              <>
                <Link href="/generate/hymn" className="text-sm text-gray-600 hover:text-gray-900">
                  Hymn Generator
                </Link>
                <Link href="/generate/bible" className="text-sm text-gray-600 hover:text-gray-900">
                  Bible Generator
                </Link>
                <Link href="/my-library" className="text-sm text-gray-600 hover:text-gray-900">
                  My Library
                </Link>
                <Link href="/dashboard" className="flex items-center gap-1.5 text-sm font-medium text-brand-600">
                  <Coins className="h-4 w-4" />
                  {balance !== null ? balance : '...'} credits
                </Link>
                <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-700">
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-secondary text-sm">Log in</Link>
                <Link href="/signup" className="btn-primary text-sm">Sign up</Link>
              </>
            )}
          </nav>

          {/* Mobile menu button */}
          <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Link href="/library" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>Library</Link>
            <Link href="/pricing" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>Pricing</Link>
            {user ? (
              <>
                <Link href="/generate/hymn" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>Hymn Generator</Link>
                <Link href="/generate/bible" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>Bible Generator</Link>
                <Link href="/my-library" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>My Library</Link>
                <Link href="/dashboard" className="block py-2 text-sm font-medium text-brand-600" onClick={() => setMenuOpen(false)}>
                  Dashboard ({balance ?? '...'} credits)
                </Link>
                <button onClick={handleLogout} className="block py-2 text-sm text-red-600">Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" className="block py-2 text-sm text-gray-600" onClick={() => setMenuOpen(false)}>Log in</Link>
                <Link href="/signup" className="block py-2 text-sm text-brand-600" onClick={() => setMenuOpen(false)}>Sign up</Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
