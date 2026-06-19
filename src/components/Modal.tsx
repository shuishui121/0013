import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function Modal({ open, title, onClose, children, className }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/85 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={contentRef}
        className={cn(
          "panel relative z-10 w-full max-w-sm animate-in fade-in zoom-in-95 duration-200",
          className,
        )}
      >
        <div className="cloud-corner tl" />
        <div className="cloud-corner tr" />
        <div className="cloud-corner bl" />
        <div className="cloud-corner br" />
        {title && (
          <div className="mb-4 flex items-center justify-between border-b border-gold/20 pb-3">
            <h3 className="font-kai text-xl gold-text tracking-wider">{title}</h3>
            <button
              onClick={onClose}
              className="btn-gold h-7 w-7"
              aria-label="关闭"
            >
              <X size={14} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
