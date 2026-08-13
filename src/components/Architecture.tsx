import { useState } from "react";
import { Server, Zap, ShieldCheck, Box, ChevronDown, ChevronUp } from "lucide-react";
import { PageTransition } from "./PageTransition";
import { motion, AnimatePresence } from "motion/react";

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const },
  },
};

const sections = [
  {
    id: "tech_stack",
    icon: Server,
    title: "Core Technology Stack",
    color: "text-google-blue",
    bgColor: "bg-google-blue/10",
    items: [
      {
        label: "Framework",
        text: "Electron.js (Node.js backend + React/Vite frontend).",
      },
      {
        label: "Native Modules",
        text: "active-win (OS-level active window API) + node-global-key-listener for idle detection.",
        code: ["active-win", "node-global-key-listener"],
      },
      {
        label: "Storage",
        text: "Local SQLite database (via better-sqlite3) — all data stays on your device, no cloud sync.",
        code: ["better-sqlite3"],
      },
    ],
  },
  {
    id: "tracking",
    icon: Zap,
    title: "Tracking Methodology",
    color: "text-google-yellow",
    bgColor: "bg-google-yellow/10",
    items: [
      {
        label: "Polling Loop",
        text: "Background loop (every 1000ms) reads the active window title, process path, and timestamp.",
      },
      {
        label: "Idle Detection",
        text: "Pauses tracking after 5 minutes of no keyboard/mouse input — prevents inflated metrics.",
      },
      {
        label: "Aggregation",
        text: "Raw events flush to SQLite as hourly buckets every 5 minutes for fast dashboard reads.",
      },
    ],
  },
  {
    id: "notifications",
    icon: ShieldCheck,
    title: "Notifications & Limits",
    color: "text-google-green",
    bgColor: "bg-google-green/10",
    items: [
      {
        label: "System Notifications",
        text: "Delivered via Electron's native Notification API, tied to Windows Action Center.",
        code: ["Notification"],
      },
      {
        label: "App Limit Overlay",
        text: "Custom transparent BrowserWindow spawns on top of the target app when a limit is reached.",
        code: ["BrowserWindow"],
      },
    ],
  },
  {
    id: "distribution",
    icon: Box,
    title: "Build & Distribution",
    color: "text-google-red",
    bgColor: "bg-google-red/10",
    items: [
      {
        label: "Packaging",
        text: "electron-builder compiles into an NSIS installer (.exe).",
        code: ["electron-builder", ".exe"],
      },
      {
        label: "Permissions",
        text: "Standard user privileges only — no Admin needed for active window tracking on Windows.",
      },
      {
        label: "Auto-updates",
        text: "Integrated via electron-updater referencing a GitHub Releases repository.",
        code: ["electron-updater"],
      },
    ],
  },
];

export function Architecture() {
  // Default first section open, others collapsed (or toggleable)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    tech_stack: true,
    tracking: true,
    notifications: false,
    distribution: false,
  });

  const toggleSection = (id: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <PageTransition className="p-6 md:p-8 max-w-4xl mx-auto">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-text-main tracking-tight font-display">
          System Architecture
        </h2>
        <p className="text-text-muted mt-1 font-medium text-sm">
          Technical blueprint for the native Windows desktop implementation.
        </p>
      </header>

      <motion.div
        className="space-y-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {sections.map((section) => {
          const isOpen = !!openSections[section.id];

          return (
            <motion.div
              key={section.id}
              variants={cardVariants}
              className="bg-surface border border-border rounded-2xl shadow-xs overflow-hidden transition-all duration-200"
            >
              {/* Card Header (Click to Collapse / Expand) */}
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center justify-between px-6 py-4 border-b border-border/50 bg-bg/40 hover:bg-bg/80 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl ${section.bgColor} flex items-center justify-center`}>
                    <section.icon className={`w-4.5 h-4.5 ${section.color}`} />
                  </div>
                  <h3 className="text-base font-bold text-text-main font-display">
                    {section.title}
                  </h3>
                </div>
                <div className="p-1.5 rounded-xl bg-surface hover:bg-surface-hover border border-border text-text-muted shrink-0 transition-transform">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Collapsible Card Body */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.25, 0.1, 0.25, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 py-4 space-y-4 border-t border-border/20">
                      {section.items.map((item) => (
                        <div key={item.label} className="flex gap-3">
                          <div className="w-1 rounded-full bg-border shrink-0 mt-1" style={{ minHeight: "16px" }} />
                          <div>
                            <span className="text-sm font-bold text-text-main">
                              {item.label}
                            </span>
                            <p className="text-sm text-text-muted leading-relaxed mt-0.5">
                              {item.text}
                            </p>
                            {item.code && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {item.code.map((c) => (
                                  <code
                                    key={c}
                                    className="text-xs bg-bg px-2 py-0.5 rounded-lg text-google-blue font-mono border border-border"
                                  >
                                    {c}
                                  </code>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>
    </PageTransition>
  );
}
