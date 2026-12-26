export function CardSource({ value }: { value?: string }) {
  if (typeof value !== 'string' || !value) return null;
  // Only link to known dictionary origins, including after backup imports.
  const url = value.split(' ').at(-1) ?? '';
  const valid =
    /^https:\/\/(?:krdict\.korean\.go\.kr\/kor\/dicSearch\/SearchView\?ParaWordNo=\d+|www\.unicode\.org\/cgi-bin\/GetUnihanData\.pl\?codepoint=[A-F0-9]+)$/.test(
      url,
    );
  return (
    <p className="mt-1 break-words text-xs text-slate-500">
      {valid ? value.slice(0, -url.length) : value}
      {valid && (
        <a className="underline" href={url} target="_blank" rel="noreferrer">
          원문
        </a>
      )}
      {' · '}
      <a
        className="underline"
        href="/rights/index.html"
        target="_blank"
        rel="noreferrer"
      >
        이용 조건
      </a>
    </p>
  );
}
