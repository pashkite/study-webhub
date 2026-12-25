import { Cloud, Loader2, Mail, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isPrivacyPolicyReady } from '../../lib/privacyConfig';
import { useApp } from '../../store/useApp';
import { ModalDialog } from '../ui/ModalDialog';

type AuthMode = 'signin' | 'signup' | 'magic' | 'reset';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const {
    signInWithPassword,
    signUpWithPassword,
    sendMagicLink,
    sendPasswordReset,
    isCloudConfigured,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isOver14, setIsOver14] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const needsPassword = mode === 'signin' || mode === 'signup';

  const resetMessages = () => {
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    resetMessages();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('이메일 주소를 입력해 주세요.');
      return;
    }

    if (needsPassword && password.length < 6) {
      setErrorMessage('비밀번호는 6자 이상이어야 합니다.');
      return;
    }

    if (mode === 'signup' && !isOver14) {
      setErrorMessage('만 14세 이상만 가입할 수 있습니다.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const result = await signInWithPassword(trimmedEmail, password);
        if (result.error) {
          setErrorMessage(result.error);
          return;
        }
        onClose();
      } else if (mode === 'signup') {
        const result = await signUpWithPassword(trimmedEmail, password);
        if (result.error) {
          setErrorMessage(result.error);
          return;
        }
        if (result.needsEmailConfirmation) {
          setInfoMessage(
            '인증 메일을 보냈습니다. 메일함의 링크를 누르면 자동 로그인됩니다.'
          );
          return;
        }
        onClose();
      } else if (mode === 'reset') {
        const result = await sendPasswordReset(trimmedEmail);
        if (result.error) {
          setErrorMessage(result.error);
          return;
        }
        setInfoMessage(
          '가입된 이메일이라면 비밀번호 재설정 링크를 보냈습니다. 메일함에서 링크를 열어 주세요.'
        );
      } else {
        const result = await sendMagicLink(trimmedEmail);
        if (result.error) {
          setErrorMessage(result.error);
          return;
        }
        setInfoMessage(
          '가입된 이메일이라면 로그인 링크를 보냈습니다. 메일함에서 링크를 열어 주세요.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="클라우드 동기화 로그인"
      description="로그인하면 PC와 모바일 어디서나 플래시카드, 노트, 코인, 도트 방이 자동 동기화됩니다."
    >
      {!isCloudConfigured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          Supabase 환경변수(`VITE_SUPABASE_URL`,
          `VITE_SUPABASE_PUBLISHABLE_KEY`)가 설정되지 않아 현재는 로컬 전용
          모드로 실행 중입니다.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleModeChange('signin')}
              className={`rounded-lg py-1.5 transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('signup')}
              className={`rounded-lg py-1.5 transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              회원가입
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('magic')}
              className={`rounded-lg py-1.5 transition-colors ${
                mode === 'magic'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              이메일 링크
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                이메일
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>

            {mode === 'reset' && (
              <p className="text-xs leading-relaxed text-slate-500">
                가입한 이메일로 새 비밀번호를 정할 수 있는 링크를 보내 드립니다.
              </p>
            )}

            {needsPassword && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  비밀번호
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    mode === 'signin' ? 'current-password' : 'new-password'
                  }
                  required
                  minLength={6}
                  placeholder="6자 이상 입력"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                />
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => handleModeChange('reset')}
                    className="mt-1.5 text-xs text-slate-500 underline hover:text-slate-800"
                  >
                    비밀번호를 잊으셨나요?
                  </button>
                )}
              </div>
            )}

            {mode === 'signup' && (
              <div className="space-y-1.5 text-xs text-slate-600">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    required
                    checked={isOver14}
                    onChange={(e) => setIsOver14(e.target.checked)}
                    className="h-4 w-4 accent-slate-800"
                  />
                  만 14세 이상입니다. (필수)
                </label>
                {isPrivacyPolicyReady && (
                  <p className="text-slate-500">
                    가입하면{' '}
                    <a
                      href="/privacy"
                      target="_blank"
                      rel="noreferrer"
                      className="underline hover:text-slate-800"
                    >
                      개인정보처리방침
                    </a>
                    에 따라 이메일과 학습 기록을 처리합니다.
                  </p>
                )}
              </div>
            )}

            {errorMessage && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMessage}
              </p>
            )}

            {infoMessage && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {infoMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !needsPassword ? (
                <Mail className="h-4 w-4" />
              ) : (
                <Cloud className="h-4 w-4" />
              )}
              {mode === 'signin'
                ? '이메일로 로그인'
                : mode === 'signup'
                  ? '계정 만들고 동기화 시작'
                  : mode === 'magic'
                    ? '로그인 링크 보내기'
                    : '재설정 링크 보내기'}
            </button>
          </form>

          <div className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <p>
              로그인 전 기록은 계정과 별도로 이 기기에 남습니다. 기록을 옮기려면
              로그인 전에 설정에서 파일로 백업하세요. 복원하면 계정 기록이
              바뀌므로 기존 계정 기록도 먼저 백업하세요.
            </p>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
