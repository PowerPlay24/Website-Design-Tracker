import Link from "next/link";
import { TaskItem } from "@/types/tracker";
import { STATUS_LIST, formatDeadline, getStatusMeta } from "./status";
import shared from "./dashboard.module.css";
import styles from "./DashboardTaskList.module.css";

interface DashboardTaskListProps {
  tasks: TaskItem[];
  loading: boolean;
  error: string | null;
  isFiltered: boolean;
  canCreate: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
}

export function DashboardTaskList({
  tasks,
  loading,
  error,
  isFiltered,
  canCreate,
  onRetry,
  onResetFilters,
}: DashboardTaskListProps) {
  if (loading) {
    return (
      <div className={styles.skeletonWrap} aria-label="Memuat daftar tugas">
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
        <div className={styles.skeletonBar} />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className={styles.stateErrorWrap}>
        <p className={styles.stateTitle}>Gagal memuat daftar tugas</p>
        <p className={styles.stateHint}>{error}</p>
        <button type="button" onClick={onRetry} className={styles.retryBtn}>
          Coba Lagi
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    if (isFiltered) {
      return (
        <div className={styles.stateWrap}>
          <p className={styles.stateTitle}>Tidak ada hasil</p>
          <button
            type="button"
            onClick={onResetFilters}
            className={styles.resetBtn}
          >
            Reset Filter
          </button>
        </div>
      );
    }

    return (
      <div className={styles.stateWrap}>
        <svg
          className={styles.stateIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
        </svg>
        <p className={styles.stateTitle}>Belum ada tugas</p>
        {canCreate && (
          <Link href="/tasks/new" className={shared.createBtn}>
            <span aria-hidden="true">+</span>
            <span>Buat Request</span>
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className={styles.tablePanel}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.theadRow}>
              <th scope="col" className={`${styles.th} ${styles.thTitle}`}>
                Judul
              </th>
              <th scope="col" className={styles.th}>
                Status
              </th>
              <th scope="col" className={styles.th}>
                Assigner
              </th>
              <th scope="col" className={styles.th}>
                Pemesan
              </th>
              <th scope="col" className={styles.th}>
                Assignee
              </th>
              <th scope="col" className={styles.th}>
                Deadline
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task, idx) => {
              const meta = getStatusMeta(task.status);
              const { date, time } = formatDeadline(task.deadline);
              const rowClass =
                idx % 2 === 1 ? `${styles.tr} ${styles.trAlt}` : styles.tr;

              return (
                <tr key={task.id} className={rowClass}>
                  <td className={`${styles.td} ${styles.tdTitle}`}>
                    <span
                      aria-hidden="true"
                      className={`${styles.rowAccentBar} ${shared[meta.accentClass]}`}
                    />
                    <Link
                      href={`/tasks/${task.id}`}
                      className={styles.taskTitleLink}
                    >
                      {task.title}
                    </Link>
                  </td>
                  <td className={styles.td}>
                    <span
                      className={`${shared.statusPill} ${shared[meta.pillClass]}`}
                    >
                      <span className={shared.statusDot} aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                  </td>
                  <td className={styles.td}>{task.assigner?.name ?? "-"}</td>
                  <td className={styles.td}>{task.pemesan?.name ?? "-"}</td>
                  <td className={styles.td}>
                    {task.assignee ? (
                      task.assignee.name
                    ) : (
                      <span className={styles.unassigned}>
                        Belum ditugaskan
                      </span>
                    )}
                  </td>
                  <td className={styles.td}>
                    {date}
                    {time && (
                      <span className={styles.deadlineTime}>{time}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className={styles.mobileList}>
        {tasks.map((task) => {
          const meta = getStatusMeta(task.status);
          const { date, time } = formatDeadline(task.deadline);

          return (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className={styles.mobileCard}
            >
              <div
                className={`${styles.mobileCardHeader} ${shared[meta.accentClass]}`}
              >
                <span
                  className={`${shared.statusPill} ${shared[meta.pillClass]}`}
                >
                  <span className={shared.statusDot} aria-hidden="true" />
                  <span>{meta.label}</span>
                </span>
                <span
                  className={`${styles.mobileDeadline} ${
                    meta.isDark
                      ? styles.mobileDeadlineLight
                      : styles.mobileDeadlineDark
                  }`}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <polyline points="12 7 12 12 15 14" />
                  </svg>
                  <span>
                    {date} {time}
                  </span>
                </span>
              </div>

              <div className={styles.mobileBody}>
                <div className={styles.progressTrack} aria-hidden="true">
                  {STATUS_LIST.map((stage) => (
                    <span
                      key={stage.key}
                      className={`${styles.progressSegment} ${
                        stage.step <= meta.step
                          ? shared[meta.accentClass]
                          : ""
                      }`}
                    />
                  ))}
                </div>

                <h2 className={styles.mobileTitle}>{task.title}</h2>

                <div className={styles.mobileMeta}>
                  <span>
                    Assigner: <strong>{task.assigner?.name ?? "-"}</strong>
                  </span>
                  <span>
                    Pemesan: <strong>{task.pemesan?.name ?? "-"}</strong>
                  </span>
                  <span>
                    Assignee:{" "}
                    <strong>{task.assignee?.name ?? "Belum"}</strong>
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}