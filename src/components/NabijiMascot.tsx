export type MascotMood = "idle" | "thinking" | "cheering" | "celebrating";

interface NabijiMascotProps {
  mood?: MascotMood;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Playful animated SVG mascot ("ნაბიჯი-ბოტი") that reacts to learning states.
 */
export function NabijiMascot({
  mood = "idle",
  size = "md",
  className = "",
}: NabijiMascotProps) {
  const sizeClass =
    size === "sm" ? "w-10 h-10" : size === "lg" ? "w-20 h-20" : "w-14 h-14";

  const motionClass =
    mood === "celebrating"
      ? "animate-nabiji-wiggle"
      : mood === "thinking"
        ? "animate-nabiji-float"
        : "animate-nabiji-float";

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${motionClass} ${className}`}>
      {/* Soft ambient glow behind mascot */}
      <span
        aria-hidden="true"
        className={`absolute inset-1 rounded-full blur-md opacity-55 transition-colors duration-300 ${
          mood === "celebrating"
            ? "bg-emerald-400"
            : mood === "cheering"
              ? "bg-amber-400"
              : "bg-blue-400"
        }`}
      />

      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-full drop-shadow-sm"
        aria-hidden="true"
      >
        {/* Antenna stem & glowing star tip */}
        <line
          x1="40"
          y1="18"
          x2="40"
          y2="9"
          stroke={mood === "celebrating" ? "#10b981" : "#f59e0b"}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle
          cx="40"
          cy="7"
          r="4.5"
          fill={mood === "celebrating" ? "#34d399" : "#fbbf24"}
        />

        {/* Side ear pods */}
        <rect x="8" y="34" width="7" height="16" rx="3.5" fill="#1d4ed8" />
        <rect x="65" y="34" width="7" height="16" rx="3.5" fill="#1d4ed8" />

        {/* Main rounded bot body/head */}
        <rect
          x="13"
          y="18"
          width="54"
          height="48"
          rx="18"
          fill="url(#nabijiBodyGrad)"
          stroke="#93c5fd"
          strokeWidth="2"
        />

        {/* Inner visor screen */}
        <rect
          x="20"
          y="27"
          width="40"
          height="26"
          rx="10"
          fill="#0f172a"
        />

        {/* Rosy cheeks */}
        <circle cx="25" cy="46" r="2.6" fill="#fb7185" opacity="0.65" />
        <circle cx="55" cy="46" r="2.6" fill="#fb7185" opacity="0.65" />

        {/* Expressive Eyes */}
        {mood === "celebrating" ? (
          <>
            <path
              d="M27 40C28.5 36.5 32.5 36.5 34 40"
              stroke="#34d399"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M46 40C47.5 36.5 51.5 36.5 53 40"
              stroke="#34d399"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        ) : mood === "cheering" ? (
          <>
            <path
              d="M27 39.5C28.5 36.5 32.5 36.5 34 39.5"
              stroke="#fbbf24"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M46 39.5C47.5 36.5 51.5 36.5 53 39.5"
              stroke="#fbbf24"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </>
        ) : mood === "thinking" ? (
          <>
            <circle cx="30" cy="37" r="3.4" fill="#60a5fa" />
            <circle cx="50" cy="36" r="3.8" fill="#60a5fa" />
            <circle cx="31" cy="35.8" r="1.2" fill="#ffffff" />
            <circle cx="51" cy="34.8" r="1.3" fill="#ffffff" />
          </>
        ) : (
          <g className="animate-nabiji-blink">
            <circle cx="30.5" cy="39" r="3.6" fill="#60a5fa" />
            <circle cx="49.5" cy="39" r="3.6" fill="#60a5fa" />
            <circle cx="31.5" cy="37.8" r="1.3" fill="#ffffff" />
            <circle cx="50.5" cy="37.8" r="1.3" fill="#ffffff" />
          </g>
        )}

        {/* Mouth expression */}
        {mood === "thinking" ? (
          <circle cx="41" cy="46" r="2.2" fill="#93c5fd" />
        ) : mood === "celebrating" || mood === "cheering" ? (
          <path
            d="M34 45C36 49 44 49 46 45"
            stroke="#34d399"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M35 45.5C37.2 48 42.8 48 45 45.5"
            stroke="#93c5fd"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Little graduation/step badge on chest */}
        <path
          d="M35 60H45"
          stroke="#bfdbfe"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        <defs>
          <linearGradient id="nabijiBodyGrad" x1="13" y1="18" x2="67" y2="66" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3b82f6" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
