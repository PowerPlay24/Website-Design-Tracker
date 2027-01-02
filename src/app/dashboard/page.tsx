"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TaskItem, UserItem } from "@/types/tracker";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import {
  DashboardFilters,
  DashboardSummary,
} from "@/components/dashboard/DashboardControls";
import { DashboardTaskList } from "@/components/dashboard/DashboardTaskList";
import styles from "@/components/dashboard/dashboard.module.css";

// Note to self, once the admin dashboard UI is ready, set this to true 
const ENABLE_ADMIN_UI = false;

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<UserItem | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [allTasks, setAllTasks] = useState<TaskItem[]>([]);
  const [staff, setStaff] = useState<UserItem[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Load current user (and staff list only when Admin UI is enabled)
  useEffect(() => {
    let ignore = false;

    const getInfo = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) {
          if (!ignore) router.push("/login");
          return;
        }
        const data = await res.json();
        if (ignore) return;
        setUser(data.user);

        if (ENABLE_ADMIN_UI && data.user.role === "ADMIN") {
          const staffRes = await fetch("/api/users?role=STAF");
          if (staffRes.ok && !ignore) {
            const staffData = await staffRes.json();
            setStaff(staffData.users);
          }
        }
      } catch {
        if (!ignore) router.push("/login");
      }
    };

    getInfo();
    return () => {
      ignore = true;
    };
  }, [router]);

  // Debounce search so typing doesn't spam /api/tasks
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch filtered tasks from API (keeps server-side RBAC in route.ts)
  useEffect(() => {
    if (!user) return;
    let ignore = false;

    const getTasks = async () => {
      const canUseAssignee = ENABLE_ADMIN_UI && user.role === "ADMIN";
      const params = new URLSearchParams();
      if (statusFilter) {
        params.set("status", statusFilter);
      }
      if (assigneeFilter && canUseAssignee) {
        params.set("assigneeId", assigneeFilter);
      }
      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      const hasFilters = Boolean(
        statusFilter || (assigneeFilter && canUseAssignee) || debouncedSearch
      );

      setLoading(true);
      setError(null);

      try {
        const query = params.toString();
        const res = await fetch(query ? `/api/tasks?${query}` : "/api/tasks");
        const data = await res.json();
        if (ignore) return;

        if (!res.ok) {
          setError(data.error || "Tugas gagal memuat");
          return;
        }

        setTasks(data.tasks);
        if (!hasFilters) {
          setAllTasks(data.tasks);
        }
      } catch {
        if (!ignore) {
          setError("Terjadi kesalahan jaringan, harap coba lagi.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    getTasks();
    return () => {
      ignore = true;
    };
  }, [user, debouncedSearch, statusFilter, assigneeFilter, refreshKey]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const task of allTasks) {
      counts[task.status] = (counts[task.status] ?? 0) + 1;
    }
    return counts;
  }, [allTasks]);

  const activeCount = useMemo(
    () => allTasks.filter((task) => task.status !== "COMPLETED").length,
    [allTasks]
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setAssigneeFilter("");
  };

  if (!user) {
    return <div className={styles.pageLoader}>Memuat...</div>;
  }

  const isAdmin = user.role === "ADMIN";
  const showAssigneeFilter = ENABLE_ADMIN_UI && isAdmin;
  const canCreate = user.role === "PEMESAN" || (ENABLE_ADMIN_UI && isAdmin);
  const isFiltered = Boolean(
    search.trim() || statusFilter || (showAssigneeFilter && assigneeFilter)
  );

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <DashboardHeader
          user={user}
          activeCount={activeCount}
          canCreate={canCreate}
          onLogout={handleLogout}
        />

        <DashboardSummary
          counts={statusCounts}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />

        <DashboardFilters
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          isAdmin={showAssigneeFilter}
          assigneeFilter={assigneeFilter}
          onAssigneeChange={setAssigneeFilter}
          staff={staff}
        />

        <DashboardTaskList
          tasks={tasks}
          loading={loading}
          error={error}
          isFiltered={isFiltered}
          canCreate={canCreate}
          onRetry={() => setRefreshKey((prev) => prev + 1)}
          onResetFilters={handleResetFilters}
        />
      </div>
    </main>
  );
}