/**
 * 개인정보처리방침에 들어가는 운영자 정보.
 * 모두 채워야 처리방침 페이지와 링크가 나타납니다.
 */
export const PRIVACY_CONFIG = {
  /** 운영자 이름 또는 상호 */
  operatorName: '',
  /** 개인정보 문의를 받을 이메일 */
  contactEmail: '',
  /** 가입 시 동의한 약관에 적힌 Supabase 법인명 */
  supabaseEntity: '',
  /** 시행일. 예: 2027년 1월 1일 */
  effectiveDate: '',
};

export const isPrivacyPolicyReady = Object.values(PRIVACY_CONFIG).every(
  (value) => value.trim() !== ''
);
