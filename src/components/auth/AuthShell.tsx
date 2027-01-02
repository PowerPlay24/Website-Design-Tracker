import { ReactNode } from "react";
import styles from "./auth.module.css";

interface AuthShellProps {
  title: ReactNode;
  showLogo?: boolean;
  error?: string | null;
  children: ReactNode;
}

export function AuthShell({
  title,
  showLogo = false,
  error,
  children,
}: AuthShellProps) {
  return (
    <main className={styles.page}>
      <img
        src="/assets/login_register/Mobile%20Background.png"
        alt=""
        aria-hidden="true"
        className={`${styles.bgImage} ${styles.bgMobile}`}
      />
      <img
        src="/assets/login_register/Desktop%20Background.png"
        alt=""
        aria-hidden="true"
        className={`${styles.bgImage} ${styles.bgDesktop}`}
      />

      <div className={styles.content}>
        <div
          className={`${styles.header} ${
            showLogo ? styles.headerCentered : styles.headerLeft
          }`}
        >
          {showLogo && (
            <div className={styles.logoWrapper}>
              <div aria-hidden="true" className={styles.logoBadge} />
              <img
                src="/assets/login_register/RFID%20Signal.png"
                alt="Design Tracker logo"
                className={styles.logoIcon}
              />
            </div>
          )}
          <h1
            className={`${styles.title} ${
              showLogo ? styles.titleLogin : styles.titlePlain
            }`}
          >
            {title}
          </h1>
        </div>

        <div className={styles.card}>
          {error && (
            <p role="alert" className={styles.bannerError}>
              {error}
            </p>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}