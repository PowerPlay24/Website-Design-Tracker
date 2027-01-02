"use client";

import { UserItem } from "@/types/tracker";
import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";


export default function NewTask () {
    const router = useRouter ();
    const [user, setUser] = useState <UserItem | null> (null);
    const [pemesanList, setPemesanList] = useState <UserItem[]> ([]);
    const [loading, setLoading] = useState (false);
    const [error, setError] = useState <string | null> (null)
    const [title, setTitle] = useState ("");
    const [brief, setBrief] = useState ("");
    const [deadline, setDeadline] = useState ("");
    const [pemesanId, setPemesanId] = useState ("");

    //ambil data dari api buat bikin task baru
    useEffect (() => {
        const newTask = async () => {
            const res = await fetch ("/api/auth/me")
            if (!res.ok) {
                router.push("/login")
            }
            else {
                const userData = await res.json()
                setUser(userData.user)
                if (userData.user.role === "STAF") {
                    router.push("/dashboard")
                }
                else if (userData.user.role === "ADMIN") {
                    const pemesanRes = await fetch ("/api/users?role=PEMESAN")
                    if (pemesanRes.ok){
                        const pemesanData = await pemesanRes.json()
                        setPemesanList(pemesanData.users)
                    }
                }
            }
        }
        newTask()
}, [router]);

    const submit = async (e : FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const payload =
                user?.role === "ADMIN" && pemesanId.trim()
                    ? { title, brief, deadline, pemesanId }
                    : { title, brief, deadline };
            const res = await fetch("/api/tasks", {method : "POST", headers : {"Content-Type" : "application/json"}, 
                body : JSON.stringify(payload)})
            const data = await res.json();
            if (res.ok) {
                setLoading(false);
                router.push("/dashboard");
                router.refresh();
            }
            else {
                setError(data.error || "Gagal Memuat Request");
                setLoading(false);
                return
            }
        }
        catch {
            setError("Terjadi Kesalahan Jaringan, Harap Coba Lagi")
            setLoading(false);
        }
    };


    return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm border p-6 rounded">
        <h1 className="text-xl font-bold mb-4">Request Design</h1>

        {error && (
          <div className="mb-4 p-3 border border-red-500 text-red-600 text-sm rounded">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
        <div>
            <label className="block text-sm font-medium mb-1">
              Judul
            </label>
            <input
            id="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul"
            className="w-full border p-2 rounded"
            />
        </div>

        <div>
            <label className="block text-sm font-medium mb-1">
              Brief
            </label>
            <textarea
            id="brief"
            required 
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Jelaskan detail desain"
            className="w-full border p-2 rounded"
            />
        </div>

        <div>
            <label className="block text-sm font-medium mb-1">
                Deadline
            </label>
            <input
            id = "deadline"
            required type = "date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            onClick={(e) => e.currentTarget.showPicker()}
            className="w-full border p-2 rounded"
            >
            </input>
        </div>

        {user?.role === "ADMIN" && (
            <select
            className="w-full border p-2 rounded"
            required value = {pemesanId}
            onChange = {(e) => setPemesanId (e.target.value)}>
                <option
                value = "">--Pilih Pemesan--</option>
                {pemesanList.map((pemesan : UserItem) => <option
                key = {pemesan.id}
                value = {pemesan.id}>
                    {pemesan.name}
                </option>)}
            </select>
        )}

          <button
            type="submit"
            disabled={loading}
            className="w-full border bg-black text-white p-2 rounded disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Request"}
          </button>

        <Link
        href = "/dashboard"
        className = "underline">Kembali ke dashboard</Link>
        </form>

      </div>
    </main>
);
}