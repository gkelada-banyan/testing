'use client';

import { useEffect, useState } from 'react';
import { Shield, Coins, Loader2 } from 'lucide-react';

interface UserWithBalance {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
  credit_balances: { balance: number }[] | null;
}

export default function AdminPage() {
  const [users, setUsers] = useState<UserWithBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [grantUserId, setGrantUserId] = useState('');
  const [grantAmount, setGrantAmount] = useState(10);
  const [granting, setGranting] = useState(false);
  const [grantSuccess, setGrantSuccess] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    const res = await fetch('/api/admin/credits');
    if (!res.ok) {
      setError(res.status === 403 ? 'Access denied. Admin only.' : 'Failed to load users.');
      setLoading(false);
      return;
    }
    const data = await res.json();
    setUsers(data.users || []);
    setLoading(false);
  }

  async function handleGrant(e: React.FormEvent) {
    e.preventDefault();
    setGranting(true);
    setError('');
    setGrantSuccess('');

    const res = await fetch('/api/admin/credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: grantUserId, amount: grantAmount }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || 'Failed to grant credits');
    } else {
      setGrantSuccess(`Granted ${grantAmount} credits successfully.`);
      setGrantUserId('');
      setGrantAmount(10);
      loadUsers();
    }
    setGranting(false);
  }

  if (loading) {
    return <div className="py-20 text-center text-gray-400">Loading...</div>;
  }

  if (error && users.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Shield className="mx-auto h-12 w-12 text-gray-300" />
        <p className="mt-4 text-gray-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="h-6 w-6 text-brand-600" />
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
      </div>

      {/* Grant credits form */}
      <div className="card mb-8 max-w-lg">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Coins className="h-5 w-5" /> Grant Credits
        </h2>

        {error && <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {grantSuccess && <div className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">{grantSuccess}</div>}

        <form onSubmit={handleGrant} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label">User</label>
            <select className="input" value={grantUserId} onChange={(e) => setGrantUserId(e.target.value)} required>
              <option value="">Select user...</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email} ({u.display_name || 'no name'})
                </option>
              ))}
            </select>
          </div>
          <div className="w-32">
            <label className="label">Amount</label>
            <input
              type="number"
              className="input"
              value={grantAmount}
              onChange={(e) => setGrantAmount(parseInt(e.target.value, 10) || 0)}
              min={1}
              max={10000}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={granting}>
            {granting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Grant'}
          </button>
        </form>
      </div>

      {/* Users table */}
      <div className="card overflow-x-auto">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Users ({users.length})</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th className="py-3 pr-4 font-medium text-gray-500">Email</th>
              <th className="py-3 pr-4 font-medium text-gray-500">Name</th>
              <th className="py-3 pr-4 font-medium text-gray-500">Role</th>
              <th className="py-3 pr-4 font-medium text-gray-500">Credits</th>
              <th className="py-3 font-medium text-gray-500">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 pr-4 text-gray-700">{u.email}</td>
                <td className="py-3 pr-4 text-gray-700">{u.display_name || '-'}</td>
                <td className="py-3 pr-4">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {u.role}
                  </span>
                </td>
                <td className="py-3 pr-4 font-semibold text-gray-900">
                  {u.credit_balances?.[0]?.balance ?? 0}
                </td>
                <td className="py-3 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
