import { useApp } from '../../store/AppContext';
import { ModalDialog } from './ModalDialog';

/** requestConfirm()으로 요청된 확인창을 표시합니다. */
export function ConfirmDialog() {
  const { confirmRequest, answerConfirm } = useApp();

  return (
    <ModalDialog
      open={confirmRequest !== null}
      onClose={() => answerConfirm(false)}
      title={confirmRequest?.title ?? ''}
      description={confirmRequest?.message}
      maxWidthClass="max-w-sm"
    >
      <div className="flex justify-end gap-2">
        <button
          type="button"
          autoFocus
          onClick={() => answerConfirm(false)}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          취소
        </button>
        <button
          type="button"
          onClick={() => answerConfirm(true)}
          className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
        >
          {confirmRequest?.confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
