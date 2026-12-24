import type { ReactNode } from 'react';
import { PRIVACY_CONFIG } from '../lib/privacyConfig';

const { operatorName, contactEmail, supabaseEntity, effectiveDate } =
  PRIVACY_CONFIG;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table
        className={`w-full border-collapse text-left text-xs ${
          head.length > 2 ? 'min-w-[560px]' : ''
        }`}
      >
        <thead className="bg-slate-50 text-slate-700">
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-3 py-2 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-slate-200 align-top">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PrivacyPage() {
  const email = (
    <a href={`mailto:${contactEmail}`} className="underline">
      {contactEmail}
    </a>
  );

  return (
    <article className="mx-auto max-w-3xl space-y-8 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700 sm:p-8">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          개인정보처리방침
        </h1>
        <p>
          {operatorName}(이하 "운영자")는 공부방(이하 "서비스") 이용자의
          개인정보를 「개인정보 보호법」에 따라 처리하며, 그 내용을 다음과 같이
          안내합니다.
        </p>
        <p className="text-xs text-slate-500">시행일: {effectiveDate}</p>
        <List
          items={[
            '로그인하지 않으면 학습 기록은 이용자의 브라우저에만 저장됩니다.',
            '회원가입에는 이메일과 비밀번호만 필요합니다.',
            '광고나 행동 분석 도구를 사용하지 않으며, 개인정보를 판매하지 않습니다.',
            '설정 화면에서 언제든지 직접 계정과 기록을 삭제할 수 있습니다.',
          ]}
        />
      </header>

      <Section title="1. 처리하는 개인정보와 목적">
        <Table
          head={['구분', '항목', '목적', '처리 근거']}
          rows={[
            [
              '회원가입·로그인 (필수)',
              '이메일 주소, 비밀번호(암호화하여 저장)',
              '회원 식별, 로그인, 이메일 인증, 비밀번호 재설정',
              '이용계약의 체결·이행',
            ],
            [
              '학습 기록 동기화 (로그인 시)',
              '학습자 이름(별명 가능), 과목, 카드, 노트, 퀴즈, 복습 기록, 코인, 방 꾸미기 정보, 화면 설정',
              '기록 저장, 여러 기기에서 이어서 이용',
              '이용계약의 체결·이행',
            ],
            [
              '자동 생성 정보',
              'IP 주소, 브라우저·기기 정보, 가입·로그인 일시, 접속 기록',
              '로그인 유지, 보안, 오류 확인',
              '이용계약의 이행, 운영자의 정당한 이익(서비스 보안)',
            ],
          ]}
        />
        <p>
          노트와 카드에는 자유롭게 내용을 적을 수 있습니다. 주민등록번호, 건강
          정보, 다른 사람의 개인정보처럼 민감한 내용은 적지 않기를 권합니다.
        </p>
      </Section>

      <Section title="2. 보유 및 이용 기간">
        <Table
          head={['항목', '보유 기간']}
          rows={[
            ['회원 정보, 클라우드에 저장된 학습 기록', '회원 탈퇴(계정 삭제) 시까지'],
            ['로그인 세션 정보(IP 주소, 기기 정보 포함)', '로그아웃 또는 회원 탈퇴 시까지'],
            ['서버 접속 기록', '인증·데이터베이스 서버 1일, 웹사이트 서버 1시간'],
            [
              '브라우저에 저장된 정보',
              '로그아웃하거나 브라우저 데이터를 삭제할 때까지. 저장하지 못한 변경은 다시 로그인할 때까지 남을 수 있음',
            ],
          ]}
        />
        <p>다른 법령에서 보관을 요구하는 경우에는 해당 기간 동안 보관합니다.</p>
      </Section>

      <Section title="3. 개인정보의 제3자 제공">
        <p>
          운영자는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 이용자가
          동의한 경우나 법률에 특별한 규정이 있는 경우에는 예외로 합니다.
        </p>
      </Section>

      <Section title="4. 개인정보 처리 위탁">
        <Table
          head={['수탁자', '위탁 업무']}
          rows={[
            [
              supabaseEntity,
              '회원 인증, 인증·비밀번호 재설정 메일 발송, 데이터베이스 보관 및 운영',
            ],
            ['Vercel Inc.', '웹사이트 호스팅 및 전송'],
          ]}
        />
        <p>위탁 업무나 수탁자가 바뀌면 이 처리방침을 통해 알립니다.</p>
      </Section>

      <Section title="5. 개인정보의 국외 이전">
        <p>
          회원 정보와 학습 기록을 보관하는 데이터베이스는 대한민국(서울)에
          있습니다. 다만 아래 업체는 해외 사업자이며, 서비스 제공 과정에서
          개인정보가 국외에서 처리될 수 있습니다. 이전 근거는 「개인정보
          보호법」 제28조의8 제1항 제3호(계약 이행을 위한 처리위탁·보관)입니다.
        </p>
        <Table
          head={['이전받는 자', '국가', '이전 항목', '시기와 방법', '이용 목적', '보유 기간']}
          rows={[
            [
              `${supabaseEntity} (privacy@supabase.com)`,
              '미국, 싱가포르 등',
              '제1조의 회원 정보, 학습 기록, 자동 생성 정보',
              '서비스 이용 시 암호화된 통신으로 전송',
              '인증, 데이터베이스 운영 및 기술 지원',
              '제2조의 기간',
            ],
            [
              'Vercel Inc. (privacy@vercel.com)',
              '미국 등',
              'IP 주소, 브라우저 정보, 접속 기록',
              '사이트 접속 시 암호화된 통신으로 전송',
              '웹사이트 전송, 보안',
              '제2조의 기간',
            ],
          ]}
        />
        <p>
          회원가입을 하지 않거나 계정을 삭제하면 회원 정보와 학습 기록의 이전을
          거부할 수 있습니다. 이 경우 여러 기기 동기화는 이용할 수 없지만,
          로그인하지 않고 브라우저에 저장하는 방식으로는 이용할 수 있습니다.
          접속에 필요한 정보(IP 주소 등)의 이전은 서비스 이용을 중단하여 거부할
          수 있습니다.
        </p>
      </Section>

      <Section title="6. 개인정보의 파기">
        <p>
          보유 기간이 끝나거나 처리 목적을 달성하면 지체 없이 파기합니다. 계정을
          삭제하면 회원 정보와 클라우드의 학습 기록이 데이터베이스에서 즉시
          삭제됩니다. 전자 파일은 복구하기 어려운 방법으로 삭제하며, 종이 문서로는
          보관하지 않습니다.
        </p>
      </Section>

      <Section title="7. 이용자의 권리와 행사 방법">
        <p>
          이용자는 언제든지 자신의 개인정보를 열람·정정·삭제하거나 처리 정지를
          요구하고, 동의를 철회할 수 있습니다.
        </p>
        <Table
          head={['하고 싶은 일', '방법']}
          rows={[
            ['기록 보기·고치기', '로그인 후 각 화면에서 직접 수정'],
            ['내 기록 내려받기', '설정 > 백업 > 파일로 저장'],
            ['비밀번호 변경', '설정 > 비밀번호 변경'],
            ['학습 기록만 모두 지우기', '설정 > 초기화'],
            ['계정과 모든 기록 삭제', '설정 > 계정 삭제'],
            ['그 밖의 요청', <>이메일 {email}</>],
          ]}
        />
        <p>
          이메일로 요청하면 본인 확인을 거쳐 10일 이내에 처리 결과를 알립니다.
          법정대리인이나 위임받은 사람도 요청할 수 있습니다.
        </p>
      </Section>

      <Section title="8. 자동으로 저장되는 정보">
        <p>
          서비스는 광고나 추적을 위한 쿠키를 사용하지 않습니다. 대신 브라우저의
          로컬 저장소에 로그인 상태를 유지하는 인증 정보와 학습 기록, 동기화
          상태를 저장합니다.
        </p>
        <p>
          브라우저 설정에서 사이트 데이터를 삭제하면 지울 수 있습니다. 이때 자동으로
          로그아웃되고, 클라우드에 저장하지 않은 학습 기록은 사라집니다. 공용
          컴퓨터에서는 이용 후 반드시 로그아웃하세요.
        </p>
      </Section>

      <Section title="9. 안전성 확보 조치">
        <List
          items={[
            '모든 통신을 암호화(HTTPS)합니다.',
            '비밀번호는 원래 내용을 알 수 없는 형태로 암호화하여 저장합니다.',
            '로그인한 본인의 학습 기록만 조회·수정·삭제할 수 있도록 데이터베이스 접근 규칙을 적용합니다.',
            '데이터베이스 관리 권한은 운영자에게만 있습니다.',
          ]}
        />
      </Section>

      <Section title="10. 개인정보 보호책임자">
        <List items={[<>성명: {operatorName}</>, <>이메일: {email}</>]} />
        <p>개인정보 관련 문의, 불만, 피해 구제는 위 연락처로 알려 주세요.</p>
      </Section>

      <Section title="11. 만 14세 미만 아동">
        <p>
          서비스는 만 14세 미만 아동의 회원가입을 받지 않습니다. 만 14세 미만
          아동이 가입한 사실을 알게 되면 해당 계정과 정보를 지체 없이 삭제합니다.
        </p>
      </Section>

      <Section title="12. 권익 침해 구제 방법">
        <List
          items={[
            '개인정보분쟁조정위원회: 1833-6972, www.kopico.go.kr',
            '개인정보침해신고센터: 118, privacy.kisa.or.kr',
            '대검찰청: 1301, www.spo.go.kr',
            '경찰청: 182, ecrm.police.go.kr',
          ]}
        />
      </Section>

      <Section title="13. 처리방침의 변경">
        <p>
          이 처리방침을 바꾸는 경우 시행 7일 전부터 서비스 화면에 변경 내용과
          시행일을 안내합니다. 이용자의 권리에 중요한 영향을 주는 변경은 30일 전에
          안내합니다.
        </p>
      </Section>
    </article>
  );
}
