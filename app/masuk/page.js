'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db, toast } from '@/lib/client';

export default function Masuk() {
  const [f, set] = useState({ email: '', password: '' });
  const router = useRouter();
  async function submit(e) {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword(f);
    if (error) return toast('Email atau password salah, atau email belum dikonfirmasi', false);
    const next = new URLSearchParams(location.search).get('next') || '';
    router.push(/^\/(?![\/\\])/.test(next) ? next : '/akun');
  }
  return (
    <form className="narrow box" onSubmit={submit}>
      <h1>Masuk</h1>
      <input type="email" required placeholder="Email" onChange={(e) => set({ ...f, email: e.target.value })} />
      <input type="password" required placeholder="Password" onChange={(e) => set({ ...f, password: e.target.value })} />
      <button className="btn">Masuk</button>
      <p className="row"><Link href="/daftar">Daftar akun</Link> · <Link href="/lupa-password">Lupa password?</Link></p>
    </form>
  );
}
