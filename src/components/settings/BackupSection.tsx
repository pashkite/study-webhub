import { durable as studyRepository } from '../../lib/durable';
import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import {
  BackupError,
  downloadBackup,
  readBackup,
  summarizeData,
} from '../../lib/backup';
import { useApp } from '../../store/useApp';

const BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50';

export function BackupSection() {
  const { data, user, restoreData, requestConfirm } = useApp();
  let history: ReturnType<typeof studyRepository.history> = [];
  try {
    history = studyRepository.history(user?.id ?? null);
  } catch {
    /* blocked storage */
  }
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 같은 파일을 다시 골라도 동작하도록 비웁니다.
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    try {
      const backup = await readBackup(file);
      const date = backup.exportedAt?.toLocaleString('ko-KR', {
        dateStyle: 'long',
        timeStyle: 'short',
      });
      const confirmed = await requestConfirm({
        title: '이 백업으로 바꿀까요?',
        message: [
          `백업${date ? ` (${date})` : ''}: ${summarizeData(backup.data)}`,
          `지금 기록: ${summarizeData(data)}`,
          user
            ? '이 기기와 클라우드의 지금 기록이 백업으로 모두 바뀌며 직전 기록은 이 기기에 보관합니다.'
            : '지금 기록이 백업으로 모두 바뀌며 직전 기록은 이 기기에 보관합니다.',
        ].join('\n'),
        confirmLabel: '백업으로 바꾸기',
      });
      if (confirmed) await restoreData(backup.data);
    } catch (err) {
      setErrorMessage(
        err instanceof BackupError
          ? err.message
          : '백업을 불러오지 못했습니다. 지금 기록은 그대로입니다.'
      );
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div>
        <h2 className="text-sm font-bold text-slate-900">백업</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
          과목, 카드, 노트, 퀴즈, 코인, 방을 파일 하나로 저장합니다. 노트 내용이
          그대로 들어 있으니 다른 사람에게 보내지 마세요.
        </p>
        <p className="text-xs">
          로컬과 로그인 기록은 분리됩니다. 로컬 기록을 옮기려면 로그인 전 파일로
          저장하고 로그인 후 복원하세요. 기존 계정 기록은 먼저 백업해 주세요.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => downloadBackup(data)}
          className={BUTTON_CLASS}
        >
          <Download className="h-3.5 w-3.5" />
          파일로 저장
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={BUTTON_CLASS}
        >
          <Upload className="h-3.5 w-3.5" />
          파일에서 불러오기
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          aria-label="백업 파일 선택"
          onChange={(e) => void handleFile(e)}
          className="hidden"
        />
      </div>

      {history.map((h) => (
        <button
          key={h.date}
          className={BUTTON_CLASS}
          onClick={async () => {
            if (!confirm('현재 기록을 이 자동 백업으로 바꿀까요?')) return;
            try {
              const backup = await readBackup(
                new File(
                  [
                    JSON.stringify({
                      app: 'study-webhub',
                      version: 2,
                      exportedAt: h.date,
                      data: h.data,
                    }),
                  ],
                  'backup.json'
                )
              );
              await restoreData(backup.data);
            } catch {
              setErrorMessage('복구 실패 · 저장 공간 및 파일을 확인하세요.');
            }
          }}
        >
          자동 백업 복구 · {new Date(h.date).toLocaleString()}
        </button>
      ))}
      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          {history.map((h) => (
            <button
              key={h.date}
              className={BUTTON_CLASS}
              onClick={async () => {
                if (!confirm('현재 기록을 이 자동 백업으로 바꿀까요?')) return;
                try {
                  const backup = await readBackup(
                    new File(
                      [
                        JSON.stringify({
                          app: 'study-webhub',
                          version: 2,
                          exportedAt: h.date,
                          data: h.data,
                        }),
                      ],
                      'backup.json'
                    )
                  );
                  await restoreData(backup.data);
                } catch {
                  setErrorMessage(
                    '복구 실패 · 저장 공간 및 파일을 확인하세요.'
                  );
                }
              }}
            >
              자동 백업 복구 · {new Date(h.date).toLocaleString()}
            </button>
          ))}
          {errorMessage}
        </p>
      )}
    </section>
  );
}
