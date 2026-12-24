import { TriangleAlert } from 'lucide-react';
import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** 값이 바뀌면 오류 상태를 풀고 다시 그립니다(예: 페이지 이동). */
  resetKey?: string;
}

interface ErrorBoundaryState {
  failed: boolean;
  resetKey?: string;
}

/** 화면을 그리다 오류가 나면 빈 화면 대신 안내를 보여줍니다. */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState
  ): Partial<ErrorBoundaryState> | null {
    return props.resetKey === state.resetKey
      ? null
      : { failed: false, resetKey: props.resetKey };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div
        role="alert"
        className="mx-auto my-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center"
      >
        <TriangleAlert className="mx-auto h-9 w-9 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          화면을 표시하지 못했습니다
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          일시적인 문제일 수 있습니다. 저장된 학습 기록은 지워지지 않습니다.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            홈으로 가기
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900"
          >
            새로고침
          </button>
        </div>
      </div>
    );
  }
}
