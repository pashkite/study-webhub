import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** 오프라인에서도 열리도록 앱 파일 목록을 담은 서비스 워커(/sw.js)를 만듭니다. */
function serviceWorker(): Plugin {
  const publicFiles = [
    '/manifest.webmanifest',
    '/favicon.svg',
    '/icon-192.png',
  ];
  return {
    name: 'study-webhub:service-worker',
    apply: 'build',
    buildStart() {
      const approved = JSON.parse(readFileSync('audit/release.json', 'utf8'));
      const digest = createHash('sha256')
        .update(readFileSync('src/decks/verified.txt'))
        .digest('hex');
      if (digest !== approved.sha256)
        this.error('Dictionary differs from reviewed snapshot');

      if (
        existsSync('src/decks/library') ||
        readdirSync('public', { recursive: true }).some((file) =>
          /(?:^|[/\\])(?:lookup-|en_|ja_|library[/\\])|\.(?:json|csv|txt|zip|gz)$/i.test(
            String(file),
          ),
        )
      ) {
        this.error('Unreviewed vocabulary is not allowed in this build.');
      }
    },
    moduleParsed(info) {
      if (
        /(?:^|[/\\])(?:words|audit|private|decks[/\\]library)[/\\]/.test(
          info.id,
        )
      ) {
        this.error('Quarantined input: ' + info.id);
      }
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const template = readFileSync('pwa/sw.js', 'utf8');
        // 글꼴은 90여 개로 나뉘어 있어 실제로 쓰는 것만 나중에 저장합니다.
        const assets = Object.keys(bundle)
          .filter((file) => /\.(js|css)$/.test(file))
          .map((file) => `/${file}`)
          .sort();
        const precache = ['/index.html', ...publicFiles, ...assets];
        const version = createHash('sha256')
          .update(template)
          .update(precache.join())
          .update(readFileSync('index.html'))
          .update(readFileSync('public/manifest.webmanifest'))
          .digest('hex')
          .slice(0, 12);
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: template
            .replaceAll('__VERSION__', (match, offset: number) =>
              template.slice(0, offset).endsWith('app-') ? version : match,
            )
            .replace('= __PRECACHE__', `= ${JSON.stringify(precache)}`),
        });
      },
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker()],
});
