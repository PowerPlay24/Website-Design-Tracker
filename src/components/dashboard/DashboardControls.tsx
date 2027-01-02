"use client";

import { useEffect, useRef, useState } from "react";
import { UserItem } from "@/types/tracker";
import { STATUS_LIST } from "./status";
import shared from "./dashboard.module.css";
import styles from "./DashboardControls.module.css";

interface DashboardSummaryProps {
  counts: Record<string, number>;
  activeStatus: string;
  onSelectStatus: (status: string) => void;
}

export function DashboardSummary({
  counts,
  activeStatus,
  onSelectStatus,
}: DashboardSummaryProps) {
  return (
    <section
      aria-label="Ringkasan status tugas"
      className={styles.summaryGrid}
    >
      {STATUS_LIST.map((item) => {
        const isActive = activeStatus === item.key;
        const cardClass = [
          styles.summaryCard,
          isActive ? styles.summaryCardActive : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectStatus(isActive ? "" : item.key)}
            className={cardClass}
          >
            <span className={styles.summaryCount}>{counts[item.key] ?? 0}</span>
            <span
              className={`${shared.statusPill} ${shared.statusPillSummary} ${shared[item.pillClass]}`}
            >
              <span className={shared.statusDot} aria-hidden="true" />
              <span className={shared.statusPillText}>{item.label}</span>
            </span>
          </button>
        );
      })}
    </section>
  );
}

interface FilterOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  prefix: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

function CustomDropdown({
  prefix,
  value,
  options,
  onChange,
}: CustomDropdownProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const currentLabel =
    options.find((opt) => opt.value === value)?.label ?? "Semua";

  return (
    <div ref={wrapRef} className={styles.dropdownWrap}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={styles.dropdownTrigger}
      >
        <span className={styles.dropdownTriggerText}>
          {prefix}: {currentLabel}
        </span>
        <svg
          className={`${styles.dropdownChevron} ${
            open ? styles.dropdownChevronOpen : ""
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div role="listbox" className={styles.dropdownMenu}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value || "all"}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`${styles.dropdownOption} ${
                  isSelected ? styles.dropdownOptionActive : ""
                }`}
              >
                {opt.value ? opt.label : `${prefix}: Semua`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface DashboardFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  isAdmin: boolean;
  assigneeFilter: string;
  onAssigneeChange: (value: string) => void;
  staff: UserItem[];
}

export function DashboardFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  isAdmin,
  assigneeFilter,
  onAssigneeChange,
  staff,
}: DashboardFiltersProps) {
  const statusOptions: FilterOption[] = [
    { value: "", label: "Semua" },
    ...STATUS_LIST.map((item) => ({ value: item.key, label: item.label })),
  ];

  const assigneeOptions: FilterOption[] = [
    { value: "", label: "Semua" },
    ...staff.map((member) => ({ value: member.id, label: member.name })),
  ];

  return (
    <section aria-label="Pencarian dan filter" className={styles.filterBar}>
      <div className={styles.searchWrap}>
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari judul/brief..."
          aria-label="Cari judul atau brief tugas"
          className={styles.searchInput}
        />
        <svg
          className={styles.searchIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="20" y1="20" x2="16.2" y2="16.2" />
        </svg>
      </div>

      <CustomDropdown
        prefix="Status"
        value={statusFilter}
        options={statusOptions}
        onChange={onStatusChange}
      />

      {isAdmin && (
        <CustomDropdown
          prefix="Assignee"
          value={assigneeFilter}
          options={assigneeOptions}
          onChange={onAssigneeChange}
        />
      )}
    </section>
  );
}