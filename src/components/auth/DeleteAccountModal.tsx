import { Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../../store/AppContext';
import { ModalDialog } from '../ui/ModalDialog';

interface DeleteAccountModalProps {
  open: boolean;
  onClose: () => void;
}

export function DeleteAccountModal({ open, onClose }: DeleteAccountModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="계정을 삭제할까요?"
      description="계정과 클라우드에 저장된 과목, 카드, 노트, 퀴즈, 코인, 방이 모두 삭제되며 되돌릴 수 없습니다."
    >
      {/* ModalDialog는 열려 있을 때만 내용을 그리므로 열 때마다 빈 입력으로 시작합니다. */}
      <DeleteAccountForm onClose={onClose} />
    </ModalDialog>
  );
}

function DeleteAccountForm({ onClose }: { onClose: () => void }) {
  const { user, deleteAccount } = useApp();
  const [typedEmail, setTypedEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const email = user?.email ?? '';
  const matches =
    email !== '' && typedEmail.trim().toLowerCase() === email.toLowerCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!matches) return;
    setErrorMessage(null);
    setSubmitting(true);
    const result = await deleteAccount();
    setSubmitting(false);
    if (result.error) {
      setErrorMessage(result.error);
      return;
    }
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="delete-account-email"
          className="mb-1 block text-xs text-slate-600"
        >
          확인을 위해 <strong className="text-slate-900">{email}</strong>을(를)
          입력해 주세요.
        </label>
        <input
          id="delete-account-email"
          type="email"
          autoComplete="off"
          value={typedEmail}
          onChange={(e) => setTypedEmail(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
        />
      </div>

      {errorMessage && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {errorMessage}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={!matches || submitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          계정 영구 삭제
        </button>
      </div>
    </form>
  );
}
