"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthShell } from "../../components/auth/AuthShell";
import {
  AuthInput,
  AuthSubmitButton,
} from "../../components/auth/AuthControls";
import styles from "../../components/auth/auth.module.css";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const newFieldErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      newFieldErrors.email = "Email wajib diisi";
    }
    if (!password) {
      newFieldErrors.password = "Kata Sandi wajib diisi";
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Email atau Kata Sandi salah");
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
    <AuthShell
      showLogo
      error={error}
      title={
        <>
          Masuk ke
          <br />
          <span className={styles.titleAccent}>Design Tracker</span>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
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
          label="Kata Sandi"
          type="password"
          autoComplete="current-password"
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

        <AuthSubmitButton loading={loading} label="Masuk" />
      </form>

      <p className={styles.footerText}>
        Belum punya akun ?{" "}
        <Link href="/register" className={styles.footerLink}>
          Register (Khusus pemesan)
        </Link>
      </p>
    </AuthShell>
  );
}