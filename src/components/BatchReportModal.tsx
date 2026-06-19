import { AlertCircle, CheckCircle, XCircle } from "lucide-react";
import Modal from "./Modal";
import { usePlayer } from "@/audio/store";
import type { BatchResult } from "@/audio/types";

interface Props {
  open: boolean;
  result: BatchResult | null;
  onClose: () => void;
}

export default function BatchReportModal({ open, result, onClose }: Props) {
  const setBatchResult = usePlayer((s) => s.setBatchResult);

  if (!result) return null;

  const handleClose = () => {
    setBatchResult(null);
    onClose();
  };

  const allSuccess = result.failed === 0;
  const allFailed = result.succeeded === 0;

  return (
    <Modal
      open={open}
      title={`${result.operation} · 处理报告`}
      onClose={handleClose}
      className="max-w-md"
    >
      <div className="space-y-5">
        <div
          className={`flex items-center gap-3 rounded border p-3 ${
            allSuccess
              ? "border-green-500/40 bg-green-500/10"
              : allFailed
              ? "border-red-500/40 bg-red-500/10"
              : "border-yellow-500/40 bg-yellow-500/10"
          }`}
        >
          {allSuccess ? (
            <CheckCircle size={28} className="text-green-400 flex-shrink-0" />
          ) : allFailed ? (
            <XCircle size={28} className="text-red-400 flex-shrink-0" />
          ) : (
            <AlertCircle size={28} className="text-yellow-400 flex-shrink-0" />
          )}
          <div className="font-song">
            <div
              className={`text-lg ${
                allSuccess
                  ? "text-green-300"
                  : allFailed
                  ? "text-red-300"
                  : "text-yellow-300"
              }`}
            >
              {allSuccess ? "全部成功！" : allFailed ? "全部失败" : "部分完成"}
            </div>
            <div className="mt-1 text-xs text-parchment-dim tabular-nums">
              共 {result.total} 首 · 成功 {result.succeeded} · 失败 {result.failed}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <span className="label text-xs">详细清单</span>
          <div className="max-h-64 overflow-y-auto rounded border border-gold/20 bg-ink-800/40 p-2 text-xs font-song">
            {result.items.map((item, i) => (
              <div
                key={item.id || `item-${i}`}
                className="flex items-start gap-2 py-1.5 border-b border-gold/10 last:border-b-0"
              >
                {item.success ? (
                  <CheckCircle size={14} className="mt-0.5 text-green-400 flex-shrink-0" />
                ) : (
                  <XCircle size={14} className="mt-0.5 text-red-400 flex-shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-parchment">{item.name}</div>
                  {!item.success && item.error && (
                    <div className="truncate text-red-400/90 mt-0.5">
                      错误：{item.error}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleClose}
            className="btn-mini border-gold/60 bg-gold/10 gold-text hover:bg-gold/20"
          >
            知道了
          </button>
        </div>
      </div>
    </Modal>
  );
}
