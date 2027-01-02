"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserItem } from "@/types/tracker";
import { formatRoleLabel } from "./status";
import shared from "./dashboard.module.css";
import styles from "./DashboardHeader.module.css";

interface DashboardHeaderProps {
  user: UserItem;
  activeCount: number;
  canCreate: boolean;
  onLogout: () => void;
}

export function DashboardHeader({
  user,
  activeCount,
  canCreate,
  onLogout,
}: DashboardHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const roleLabel = formatRoleLabel(user.role);

  return (
    <>
      <nav className={styles.navbar}>
        <Link href="/dashboard" className={styles.brand}>
          <span className={styles.brandLogoWrap}>
            <span aria-hidden="true" className={styles.brandBadge} />
            <img
              src="/assets/login_register/RFID%20Signal.png"
              alt=""
              aria-hidden="true"
              className={styles.brandIcon}
            />
          </span>
          <span className={styles.brandText}>Design Tracker</span>
        </Link>

        <div ref={menuRef} className={styles.userMenuWrap}>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={styles.userButton}
          >
            <span className={styles.avatarCircle} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-3.87 3.58-7 8-7s8 3.13 8 7" />
              </svg>
            </span>
            <span className={styles.userLabel}>
              {user.name}, {roleLabel}
            </span>
          </button>

          {menuOpen && (
            <div role="menu" className={styles.userPopover}>
              <div className={styles.popoverName}>{user.name}</div>
              <div className={styles.popoverRole}>{user.role}</div>
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                className={styles.logoutBtn}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      <header className={styles.heroBanner}>
        <h1 className={styles.heroTitle}>
          Halo, <span className={styles.heroNameAccent}>{user.name}!</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Daftar Tugas - {activeCount} desain masih berjalan
        </p>
        {canCreate && (
          <Link href="/tasks/new" className={shared.createBtn}>
            <span aria-hidden="true">+</span>
            <span>Buat Request</span>
          </Link>
        )}
      </header>
    </>
  );
}