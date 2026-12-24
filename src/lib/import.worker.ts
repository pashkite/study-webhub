import Papa from 'papaparse';
import { readSheet } from 'read-excel-file/web-worker';
import { preview } from './rows';
self.onmessage = async ({ data: { file, existing, quiz } }) => {
  try {
    if (file.size > 10000000) throw Error();
    let rows: unknown[][];
    if (/\.xlsx$/i.test(file.name)) rows = await readSheet(file);
    else {
      const csv = Papa.parse<string[]>(await file.text(), { delimiter: ',' });
      if (csv.errors.length) {
        postMessage({
          valid: [],
          errors: csv.errors.map(
            (e) => String((e.row ?? 0) + 1) + '행 ' + e.message
          ),
        });
        return;
      }
      rows = csv.data;
    }
    const result = preview(
      rows.map((r) => Array.from(r, (c) => String(c ?? '').trim())),
      existing,
      quiz
    );
    postMessage(result);
  } catch {
    postMessage({
      valid: [],
      errors: ['파일 형식 또는 크기(10MB)를 확인하세요.'],
    });
  }
};
