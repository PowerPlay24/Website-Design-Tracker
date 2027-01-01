import { InputHTMLAttributes, ReactNode } from "react";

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
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[12px] sm:text-[15px] font-bold text-black mb-1.5 sm:mb-2.5"
      >
        {label}
      </label>
      <input
        id={id}
        className={`w-full h-[40px] sm:h-[37px] rounded-[20px] border px-3.5 text-[12px] sm:text-[13px] bg-[#EAEEF6] text-black placeholder:text-black/20 outline-none transition focus:ring-2 focus:ring-[#244B96]/40 ${
          error ? "border-[#FF0000]" : "border-black"
        } ${className}`}
        {...props}
      />
      {error && (
        <p
          role="alert"
          className="mt-0.5 text-[12px] font-normal text-[#FF0000]"
        >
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
    <button
      type="submit"
      disabled={loading}
      className="w-full h-[40px] sm:h-[38px] mt-2 rounded-[18px] bg-[#244B96] hover:bg-[#1c3c7a] active:translate-y-[2px] active:shadow-[1px_2px_0px_0px_#000000] text-white font-bold text-[15px] px-4 shadow-[2px_4px_0px_0px_#000000] transition flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
    >
      {loading ? (
        <>
          <span>Memproses</span>
          <svg
            className="animate-spin h-4 w-4 text-white"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-90"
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
  return (
    <div className="mb-4 rounded-[10px] border-2 border-[#BB953D] bg-[#FFFDF5] px-3 py-2 text-[9px] sm:text-[12px] leading-snug text-black">
      {children}
    </div>
  );
}