"use client";

import { UserItem, TaskItem} from "@/types/tracker";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link"; 

export default function Dashboard (){
    const router = useRouter();
    const [user, setUser] = useState <UserItem | null> (null);
    const [tasks, setTasks] = useState <TaskItem[]> ([]);
    const [staff, setStaff] = useState <UserItem[]> ([]);
    const [search, setSearch] = useState ("");
    const [statusFilter, setStatusFilter] = useState ("");
    const [assigneeFilter, setAssigneeFilter] = useState ("");
    const [loading, setLoading] = useState (true);
    const [error, setError] = useState <string | null> (null);
    const allStatuses = ["WAITING_FOR_ASSIGNEE", "ASSIGNED", "ON_PROGRESS", "WAITING_FOR_REVIEW", "REVIEWED", "COMPLETED"];

    //Function cari info kalo kgk ada dilempar ke login
    useEffect (() => {
        const getInfo = async () => {
            const res = await fetch ("/api/auth/me");
            if (res.ok) {
                const data = await res.json();
                setUser(data.user);
                if (data.user.role === "ADMIN"){
                    const staffRes =await fetch ("/api/users?role=STAF")
                    if (staffRes.ok) {
                        const staffData = await staffRes.json();
                        setStaff (staffData.users);
                    }
                }
            }
            else {
                router.push("/login");
            }
        }
        getInfo();
    }, [router]);


    //URL builder
    useEffect (() => {
        if (!user){return};
        const getTasks = async () => {
            const params = new URLSearchParams ();
            if (statusFilter){
                params.set("status", statusFilter);
            };
            if (assigneeFilter && user.role === "ADMIN"){
                params.set("assigneeId", assigneeFilter)
            };
            if (search.trim()){
                params.set ("search", search.trim());
            };

            setLoading(true); 
            setError(null); 


            //Pengambil tugas dan Error Handler
            try {
                const res = await fetch (`/api/tasks?${params.toString()}`);
                const data = await res.json();

                if (res.ok) {
                    setTasks(data.tasks);
                    }
                else {
                    setError(data.error || "Tugas Gagal Memuat");
                }
            }

            catch {
                setError("Terjadi Kesalahan Jaringan");
            }
            
            finally {
                setLoading(false);
            };
        };
        getTasks();    
    },[user, search, statusFilter, assigneeFilter]);
    
    const handleLogout = async () => {
        await fetch ("/api/auth/logout", {method: "POST"});
        router.push("/login");
        router.refresh();
    };

    if (!user) return (
        <p> Memuat... </p>
    );

    return(
    <main className = "items-center">
        {/*dashboard atas*/}
        <header className = "border-white border flex gap-4 items-start y-3">
        <h1>Dashboard</h1>
        <h1>{user.name}</h1>
        <h1>{user.role}</h1>
        
        <div className = "justify-between">
        <button 
        className = "border-white border-2 hover:bg-white"
        onClick = {handleLogout}>Log Out</button>

        {(user.role === "ADMIN" || user.role === "PEMESAN") &&
        <Link
        className = "underline" 
        href = "/tasks/new"> + Buat Request</Link>}
        </div>
        </header>

        {/*info per status*/}
        <section 
        className = "grid grid-cols-6 items-center" 
        >{allStatuses.map((status) => (
            <div key={status} className="border p-3 rounded text-center">
            <div className="text-xl font-bold">
            {tasks.filter((t: TaskItem) => t.status === status).length}
            </div>
            <div className="text-xs">{status}</div>
            </div>
        ))}</section>

        {/*search bar, filter, panel*/}
        <section>
            <input
            value = {search}
            type = "text"
            onChange = {(e) => setSearch(e.target.value)}
            placeholder = "Cari Judul"
            className = "flex gap-x-2 border">
            </input>
            <select
            className = "text-white"
            value = {statusFilter}
            onChange = {(e) => setStatusFilter(e.target.value)}>
                <option
                value = "">Semua Pilihan</option>
                {allStatuses.map ((status) =><option
                key = {status}
                value = {status} >{status}</option>)}
            </select>
            {(user.role === "ADMIN") && 
            <select
            value = {assigneeFilter}
            onChange = {(e) => setAssigneeFilter(e.target.value)}>
                <option
                value = ""> Semua Pilihan </option>
                {staff.map ((staff : UserItem) => <option
                key = {staff.id}
                value = {staff.id}>{staff.name}</option>)}
            </select>}
        </section>

        {/*Error*/}
        {error && <div
        className = "border border-red-700 text-red-500">
            {error}</div>}

        {/*Daftar tugas*/}
        {loading ? (<p>Memuat Daftar Tugas...</p>) : tasks.length === 0 ? (<p>Belum Ada Tugas</p>) :
        (tasks.map ((tasks : TaskItem) => <div
        key = {tasks.id} 
        className = "space-y-3">
            {tasks.title} {tasks.pemesan?.name} {tasks.assigner?.name} 
            {tasks.assignee ? tasks.assignee.name : "Belum ditugaskan"} {tasks.status} {new Date(tasks.deadline).toLocaleDateString("id-ID")}
            <Link 
            className = "underline"
            href = {`/tasks/${tasks.id}`}>Detail</Link> 
        </div>))}


    </main>);

}
