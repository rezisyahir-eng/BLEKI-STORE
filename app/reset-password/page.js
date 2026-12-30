'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db, toast } from '@/lib/client';

export default function Reset() {
  const [password, set] = useState('');
  const router = useRouter();
  async function submit(e) {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ password });
    if (error) return toast('Tautan tidak valid atau sudah kedaluwarsa', false);
    toast('Password diubah');
    router.push('/akun');
  }
  return (
    <form className="narrow box" onSubmit={submit}>
      <h1>Password Baru</h1>
      <input type="password" required minLength="8" placeholder="Min. 8 karakter" value={password} onChange={(e) => set(e.target.value)} />
      <button className="btn">Simpan</button>
    </form>
  );
}
