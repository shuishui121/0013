import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";

interface PromptModalProps {
  open: boolean;
  title?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export default function PromptModal({
  open,
  title = "请输入",
  defaultValue = "",
  placeholder = "",
  confirmText = "确定",
  cancelText = "取消",
  onConfirm,
  onCancel,
}: PromptModalProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(defaultValue);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    }
  }, [open, defaultValue]);

  const handleConfirm = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleConfirm();
  };

  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div className="space-y-5">
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          className="w-full rounded border border-gold/30 bg-ink-800/60 px-3 py-2 font-song text-parchment outline-none transition placeholder:text-parchment-dim/60 focus:border-gold/70 focus:shadow-gold-glow"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="btn-mini">
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            disabled={!value.trim()}
            className="btn-mini border-gold/60 bg-gold/10 gold-text hover:bg-gold/20 disabled:opacity-40"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
