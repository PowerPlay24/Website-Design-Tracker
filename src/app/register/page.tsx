"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Register() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [name,setName] = useState("");

  //Function tombol submit
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Gagal Register");
        setLoading(false);
        return;
      }

      setLoading(false);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan, Harap Coba lagi.");
      setLoading(false);
    }
  }


    return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm border p-6 rounded">
        <h1 className="text-xl font-bold mb-4">Register Website Design Tracker</h1>

        {error && (
          <div className="mb-4 p-3 border border-red-500 text-red-600 text-sm rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
        <div>
            <label htmlFor="name" className="block text-sm font-medium mb-1">
              Nama
            </label>
            <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="nama"
            className="w-full border p-2 rounded"
            />
        </div>

        <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">
              Email
            </label>
            <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full border p-2 rounded"
            />
        </div>

        <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <input
            minLength={8}
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="********"
            className="w-full border p-2 rounded"
            />
        </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full border bg-black text-white p-2 rounded disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Register"}
          </button>
        </form>

        <p className="mt-4 text-sm text-center">
          Sudah punya akun?
          <Link href="/login" className="underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </main>
  );
}
