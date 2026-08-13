import { useState, useRef, useEffect } from "react";
import { PageTransition } from './PageTransition';
import { Moon, ShieldAlert, Check, Clock } from "lucide-react";
import { cn } from "../utils";
import { motion } from "motion/react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.1, 0.25, 1] as const } },
};


function CustomCheckbox({
  checked,
  onChange,
  label,
  colorClass = "bg-primary border-primary",
}: {
  checked: boolean;
  onChange: (c: boolean) => void;
  label: string;
  colorClass?: string;
}) {
  return (
    <label
      className="flex items-center gap-2 text-sm text-text-main cursor-pointer select-none font-bold"
      onClick={(e) => {
        e.preventDefault();
        onChange(!checked);
      }}
    >
      <div
        className={cn(
          "w-4 h-4 rounded-2xl border flex items-center justify-center transition-all duration-300 shadow-sm",
          checked ? colorClass : "border-border-strong bg-surface",
        )}
      >
        {checked && <Check className="w-3 h-3 text-primary-text" />}
      </div>
      {label}
    </label>
  );
}

function CustomTimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [hStr, mStr] = value.split(":");
  const hNum = parseInt(hStr, 10);
  const isPM = hNum >= 12;
  const h12 = hNum % 12 || 12;

  const displayVal = `${h12.toString().padStart(2, "0")}:${mStr} ${isPM ? "pm" : "am"}`;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [isOpen]);

  const updateTime = (newH12: number, newM: string, newPM: boolean) => {
    let h24 = newH12;
    if (newPM && h24 < 12) h24 += 12;
    if (!newPM && h24 === 12) h24 = 0;
    onChange(`${h24.toString().padStart(2, "0")}:${newM}`);
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between gap-2 bg-surface border border-border hover:border-border-strong shadow-xs rounded-2xl px-3 py-1.5 text-xs font-bold text-text-main focus:outline-none transition-colors w-auto min-w-27.5 whitespace-nowrap"
      >
        <span className="whitespace-nowrap">{displayVal}</span>
        <Clock className="w-3.5 h-3.5 text-text-muted" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-surface border border-border rounded-3xl shadow-lg p-2 flex gap-2 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex flex-col h-48 overflow-y-auto scrollbar-thin pr-1">
            {Array.from({ length: 12 }).map((_, i) => (
              <button
                key={`h-${i}`}
                onClick={() => updateTime(i + 1, mStr, isPM)}
                className={cn(
                  "px-3 py-1.5 text-sm font-bold rounded-3xl transition-all duration-300 ",
                  h12 === i + 1
                    ? "bg-primary text-primary-text"
                    : "text-text-muted hover:bg-surface-hover hover:text-text-main",
                )}
              >
                {(i + 1).toString().padStart(2, "0")}
              </button>
            ))}
          </div>
          <div className="flex flex-col h-48 overflow-y-auto scrollbar-thin pr-1">
            {Array.from({ length: 12 }).map((_, i) => {
              // showing in 5 min increments for a cleaner picker
              const min = i * 5;
              const minStr = min.toString().padStart(2, "0");
              return (
                <button
                  key={`m-${i}`}
                  onClick={() => updateTime(h12, minStr, isPM)}
                  className={cn(
                    "px-3 py-1.5 text-sm font-bold rounded-xl transition-all duration-300 ",
                    mStr === minStr
                      ? "bg-primary text-primary-text"
                      : "text-text-muted hover:bg-surface-hover hover:text-text-main",
                  )}
                >
                  {minStr}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => updateTime(h12, mStr, false)}
              className={cn(
                "px-3 py-1.5 text-sm font-bold rounded-3xl transition-all duration-300 ",
                !isPM
                  ? "bg-primary text-primary-text"
                  : "text-text-muted hover:bg-surface-hover",
              )}
            >
              AM
            </button>
            <button
              onClick={() => updateTime(h12, mStr, true)}
              className={cn(
                "px-3 py-1.5 text-sm font-bold rounded-3xl transition-all duration-300 ",
                isPM
                  ? "bg-primary text-primary-text"
                  : "text-text-muted hover:bg-surface-hover",
              )}
            >
              PM
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handler);
      return () => document.removeEventListener("mousedown", handler);
    }
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 bg-surface border border-border hover:border-border-strong rounded-3xl px-3 py-2 text-sm text-text-main font-bold focus:outline-none transition-all duration-300 shadow-sm"
      >
        <span>{value}</span>
        <svg
          className="w-4 h-4 text-text-muted"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          ></path>
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full bg-surface border border-border rounded-3xl shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-200 max-h-48 overflow-y-auto scrollbar-thin">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                onChange(opt);
                setIsOpen(false);
              }}
              className={cn(
                "w-full text-left px-3 py-2 text-sm font-bold transition-all duration-300 ",
                value === opt
                  ? "bg-primary/10 text-primary"
                  : "text-text-muted hover:bg-surface-hover hover:text-text-main",
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BedtimeFocus() {
  const [bedtimeEnabled, setBedtimeEnabled] = useState(true);
  const [focusEnabled, setFocusEnabled] = useState(false);

  const [startTime, setStartTime] = useState("22:30");
  const [endTime, setEndTime] = useState("07:00");

  const [bedtimeDim, setBedtimeDim] = useState(true);
  const [bedtimeBlock, setBedtimeBlock] = useState(true);

  const [focusDuration, setFocusDuration] = useState("1 Hour");
  const [focusMute, setFocusMute] = useState(true);
  const [focusWhitelist, setFocusWhitelist] = useState(true);

  return (
    <PageTransition className="p-6 md:p-8 space-y-6 max-w-4xl mx-auto">
      <header>
        <h2 className="text-2xl font-bold text-text-main tracking-tight font-display">
          Bedtime & Focus
        </h2>
        <p className="text-text-muted mt-1 text-xs font-medium">
          Manage systemic rules to help you detach from screens at night and
          focus deeply during the day.
        </p>
      </header>

      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Bedtime Mode */}
        <motion.div
          variants={itemVariants}
          className={cn(
            "border rounded-2xl p-5 transition-all duration-200 shadow-xs",
            bedtimeEnabled
              ? "bg-surface border-google-blue/30"
              : "bg-bg border-border",
          )}
        >
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "p-2 rounded-3xl transition-all duration-300 ",
                  bedtimeEnabled
                    ? "bg-secondary/30 text-secondary-text"
                    : "bg-surface text-text-muted",
                )}
              >
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-text-main">
                  Bedtime Mode
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  Wind down before sleep.
                </p>
              </div>
            </div>
            <button
              onClick={() => setBedtimeEnabled(!bedtimeEnabled)}
              className={cn(
                "w-11 h-6 rounded-full transition-all duration-300 relative",
                bedtimeEnabled ? "bg-primary" : "bg-surface-hover",
              )}
            >
              <div
                className={cn(
                  "w-4 h-4 bg-primary-text rounded-full absolute top-1 transition-transform",
                  bedtimeEnabled ? "translate-x-6" : "translate-x-1",
                )}
              />
            </button>
          </div>

          <div
            className={cn(
              "space-y-4",
              !bedtimeEnabled && "opacity-50 pointer-events-none",
            )}
          >
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-2 block">
                Schedule
              </label>
              <div className="flex items-center gap-2">
                <CustomTimePicker value={startTime} onChange={setStartTime} />
                <span className="text-text-muted text-sm font-bold">to</span>
                <CustomTimePicker value={endTime} onChange={setEndTime} />
              </div>
            </div>

            <div className="pt-4 border-t border-border space-y-3 mt-4">
              <CustomCheckbox
                checked={bedtimeDim}
                onChange={setBedtimeDim}
                label="Dim screen automatically"
                colorClass="bg-primary border-primary"
              />
              <CustomCheckbox
                checked={bedtimeBlock}
                onChange={setBedtimeBlock}
                label="Block entertainment apps"
                colorClass="bg-primary border-primary"
              />
            </div>
          </div>
        </motion.div>

        {/* Focus Mode */}
        <motion.div
          variants={itemVariants}
          className={cn(
            "border rounded-3xl p-6 transition-all duration-300 shadow-sm",
            focusEnabled
              ? "bg-surface border-border"
              : "bg-bg border-border-strong",
          )}
        >
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "p-2 rounded-3xl transition-all duration-300 ",
                  focusEnabled
                    ? "bg-primary/20 text-primary"
                    : "bg-surface text-text-muted",
                )}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-text-main">
                  Deep Work Mode
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  Eliminate all distractions.
                </p>
              </div>
            </div>
            <button
              onClick={() => setFocusEnabled(!focusEnabled)}
              className={cn(
                "w-11 h-6 rounded-full transition-all duration-300 relative",
                focusEnabled ? "bg-primary" : "bg-surface-hover",
              )}
            >
              <div
                className={cn(
                  "w-4 h-4 bg-primary-text rounded-full absolute top-1 transition-transform",
                  focusEnabled ? "translate-x-6" : "translate-x-1",
                )}
              />
            </button>
          </div>

          <div
            className={cn(
              "space-y-4",
              !focusEnabled && "opacity-50 pointer-events-none",
            )}
          >
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-2 block">
                Duration
              </label>
              <CustomDropdown
                value={focusDuration}
                onChange={setFocusDuration}
                options={["1 Hour", "2 Hours", "Until 5:00 PM", "Indefinite"]}
              />
            </div>

            <div className="pt-4 border-t border-border space-y-3 mt-4">
              <CustomCheckbox
                checked={focusMute}
                onChange={setFocusMute}
                label="Mute all OS notifications"
                colorClass="bg-primary border-primary"
              />
              <CustomCheckbox
                checked={focusWhitelist}
                onChange={setFocusWhitelist}
                label="Whitelist IDEs and docs only"
                colorClass="bg-primary border-primary"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </PageTransition>
  );
}
