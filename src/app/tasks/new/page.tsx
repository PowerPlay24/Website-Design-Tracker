"use client";

import { FormEvent, MouseEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserItem } from "@/types/tracker";
import { TaskNavbar } from "@/components/tasks/TaskNavbar";
import styles from "@/components/tasks/new-task.module.css";

interface FormErrors {
  title?: string;
  brief?: string;
  deadline?: string;
  pemesanId?: string;
}

export default function NewTask() {
  const router = useRouter();
  const [user, setUser] = useState<UserItem | null>(null);
  const [pemesanList, setPemesanList] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [deadline, setDeadline] = useState("");
  const [time, setTime] = useState("");
  const [pemesanId, setPemesanId] = useState("");

  const [submitted, setSubmitted] = useState(false);
  const [createdTaskId, setCreatedTaskId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    const loadUser = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          if (!ignore) router.push("/login");
          return;
        }
        const userData = await res.json();
        if (ignore) return;

        if (userData.user.role === "STAF") {
          router.push("/dashboard");
          return;
        }

        setUser(userData.user);

        if (userData.user.role === "ADMIN") {
          const pemesanRes = await fetch("/api/users?role=PEMESAN");
          if (pemesanRes.ok && !ignore) {
            const pemesanData = await pemesanRes.json();
            setPemesanList(pemesanData.users ?? []);
          }
        }
      } catch {
        if (!ignore) router.push("/login");
      }
    };

    loadUser();
    return () => {
      ignore = true;
    };
  }, [router]);

  const clearFieldError = (field: keyof FormErrors) => {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev
    );
  };

  const openNativePicker = (e: MouseEvent<HTMLInputElement>) => {
    try {
      e.currentTarget.showPicker?.();
    } catch {
      // Ignore browsers that block programmatic picker opening
    }
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (title.trim().length < 3) {
      next.title = "Judul wajib diisi, min. 3 karakter";
    }
    if (brief.trim().length < 5) {
      next.brief = "Brief wajib diisi, min. 5 karakter";
    }
    if (!deadline) {
      next.deadline = "Deadline wajib diisi";
    }
    if (user?.role === "ADMIN" && !pemesanId.trim()) {
      next.pemesanId = "Wajib pilih pemesan";
    }
    return next;
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    let deadlineValue = deadline;
    if (time) {
      const parsed = new Date(`${deadline}T${time}:00`);
      if (!Number.isNaN(parsed.getTime())) {
        deadlineValue = parsed.toISOString();
      }
    }

    try {
      const payload =
        user?.role === "ADMIN" && pemesanId.trim()
          ? {
              title: title.trim(),
              brief: brief.trim(),
              deadline: deadlineValue,
              pemesanId,
            }
          : {
              title: title.trim(),
              brief: brief.trim(),
              deadline: deadlineValue,
            };

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error || "Gagal memuat request");
        setLoading(false);
        return;
      }

      const newId =
        data && typeof data === "object" && data.task?.id
          ? String(data.task.id)
          : null;
      setCreatedTaskId(newId);
      setSubmitted(true);
      setLoading(false);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan, harap coba lagi");
      setLoading(false);
    }
  };

  if (!user) {
    return <div className={styles.pageLoader}>Memuat...</div>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <TaskNavbar user={user} />

        <div className={styles.contentWrap}>
          <Link href="/dashboard" className={styles.backLink}>
            <svg
              className={styles.backIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Kembali ke daftar tugas</span>
          </Link>

          <h1 className={styles.pageTitle}>Buat Request Desain</h1>

          {submitted ? (
            <section className={styles.successCard} aria-live="polite">
              <div className={styles.successBanner}>
                <svg
                  className={styles.checkIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Request terkirim</span>
              </div>
              <p className={styles.successStatus}>
                Status : Waiting for assignee
              </p>
              <Link
                href={createdTaskId ? `/tasks/${createdTaskId}` : "/dashboard"}
                className={`${styles.btnBase} ${styles.detailBtn}`}
              >
                Lihat detail tugas
              </Link>
            </section>
          ) : (
            <section className={styles.formCard}>
              {error && (
                <div role="alert" className={styles.serverError}>
                  {error}
                </div>
              )}

              <form onSubmit={submit} noValidate className={styles.form}>
                <div className={styles.field}>
                  <label htmlFor="title" className={styles.label}>
                    Nama
                  </label>
                  <input
                    id="title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      clearFieldError("title");
                    }}
                    placeholder="Contoh: Poster acara..."
                    aria-invalid={Boolean(fieldErrors.title)}
                    aria-describedby={
                      fieldErrors.title ? "title-error" : undefined
                    }
                    className={`${styles.input} ${
                      fieldErrors.title ? styles.inputInvalid : ""
                    }`}
                  />
                  {fieldErrors.title && (
                    <p id="title-error" className={styles.fieldError}>
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                <div className={styles.field}>
                  <label htmlFor="brief" className={styles.label}>
                    Brief
                  </label>
                  <textarea
                    id="brief"
                    value={brief}
                    onChange={(e) => {
                      setBrief(e.target.value);
                      clearFieldError("brief");
                    }}
                    placeholder="Jenis desain, ukuran/format, kebutuhan isi, dan link referensi"
                    aria-invalid={Boolean(fieldErrors.brief)}
                    aria-describedby={
                      fieldErrors.brief ? "brief-error" : undefined
                    }
                    className={`${styles.textarea} ${
                      fieldErrors.brief ? styles.inputInvalid : ""
                    }`}
                  />
                  {fieldErrors.brief && (
                    <p id="brief-error" className={styles.fieldError}>
                      {fieldErrors.brief}
                    </p>
                  )}
                </div>

                <div className={styles.dateTimeRow}>
                  <div className={styles.field}>
                    <label htmlFor="deadline" className={styles.label}>
                      Deadline
                    </label>
                    <input
                      id="deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => {
                        setDeadline(e.target.value);
                        clearFieldError("deadline");
                      }}
                      onClick={openNativePicker}
                      aria-invalid={Boolean(fieldErrors.deadline)}
                      aria-describedby={
                        fieldErrors.deadline ? "deadline-error" : undefined
                      }
                      className={`${styles.input} ${
                        !deadline ? styles.inputEmpty : ""
                      } ${fieldErrors.deadline ? styles.inputInvalid : ""}`}
                    />
                    {fieldErrors.deadline && (
                      <p id="deadline-error" className={styles.fieldError}>
                        {fieldErrors.deadline}
                      </p>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="time" className={styles.label}>
                      Jam (opsional)
                    </label>
                    <input
                      id="time"
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      onClick={openNativePicker}
                      className={`${styles.input} ${
                        !time ? styles.inputEmpty : ""
                      }`}
                    />
                  </div>
                </div>

                {user.role === "ADMIN" && (
                  <div className={styles.field}>
                    <label htmlFor="pemesanId" className={styles.label}>
                      Pemesan terkait
                    </label>
                    <div className={styles.selectWrap}>
                      <select
                        id="pemesanId"
                        value={pemesanId}
                        onChange={(e) => {
                          setPemesanId(e.target.value);
                          clearFieldError("pemesanId");
                        }}
                        aria-invalid={Boolean(fieldErrors.pemesanId)}
                        aria-describedby={
                          fieldErrors.pemesanId ? "pemesan-error" : undefined
                        }
                        className={`${styles.select} ${
                          !pemesanId ? styles.inputEmpty : ""
                        } ${fieldErrors.pemesanId ? styles.inputInvalid : ""}`}
                      >
                        <option value="">Pilih akun pemesan</option>
                        {pemesanList.map((pemesan) => (
                          <option key={pemesan.id} value={pemesan.id}>
                            {pemesan.name}
                          </option>
                        ))}
                      </select>
                      <svg
                        className={styles.selectChevron}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                    {fieldErrors.pemesanId && (
                      <p id="pemesan-error" className={styles.fieldError}>
                        {fieldErrors.pemesanId}
                      </p>
                    )}
                  </div>
                )}

                <div className={styles.actions}>
                  <Link
                    href="/dashboard"
                    className={`${styles.btnBase} ${styles.cancelBtn}`}
                  >
                    Batal
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className={`${styles.btnBase} ${styles.submitBtn}`}
                  >
                    {loading ? "Memproses..." : "Kirim Request"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}