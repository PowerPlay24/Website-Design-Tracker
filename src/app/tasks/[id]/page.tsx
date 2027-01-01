"use client"

import { UserItem, TaskItem, TaskLogItem } from "@/types/tracker";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";


function DetailTask () {
    const params = useParams();
    const router = useRouter();
    const taskId = params.id as string;
    const [user, setUser] = useState <UserItem | null> (null);
    const [task, setTask] = useState <TaskItem | null> (null);
    const [staffList, setStaffList] = useState <UserItem []> ([]);
    const [loading, setLoading] = useState (true);
    const [buttonLoading, setButtonLoading] = useState (false);
    const [error, setError] = useState <string | null> (null);
    const [selectedAssignee, setSelectedAssignee] = useState("");
    const [linkInput, setLinkInput] = useState("");
    const [noteInput, setNoteInput] = useState("");


    useEffect (() => {
        const getInfo = async () => {
            const res = await fetch("/api/auth/me")
            if (res.ok) {
                const data = await res.json();
                setUser(data.user)
                const taskRes = await fetch (`/api/tasks/${taskId}`)
                const taskData = await taskRes.json()
                if (taskRes.ok) {
                    setTask(taskData.task)
                    setLinkInput(taskData.task.linkDesign || "");
                    setSelectedAssignee(taskData.task.assigneeId || "");
                }
                else {
                    setError(taskData.error || "Tugas Tidak Ditemukan")
                }

                if (data.user.role === "ADMIN") {
                    const staffRes =await fetch ("/api/users?role=STAF")
                    if (staffRes.ok) {
                        const staffData = await staffRes.json();
                        setStaffList (staffData.users);
                    }
                }
            setLoading(false)
            }
            else {
                router.push("/login")
                return
            }
        };
    getInfo();
    }, [taskId, router]);

    const action = async (url : string, method : string, bodyObj : Record<string, unknown>) => {
        setButtonLoading(true)
        setError(null)
        try{
            const res = await fetch (url, {method : method, headers : { "Content-Type" : "application/json" }, body : JSON.stringify(bodyObj) })
            const data = await res.json()
            if (res.ok) {
                setTask((prev) => ({
                    ...data.task,
                    logs: data.task.logs ?? prev?.logs ?? [],
                }));
                setNoteInput("");
            }
            else {
                setError(data.error || "Aksi Gagal");
                return;
            }
        }
        catch {
            setError("Terjadi Kesalahan Jaringan")
        }
        finally {
            setButtonLoading(false);
        }
    }

    {/*When loading sama nggak ada tugas*/}
    if (loading) { return (<p>memuat detail...</p>)}
    if (!task) {return (<p>tugas tidak ditemukan</p>)}


    return (
        <main>
            {/*Back to dashboard dan info deadline, pemesan, assigner, assignee*/}
            <Link
            className = "underline"
            href = "/dashboard">Kembali ke Dashboard</Link>
            <p>{task.status}</p>
            <p>{task.currentRound}</p>
            <div
            className = "border">
                <p>{task.brief}</p>
                <p>{new Date(task.deadline).toLocaleDateString("id-ID")}</p>
                <p>Assigner: {task.assigner?.name}, Pemesan: {task.pemesan?.name}, 
                    dan Assignee: {task.assignee ? task.assignee.name : "Belum ditugaskan"}</p>
                {task.linkDesign && 
                <Link
                href = {task.linkDesign}
                className = "underline"> {task.linkDesign} </Link>}
            </div>

            {/*Review status*/}
            <div
            className = "border">
                {task.adminReviewed ? "sudah" : "Belum"}
                {task.pemesanReviewed ? "sudah" : "Belum"}
            </div>

            {/*Error Display*/}
            {error && <div className="p-2 border border-red-500 text-red-600">{error}</div>}

            {/*Pemilihan Assignee kalo blom kelar bagi admin*/}
            {user?.role === "ADMIN" && task.status !== "COMPLETED" && 
            <div>
                <select 
                className = "border"
                value = {selectedAssignee}
                onChange = {(e) => setSelectedAssignee(e.target.value)}>
                    <option
                    value ="">--Pilih Staf--</option>
                    {staffList.map((staf:UserItem) => (
                        <option                        
                        key = {staf.id}
                        value = {staf.id}>{staf.name}
                        </option>))}
                </select>
                    
                <button
                className = "border"
                disabled = {buttonLoading}
                onClick = {() => action(`/api/tasks/${taskId}/assign`, "PATCH", {assigneeId:selectedAssignee})}>
                Simpan Assignee
                </button>
            </div>
            }

            {/*Tampilan buat staf sesuai kondisi*/}
            {user?.role === "STAF" && task.assigneeId === user.id && (
                <div>
                {task.status === "ASSIGNED" && (
                <button
                className = "border"
                disabled = {buttonLoading}
                onClick = {() => action(`/api/tasks/${taskId}/status`, "PATCH", {status : "ON_PROGRESS"})}>Mulai Kerjakan</button>)}
                
                
                {task.status === "ON_PROGRESS" && (
                <div>
                <input
                className = "border"
                disabled = {buttonLoading}
                value = {linkInput}
                onChange = {(e) => setLinkInput(e.target.value)}/>

                <button
                className = "border"
                disabled = {buttonLoading}
                onClick = {() => action(`/api/tasks/${taskId}/link`, "PATCH", {linkDesign : linkInput})}>Simpan Link</button>
                
                <button
                className = "border"
                disabled = {buttonLoading}
                onClick = {() => action(`/api/tasks/${taskId}/status`, "PATCH", {status : "WAITING_FOR_REVIEW", linkDesign : linkInput}
                )}>Kirim Untuk di Review</button>
                </div>)}
                </div>)}

            {/*Tampilan buat pemesan dan admin sesuai sama kondisi di tugasnya*/}
            {(user?.role === "PEMESAN" || user?.role === "ADMIN") && (
                <div>
                    {task.status === "WAITING_FOR_REVIEW" && (
                        <div
                        className = "border">
                            <textarea
                            value = {noteInput}
                            className = "border"
                            placeholder="Catatan Review"
                            onChange = {(e) => setNoteInput(e.target.value)}></textarea>
                            <button
                            disabled = {buttonLoading}
                            onClick = {() => action (`/api/tasks/${taskId}/review`, "POST", {note : noteInput})}>Kirim Review</button>
                        </div>
                    )}
                    {task.status === "REVIEWED" && (
                        <div
                        className = "border">
                            <textarea
                            className = "border"
                            value = {noteInput}
                            onChange = {(e) => setNoteInput(e.target.value)}
                            placeholder = "Catatan (Wajib Jika Meminta Revisi)"></textarea>
                            <button
                            disabled = {buttonLoading}
                            className = "border"
                            onClick = {() => action (`/api/tasks/${taskId}/decision`, "POST", {decision : "APPROVE", 
                            note : noteInput})}>APPROVE</button>
                            <button
                            disabled = {buttonLoading}
                            className = "border"
                            onClick = {() => action (`/api/tasks/${taskId}/decision`, "POST", {decision : "REVISE", 
                            note : noteInput})}>REVISE</button>
                        </div>
                    )}
                </div>
            )}

            {task.logs?.map((log : TaskLogItem) => 
            <div
            className = "border"
            key = {log.id}>
                {log.round}, {log.user?.name}, {log.action}, {log.note}
            </div>)}
        </main>
    );

    
}


export default function Detail () { return (<Suspense fallback={<p>Memuat...</p>}><DetailTask /></Suspense>)}

