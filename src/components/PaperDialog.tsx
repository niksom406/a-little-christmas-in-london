"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";

/** For anything that opens over the scene: takes the focus, closes on Escape, and gives the focus back. */
export function useDialog(onClose: () => void) {
  const sheet = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    sheet.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);
  return sheet;
}

/** A sheet of Christmas paper over the dimmed scene. Wrap in <AnimatePresence>. Closes on Escape or a tap outside. */
export function PaperDialog({
  label,
  onClose,
  children,
  className = "max-w-sm p-8",
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const sheet = useDialog(onClose);
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      onClick={onClose}
    >
      <motion.div
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={{ y: 90, scale: 0.72, opacity: 0, rotate: -4 }}
        animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
        exit={{ y: 40, scale: 0.92, opacity: 0, transition: { duration: 0.25 } }}
        transition={{ type: "spring", damping: 17, stiffness: 120 }}
        onClick={(e) => e.stopPropagation()}
        className={`journal-paper relative max-h-[88dvh] w-full overflow-y-auto rounded-md text-center text-[#3b2a1a] shadow-[0_30px_80px_rgba(0,0,0,0.6)] outline-none ${className}`}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
