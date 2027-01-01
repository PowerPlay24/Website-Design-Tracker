import { ReactNode } from "react";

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
    <main className="relative min-h-screen w-full overflow-hidden flex flex-col items-center justify-center px-4 py-10 bg-[#4D6BAF]">
      <img
        src="/assets/login_register/Mobile%20Background.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover sm:hidden"
      />
      <img
        src="/assets/login_register/Desktop%20Background.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover hidden sm:block"
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-[310px] sm:max-w-[416px] flex flex-col items-center">
        {/* Header Logo & Title */}
        <div
          className={`w-full flex items-center gap-3 sm:gap-3.5 mb-6 sm:mb-7 text-white ${
            showLogo ? "justify-center" : "justify-start"
          }`}
        >
          {showLogo && (
            <div className="relative flex items-center justify-center w-[60px] h-[60px] sm:w-[70px] sm:h-[70px] shrink-0">
              <div
                aria-hidden="true"
                className="absolute w-[52px] h-[52px] sm:w-[60px] sm:h-[60px] rounded-[10px] -rotate-[10deg] bg-[#EC7272]"
              />
              <img
                src="/assets/login_register/RFID%20Signal.png"
                alt="Design Tracker logo"
                className="relative z-10 w-[42px] h-[42px] sm:w-[50px] sm:h-[50px] rotate-0 object-contain"
              />
            </div>
          )}
          <h1
            className={`font-bold leading-tight text-left text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.2)] ${
              showLogo
                ? "text-[21px] sm:text-[30px]"
                : "text-[21px] sm:text-[25px]"
            }`}
          >
            {title}
          </h1>
        </div>

        {/* Card */}
        <div className="w-full bg-white text-black rounded-[20px] sm:rounded-[40px] border-2 border-black shadow-[4px_5px_0px_0px_#000000] px-5 py-7 sm:px-[30px] sm:py-10">
          {error && (
            <p
              role="alert"
              className="mb-3.5 text-[12px] font-normal text-[#FF0000]"
            >
              {error}
            </p>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}