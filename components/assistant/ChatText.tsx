import { Fragment, type ReactNode } from 'react';

// Renders the assistant's replies: paragraphs, bullet and numbered lists, small headings,
// **bold**, and simple pipe tables. Builds React elements only (no raw HTML), so nothing
// in a reply can inject markup into the page.

function inline(text: string, key: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <strong key={`${key}-${i}`}>{p.slice(2, -2)}</strong> : <Fragment key={`${key}-${i}`}>{p}</Fragment>,
  );
}

const isRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isDivider = (l: string) => /^\s*\|?\s*:?-{2,}/.test(l) && /^[\s|:-]+$/.test(l);
const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export default function ChatText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { out.push(<hr key={`r${i}`} className="my-3 border-white/15" />); i++; continue; }
    if (isRow(l)) {
      const rows: string[][] = [];
      while (i < lines.length && isRow(lines[i])) { if (!isDivider(lines[i])) rows.push(cells(lines[i])); i++; }
      const [head, ...rest] = rows;
      out.push(
        <div key={`t${i}`} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead><tr>{head.map((c, j) => <th key={j} className="border-b border-white/20 px-2 py-1 font-semibold">{inline(c, `h${i}${j}`)}</th>)}</tr></thead>
            <tbody>{rest.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j} className="border-b border-white/10 px-2 py-1 align-top">{inline(c, `c${i}${k}${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    const heading = l.match(/^#{1,4}\s+(.*)$/);
    if (heading) { out.push(<p key={`h${i}`} className="mt-3 font-bold">{inline(heading[1], `hd${i}`)}</p>); i++; continue; }
    if (/^\s*[-*•]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
      const ordered = /^\s*\d+[.)]\s+/.test(l);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/.test(lines[i]) : /^\s*[-*•]\s+/.test(lines[i]))) {
        items.push(lines[i].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*•]\s+/, ''));
        i++;
      }
      const List = ordered ? 'ol' : 'ul';
      out.push(
        <List key={`l${i}`} className={`my-2 space-y-1 pl-5 ${ordered ? 'list-decimal' : 'list-disc'}`}>
          {items.map((it, k) => <li key={k}>{inline(it, `li${i}${k}`)}</li>)}
        </List>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isRow(lines[i]) && !/^#{1,4}\s/.test(lines[i]) && !/^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) { para.push(lines[i]); i++; }
    out.push(<p key={`p${i}`} className="my-2 whitespace-pre-wrap">{inline(para.join('\n'), `p${i}`)}</p>);
  }
  return <div className="leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{out}</div>;
}
