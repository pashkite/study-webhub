import type { BlockConfig, BlockType, SubjectConfig } from '../core/types';

export interface BlockTypeMeta {
  type: BlockType;
  label: string;
  shortLabel: string;
  defaultTitle: string;
  description: string;
}

export const BLOCK_TYPE_REGISTRY: Record<BlockType, BlockTypeMeta> = {
  flashcard: {
    type: 'flashcard',
    label: '플래시카드',
    shortLabel: '플래시카드',
    defaultTitle: '단어장 (플래시카드)',
    description: '앞/뒷면 카드 플립과 망각곡선 기반 SRS 복습',
  },
  note: {
    type: 'note',
    label: '마크다운 노트',
    shortLabel: '마크다운',
    defaultTitle: '핵심 정리 노트 (마크다운)',
    description: '마크다운 편집과 미리보기를 지원하는 학습 노트',
  },
  quiz: {
    type: 'quiz',
    label: '객관식 퀴즈',
    shortLabel: '퀴즈',
    defaultTitle: '확인 퀴즈',
    description: '객관식 문제 풀이와 즉시 채점',
  },
};

export type LanguageHint = NonNullable<SubjectConfig['languageHint']>;

/** 과목 언어별 읽기 표기 이름과 입력 예시 */
export const LANGUAGE_REGISTRY: Record<
  LanguageHint,
  {
    optionLabel: string;
    readingLabel: string;
    readingPlaceholder: string;
    frontPlaceholder: string;
    backPlaceholder: string;
  }
> = {
  general: {
    optionLabel: '일반 (보조 읽기)',
    readingLabel: '발음/읽기',
    readingPlaceholder: '발음이나 보조 표기',
    frontPlaceholder: '외울 단어나 질문',
    backPlaceholder: '뜻이나 답',
  },
  en: {
    optionLabel: '영어 (발음기호)',
    readingLabel: '발음기호',
    readingPlaceholder: '예: /præɡˈmæt.ɪk/',
    frontPlaceholder: '예: pragmatic',
    backPlaceholder: '예: 실용적인, 현실적인',
  },
  ja: {
    optionLabel: '일본어 (후리가나)',
    readingLabel: '후리가나',
    readingPlaceholder: '예: けいけん',
    frontPlaceholder: '예: 経験',
    backPlaceholder: '예: 경험',
  },
};

export function getLanguageMeta(subject: SubjectConfig | null | undefined) {
  return LANGUAGE_REGISTRY[subject?.languageHint ?? 'general'];
}

export const DEFAULT_PROFILE_NAME = '학습자';

export const SUBJECT_COLOR_PRESETS = [
  '#3B82F6', // Blue
  '#EF4444', // Red
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#0EA5E9', // Sky
  '#EC4899', // Pink
  '#475569', // Slate
] as const;

/**
 * 1계층 과목 레지스트리:
 * 새 과목 객체를 여기에 등록하면 라우터 수정 없이 사이드바·홈·라우트(/study/:subjectId/:blockId)가 자동 생성됩니다.
 */
export const INITIAL_SUBJECTS: SubjectConfig[] = [
  {
    id: 'english',
    name: '영어',
    color: '#3B82F6',
    languageHint: 'en',
    blocks: [
      {
        id: 'vocab',
        type: 'flashcard',
        title: '영단어·숙어 (플래시카드)',
        description: '핵심 어휘와 발음기호, 예문 SRS 암기',
      },
      {
        id: 'expressions',
        type: 'note',
        title: '구문·표현 노트 (마크다운)',
        description: '비즈니스·회화 핵심 표현 정리',
      },
    ],
  },
  {
    id: 'japanese',
    name: '일본어',
    color: '#EF4444',
    languageHint: 'ja',
    blocks: [
      {
        id: 'vocab',
        type: 'flashcard',
        title: '단어·한자 (플래시카드)',
        description: 'JLPT 필수 단어 및 후리가나 토글 암기',
      },
      {
        id: 'grammar',
        type: 'note',
        title: '문법 정리 (마크다운)',
        description: '조사, 경어, 핵심 문형 정리 노트',
      },
      {
        id: 'kanji-quiz',
        type: 'quiz',
        title: '읽기 퀴즈',
        description: '한자 읽기·뜻 객관식 점검',
      },
    ],
  },
];

export function findSubjectById(
  subjects: SubjectConfig[],
  subjectId: string | undefined
): SubjectConfig | undefined {
  if (!subjectId) return undefined;
  return subjects.find((s) => s.id === subjectId);
}

export function findBlockInSubject(
  subject: SubjectConfig | undefined,
  blockId: string | undefined
): BlockConfig | undefined {
  if (!subject || !blockId) return undefined;
  return subject.blocks.find((b) => b.id === blockId);
}

export function getBlockRoute(subjectId: string, blockId: string): string {
  return `/study/${subjectId}/${blockId}`;
}
