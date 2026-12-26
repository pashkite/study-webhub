export function preview(rows: string[][], existing: string[], quiz: boolean) {
  const valid: string[][] = [],
    errors: string[] = [];
  const key = (s: string) => s.trim().normalize().toLowerCase();
  const seen = new Set(existing.map(key));
  rows.forEach((row, index) => {
    if (!index || !row.some(Boolean)) return;
    const [front, back, num, ...choices] = row;
    const count = choices.slice(0, 4).filter(Boolean).length;
    const issue =
      !front || (!quiz && !back)
        ? '필수 항목 없음'
        : seen.has(key(front))
          ? '중복'
          : quiz &&
              (count < 2 ||
                choices.slice(0, count).some((c) => !c) ||
                !/^\d+$/.test(num) ||
                Number(num) < 1 ||
                Number(num) > count)
            ? '보기 또는 정답 번호 오류'
            : '';
    if (issue) errors.push(index + 1 + '행 ' + issue);
    else {
      seen.add(key(front));
      valid.push(row);
    }
  });
  return { valid, errors };
}
