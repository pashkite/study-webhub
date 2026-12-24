import { Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../../store/AppContext';
import { ModalDialog } from '../ui/ModalDialog';

const INPUT_CLASS =
  'w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none';

/** 재설정 링크로 들어왔거나 설정에서 비밀번호를 바꿀 때 사용합니다. */
export function PasswordModal() {
  const { passwordModalOpen, setPasswordModalOpen, updatePassword } = useApp();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleClose = () => {
    setPasswordModalOpen(false);
    setPassword('');
    setConfirmation('');
    setErrorMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmation) {
      setErrorMessage('두 비밀번호가 서로 다릅니다.');
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await updatePassword(password);
      if (result.error) {
        setErrorMessage(result.error);
        return;
      }
      handleClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={passwordModalOpen}
      onClose={handleClose}
      title="새 비밀번호 설정"
      description="앞으로 로그인할 때 사용할 비밀번호를 입력해 주세요."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="new-password"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            새 비밀번호
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            placeholder="6자 이상 입력"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="new-password-confirm"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            새 비밀번호 확인
          </label>
          <input
            id="new-password-confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        {errorMessage && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          비밀번호 변경
        </button>
      </form>
    </ModalDialog>
  );
}
