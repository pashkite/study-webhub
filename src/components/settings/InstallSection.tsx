import { Download } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  getInstallState,
  promptInstall,
  subscribeInstallState,
  type InstallState,
} from '../../lib/install';

const GUIDES: Record<Exclude<InstallState, 'available'>, string[]> = {
  installed: ['앱으로 설치되어 있습니다. 홈 화면이나 앱 목록에서 열 수 있습니다.'],
  ios: [
    'Safari에서 이 페이지를 엽니다.',
    '공유 버튼(네모에서 화살표가 나오는 모양)을 누릅니다.',
    "'홈 화면에 추가'를 누릅니다.",
    '추가된 앱을 열고 이메일과 비밀번호로 다시 로그인합니다.',
  ],
  manual: [
    'Chrome 또는 Edge에서 이 페이지를 엽니다.',
    "브라우저 메뉴(⋮ 또는 …)에서 '앱 설치' 또는 '홈 화면에 추가'를 누릅니다.",
  ],
};

export function InstallSection() {
  const state = useSyncExternalStore(subscribeInstallState, getInstallState);

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" className="h-11 w-11" />
        <div>
          <h2 className="text-sm font-bold text-slate-900">앱으로 사용하기</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            휴대폰과 PC에 설치하면 아이콘으로 바로 열고, 인터넷이 없어도 공부할 수
            있습니다.
          </p>
        </div>
      </div>

      {state === 'available' ? (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />앱 설치
        </button>
      ) : state === 'installed' ? (
        <p className="text-xs font-medium text-emerald-700">
          {GUIDES.installed[0]}
        </p>
      ) : (
        <ol className="list-decimal space-y-1 rounded-xl bg-slate-50 py-3 pr-3 pl-8 text-xs leading-relaxed text-slate-600">
          {GUIDES[state].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </section>
  );
}
