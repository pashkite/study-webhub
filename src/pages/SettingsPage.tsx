import {
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  Smartphone,
  UserX,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthModal } from '../components/auth/AuthModal';
import { DeleteAccountModal } from '../components/auth/DeleteAccountModal';
import { BackupSection } from '../components/settings/BackupSection';
import { InstallSection } from '../components/settings/InstallSection';
import { isPrivacyPolicyReady } from '../lib/privacyConfig';
import { getRuntimePlatform, isNativePlatform } from '../lib/native';
import { useApp } from '../store/useApp';
import { DEFAULT_PROFILE_NAME } from '../subjects/registry';

function formatSyncTime(iso: string | null): string {
  if (!iso) return '아직 없음';
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function SettingsPage() {
  const {
    data,
    updateProfile,
    resetAllData,
    requestConfirm,
    user,
    authLoading,
    isCloudConfigured,
    syncStatus,
    lastSyncedAt,
    syncError,
    signOut,
    syncNow,
    pullFromCloud,
    setPasswordModalOpen,
  } = useApp();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const platform = getRuntimePlatform();
  const native = isNativePlatform();
  const displayName = draftName ?? data.profile.name;

  const handleReset = async () => {
    const message = user
      ? '과목, 카드, 노트, 퀴즈, 코인, 방이 모두 지워집니다. 클라우드에 저장된 기록도 함께 지워지며 되돌릴 수 없습니다.'
      : '이 기기의 과목, 카드, 노트, 퀴즈, 코인, 방이 모두 지워지며 되돌릴 수 없습니다.';
    const confirmed = await requestConfirm({
      title: '모든 학습 데이터를 초기화할까요?',
      message,
      confirmLabel: '초기화',
    });
    if (confirmed) resetAllData();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          설정
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          학습 환경, 클라우드 동기화 계정 및 저장소 데이터를 관리합니다.
        </p>
      </div>

      {/* Cloud Sync & Account */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {user ? (
              syncStatus === 'error' ? (
                <CloudOff className="h-4 w-4 text-rose-500" />
              ) : (
                <Cloud className="h-4 w-4 text-emerald-600" />
              )
            ) : (
              <Cloud className="h-4 w-4 text-slate-400" />
            )}
            <h2 className="text-sm font-bold text-slate-900">
              클라우드 계정 및 동기화
            </h2>
          </div>
          {user && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                syncStatus === 'syncing'
                  ? 'bg-blue-50 text-blue-700'
                  : syncStatus === 'error'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {syncStatus === 'syncing' && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
              {syncStatus === 'syncing'
                ? '동기화 중'
                : syncStatus === 'error'
                  ? '동기화 오류'
                  : '동기화됨'}
            </span>
          )}
        </div>

        {authLoading ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            로그인 상태 확인 중…
          </div>
        ) : user ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-3 text-xs">
              <p className="text-slate-400">로그인된 계정</p>
              <p className="mt-0.5 font-semibold text-slate-800">
                {user.email}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                마지막 동기화: {formatSyncTime(lastSyncedAt)}
              </p>
              {syncError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                  {syncError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void syncNow()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                지금 클라우드에 저장
              </button>
              <button
                type="button"
                onClick={() => void pullFromCloud()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                클라우드에서 불러오기
              </button>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <KeyRound className="h-3.5 w-3.5" />
                비밀번호 변경
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                로그아웃
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-slate-600">
              {isCloudConfigured
                ? '로그인하면 Supabase 클라우드에 학습 기록·노트·코인·도트 방이 자동 저장되어 PC와 모바일에서 이어서 학습할 수 있습니다.'
                : 'Supabase 환경변수가 설정되지 않아 현재는 이 브라우저의 로컬 저장소만 사용합니다.'}
            </p>
            {isCloudConfigured && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                로그인 / 회원가입
              </button>
            )}
          </div>
        )}
      </section>

      <InstallSection />

      {/* Profile & Learning Preferences */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          프로필 및 학습 기본값
        </h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              학습자 이름
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              updateProfile({
                name: displayName.trim() || DEFAULT_PROFILE_NAME,
              });
              setDraftName(null);
            }}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900"
          >
            저장
          </button>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <p className="text-sm font-medium text-slate-800">
              발음기호 / 후리가나 기본 표시
            </p>
            <p className="text-xs text-slate-500">
              플래시카드 앞면에서 읽기 표기를 기본으로 보여줍니다.
            </p>
          </div>
          <input
            type="checkbox"
            checked={data.profile.showReadingByDefault}
            onChange={(e) =>
              updateProfile({ showReadingByDefault: e.target.checked })
            }
            className="h-4 w-4 accent-slate-800"
          />
        </label>
      </section>

      {/* Capacitor / Storage Info */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900">
            런타임 및 저장소 상태
          </h2>
        </div>
        <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-400">실행 플랫폼</dt>
            <dd className="mt-1 font-semibold text-slate-800">
              {platform.toUpperCase()} (
              {native ? 'Capacitor Native' : 'Web Browser'})
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-400">저장소 어댑터</dt>
            <dd className="mt-1 font-semibold text-slate-800">
              {user
                ? 'SupabaseRepository + LocalStorage 캐시'
                : isCloudConfigured
                  ? 'LocalStorageRepository (로그인 시 Supabase 자동 동기화)'
                  : 'LocalStorageRepository (로컬 전용)'}
            </dd>
          </div>
        </dl>
      </section>

      <BackupSection />

      {/* Reset Data */}
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
        <div>
          <h2 className="text-sm font-bold text-rose-900">
            학습 데이터 초기화
          </h2>
          <p className="mt-0.5 text-xs text-rose-700/80">
            과목, 카드, 노트, 퀴즈, 코인, 방을 모두 지우고 처음부터 시작합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleReset()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          초기화
        </button>
      </section>

      {/* Delete Account */}
      {user && (
        <section className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
          <div>
            <h2 className="text-sm font-bold text-rose-900">계정 삭제</h2>
            <p className="mt-0.5 text-xs text-rose-700/80">
              계정과 클라우드에 저장된 모든 학습 기록을 영구 삭제합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteAccountOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
          >
            <UserX className="h-3.5 w-3.5" />
            계정 삭제
          </button>
        </section>
      )}

      {isPrivacyPolicyReady && (
        <p className="text-center text-xs text-slate-500">
          <Link to="/privacy" className="underline hover:text-slate-800">
            개인정보처리방침
          </Link>
        </p>
      )}

      <DeleteAccountModal
        open={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
      />
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
