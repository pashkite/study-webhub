import { RotateCcw, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { getRuntimePlatform, isNativePlatform } from '../lib/native';
import { useApp } from '../store/AppContext';

export function SettingsPage() {
  const { data, updateProfile, resetAllData } = useApp();
  const [name, setName] = useState(data.profile.name);
  const platform = getRuntimePlatform();
  const native = isNativePlatform();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">설정</h1>
        <p className="mt-0.5 text-xs text-slate-500">
          학습 환경과 로컬 저장소 데이터를 관리합니다.
        </p>
      </div>

      {/* Profile & Learning Preferences */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">프로필 및 학습 기본값</h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              학습자 이름
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => updateProfile({ name: name.trim() || '김학습' })}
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
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-400">실행 플랫폼</dt>
            <dd className="mt-1 font-semibold text-slate-800">
              {platform.toUpperCase()} ({native ? 'Capacitor Native' : 'Web Browser'})
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-400">저장소 어댑터</dt>
            <dd className="mt-1 font-semibold text-slate-800">
              LocalStorageRepository (Supabase 전환 준비됨)
            </dd>
          </div>
        </dl>
      </section>

      {/* Reset Seed Data */}
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
        <div>
          <h2 className="text-sm font-bold text-rose-900">시드 데이터 초기화</h2>
          <p className="mt-0.5 text-xs text-rose-700/80">
            영어·일본어 초기 카드, 노트, 코인, 방 상태를 처음 상태로 되돌립니다.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAllData}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          초기화
        </button>
      </section>
    </div>
  );
}
