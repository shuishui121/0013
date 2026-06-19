import { useEffect, useMemo, useState } from "react";
import Modal from "./Modal";
import { usePlayer } from "@/audio/store";
import type { RenameMode } from "@/audio/types";

interface Props {
  open: boolean;
  trackIds: string[];
  onClose: () => void;
}

export default function BatchRenameModal({ open, trackIds, onClose }: Props) {
  const tracks = usePlayer((s) => s.tracks);
  const batchRename = usePlayer((s) => s.batchRename);
  const setLoading = usePlayer((s) => s.setLoading);

  const [mode, setMode] = useState<RenameMode>("prefix");
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [search, setSearch] = useState("");
  const [replace, setReplace] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMode("prefix");
      setPrefix("");
      setSuffix("");
      setSearch("");
      setReplace("");
      setBusy(false);
    }
  }, [open]);

  const selected = useMemo(
    () => tracks.filter((t) => trackIds.includes(t.id)),
    [tracks, trackIds],
  );

  const preview = useMemo(() => {
    return selected.map((t) => {
      let newName = t.name;
      if (mode === "prefix") {
        newName = prefix + t.name;
      } else if (mode === "suffix") {
        newName = t.name + suffix;
      } else if (mode === "replace") {
        newName = search ? t.name.split(search).join(replace) : t.name;
      }
      return { id: t.id, oldName: t.name, newName: newName || "(未命名)" };
    });
  }, [selected, mode, prefix, suffix, search, replace]);

  const canConfirm =
    trackIds.length > 0 &&
    !busy &&
    ((mode === "prefix" && prefix.length > 0) ||
      (mode === "suffix" && suffix.length > 0) ||
      (mode === "replace" && search.length > 0));

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setBusy(true);
    setLoading(true);
    try {
      await batchRename(trackIds, mode, prefix, suffix, search, replace);
      onClose();
    } finally {
      setBusy(false);
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      title={`批量重命名 (${trackIds.length} 首)`}
      onClose={onClose}
      className="max-w-md"
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <span className="label">重命名模式</span>
          <div className="grid grid-cols-3 gap-2">
            {(["prefix", "suffix", "replace"] as RenameMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                disabled={busy}
                className={`rounded border px-3 py-2 font-song text-sm transition ${
                  mode === m
                    ? "border-gold/60 bg-gold/10 gold-text shadow-gold-glow"
                    : "border-gold/15 bg-ink-800/40 text-parchment hover:border-gold/35"
                }`}
              >
                {m === "prefix" ? "加前缀" : m === "suffix" ? "加后缀" : "替换"}
              </button>
            ))}
          </div>
        </div>

        {mode === "prefix" && (
          <div className="space-y-1">
            <span className="label text-xs">前缀内容</span>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="例如：二黄-"
              className="w-full rounded border border-gold/30 bg-ink-800/60 px-3 py-2 font-song text-sm text-parchment outline-none transition placeholder:text-parchment-dim/60 focus:border-gold/70 focus:shadow-gold-glow"
              disabled={busy}
            />
          </div>
        )}

        {mode === "suffix" && (
          <div className="space-y-1">
            <span className="label text-xs">后缀内容</span>
            <input
              type="text"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              placeholder="例如：_伴奏"
              className="w-full rounded border border-gold/30 bg-ink-800/60 px-3 py-2 font-song text-sm text-parchment outline-none transition placeholder:text-parchment-dim/60 focus:border-gold/70 focus:shadow-gold-glow"
              disabled={busy}
            />
          </div>
        )}

        {mode === "replace" && (
          <div className="space-y-2">
            <div className="space-y-1">
              <span className="label text-xs">查找内容</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="要被替换的文字"
                className="w-full rounded border border-gold/30 bg-ink-800/60 px-3 py-2 font-song text-sm text-parchment outline-none transition placeholder:text-parchment-dim/60 focus:border-gold/70 focus:shadow-gold-glow"
                disabled={busy}
              />
            </div>
            <div className="space-y-1">
              <span className="label text-xs">替换为</span>
              <input
                type="text"
                value={replace}
                onChange={(e) => setReplace(e.target.value)}
                placeholder="新的文字（留空则删除）"
                className="w-full rounded border border-gold/30 bg-ink-800/60 px-3 py-2 font-song text-sm text-parchment outline-none transition placeholder:text-parchment-dim/60 focus:border-gold/70 focus:shadow-gold-glow"
                disabled={busy}
              />
            </div>
          </div>
        )}

        <div className="space-y-1">
          <span className="label text-xs">实时预览</span>
          <div className="max-h-48 overflow-y-auto rounded border border-gold/20 bg-ink-800/40 p-2 text-xs font-song">
            {preview.length === 0 ? (
              <p className="text-parchment-dim">未选中曲目</p>
            ) : (
              preview.map((p) => (
                <div key={p.id} className="py-1">
                  <div className="truncate text-parchment-dim line-through">{p.oldName}</div>
                  <div className="truncate gold-text">→ {p.newName}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-mini" disabled={busy}>
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="btn-mini border-gold/60 bg-gold/10 gold-text hover:bg-gold/20 disabled:opacity-40"
          >
            {busy ? "处理中…" : "确认修改"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
