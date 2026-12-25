import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const checkpoint = JSON.parse(readFileSync('audit/release6.json', 'utf8'));
const supplement = JSON.parse(readFileSync('audit/release7.json', 'utf8'));
for (const [name, digest] of Object.entries({
  ...supplement.release,
  ...JSON.parse(readFileSync('audit/release8.json', 'utf8')).release,
  ...JSON.parse(readFileSync('audit/release9.json', 'utf8')).release,
  ...JSON.parse(readFileSync('audit/release10.json', 'utf8')).release,
})) {
  checkpoint.sha256['public/rights/' + name] = digest;
}
const rights = readdirSync('public/rights').map((file) => '/rights/' + file);

function dictionaryAssets(): Plugin {
  const chunks = new Map<string, string>();
  function store(rows: string[]) {
    const value = '[' + rows.join(',') + ']';
    const hash = createHash('sha256').update(value).digest('hex').slice(0, 20);
    chunks.set('/assets/jp-' + hash + '.dict', value);
  }
  for (const file of ['verified', 'supplement']) {
    let rows: string[] = [];
    let size = 2;
    for (const row of JSON.parse(
      readFileSync('src/decks/' + file + '.txt', 'utf8'),
    )) {
      const line = JSON.stringify(row);
      const bytes = Buffer.byteLength(line) + 1;
      if (size + bytes > 400000) {
        store(rows);
        rows = [];
        size = 2;
      }
      rows.push(line);
      size += bytes;
    }
    if (rows.length) store(rows);
  }
  return {
    name: 'reviewed-dictionary',
    config: () => ({
      define: { __JP_FILES__: JSON.stringify([...chunks.keys()]) },
    }),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = chunks.get(req.url ?? '');
        if (!body) return next();
        res.setHeader('Content-Type', 'application/json');
        res.end(body);
      });
    },
    generateBundle() {
      for (const [url, source] of chunks)
        this.emitFile({ type: 'asset', fileName: url.slice(1), source });
    },
  };
}

/** 오프라인에서도 열리도록 앱 파일 목록을 담은 서비스 워커(/sw.js)를 만듭니다. */
function serviceWorker(): Plugin {
  const publicFiles = [
    '/manifest.webmanifest',
    '/favicon.svg',
    '/icon-192.png',
    ...rights,
  ];
  return {
    name: 'study-webhub:service-worker',
    apply: 'build',
    buildStart() {
      for (const path of [
        ...rights.map((url) => 'public' + url),
        'src/decks/supplement.txt',
        ...Object.keys(checkpoint.sha256),
      ]) {
        if (
          createHash('sha256').update(readFileSync(path)).digest('hex') !==
          checkpoint.sha256[path]
        )
          this.error('Unreviewed reference file: ' + path);
      }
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
        /(?:^|[/\\])(?:words|audit|private|decks[/\\](?:library|data))[/\\]/.test(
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
          .filter((file) => /\.(js|css|dict)$/.test(file))
          .map((file) => `/${file}`)
          .sort();
        const precache = ['/index.html', ...publicFiles, ...assets];
        const version = createHash('sha256')
          .update(template)
          .update(JSON.stringify(checkpoint.sha256))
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
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_');
  const cloud =
    env.VITE_SUPABASE_URL?.trim() &&
    (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_ANON_KEY)?.trim();
  return {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: cloud
              ? [{ name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ }]
              : [],
          },
        },
      },
    },
    plugins: [react(), tailwindcss(), dictionaryAssets(), serviceWorker()],
  };
});
