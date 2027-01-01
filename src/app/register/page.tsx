"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthShell } from "../../components/auth/AuthShell";
import {
  AuthInput,
  AuthNotice,
  AuthSubmitButton,
} from "../../components/auth/AuthControls";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const newFieldErrors: {
      name?: string;
      email?: string;
      password?: string;
    } = {};

    if (!name.trim()) {
      newFieldErrors.name = "Nama wajib diisi";
    }
    if (!email.trim()) {
      newFieldErrors.email = "Email wajib diisi";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      newFieldErrors.email = "Format email tidak valid";
    }
    if (!password) {
      newFieldErrors.password = "Kata Sandi wajib diisi";
    } else if (password.length < 8) {
      newFieldErrors.password = "Kata Sandi minimal 8 karakter";
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const message: string =
          data.error ||
          (res.status === 409 ? "Email sudah terdaftar" : "Gagal Register");

        if (res.status === 409 || /email|terdaftar/i.test(message)) {
          setFieldErrors({ email: message });
        } else {
          setError(message);
        }
        setLoading(false);
        return;
      }

      setLoading(false);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan, harap coba lagi.");
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Daftar sebagai Pemesan" error={error}>
      <AuthNotice>
        Pendaftaran khusus Pemesan. Tim internal (Admin &amp; Staff) langsung
        Login.
      </AuthNotice>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <AuthInput
          id="name"
          label="Nama"
          type="text"
          autoComplete="name"
          value={name}
          placeholder="Nama lengkap"
          error={fieldErrors.name}
          onChange={(e) => {
            setName(e.target.value);
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
        />

        <AuthInput
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          placeholder="nama@organisasi.id"
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) {
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }
          }}
        />

        <AuthInput
          id="password"
          label="Kata Sandi (min. 8 karakter)"
          type="password"
          autoComplete="new-password"
          value={password}
          placeholder="**********"
          error={fieldErrors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) {
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
        />

        <AuthSubmitButton loading={loading} label="Daftar" />
      </form>

      <p className="mt-3 text-[11px] sm:text-[12px] text-black text-left">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="text-[#213EFF] underline hover:opacity-80"
        >
          Login
        </Link>
      </p>
    </AuthShell>
  );
}