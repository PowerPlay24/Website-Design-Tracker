import { InputHTMLAttributes, ReactNode } from "react";
import styles from "./auth.module.css";

interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
}

export function AuthInput({
  id,
  label,
  error,
  className = "",
  ...props
}: AuthInputProps) {
  const inputClassName = [
    styles.input,
    error ? styles.inputError : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input id={id} className={inputClassName} {...props} />
      {error && (
        <p role="alert" className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

interface AuthSubmitButtonProps {
  loading: boolean;
  label: string;
}

export function AuthSubmitButton({ loading, label }: AuthSubmitButtonProps) {
  return (
    <button type="submit" disabled={loading} className={styles.submitButton}>
      {loading ? (
        <>
          <span>Memproses</span>
          <svg className={styles.spinner} viewBox="0 0 24 24" fill="none">
            <circle
              className={styles.spinnerTrack}
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className={styles.spinnerHead}
              fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
            />
          </svg>
        </>
      ) : (
        label
      )}
    </button>
  );
}

export function AuthNotice({ children }: { children: ReactNode }) {
  return <div className={styles.notice}>{children}</div>;
}