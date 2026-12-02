// Safe, dependency-free Markdown + code-block renderer.
// Covers the subset LLMs actually emit: fenced code, inline code, headings, lists,
// tables, blockquotes, links, images, bold/italic/strikethrough, task lists, hr.
import { esc } from './dom.js';

const LANG_ALIASES = {
  js: 'javascript', ts: 'typescript', py: 'python', rb: 'ruby', sh: 'bash', shell: 'bash',
  yml: 'yaml', md: 'markdown', 'c++': 'cpp', 'c#': 'csharp', rs: 'rust', kt: 'kotlin',
};

const KEYWORDS = {
  javascript: 'await async break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new of return static super switch this throw try typeof var void while with yield true false null undefined',
  typescript: 'await async break case catch class const continue declare default delete do else enum export extends finally for function if implements import in instanceof interface keyof let namespace new of private protected public readonly return static super switch this throw try type typeof var void while with yield true false null undefined as satisfies any unknown never string number boolean',
  python: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None self print len range',
  json: 'true false null',
  bash: 'if then else elif fi for while do done case esac function in return export local echo sudo cd ls cat grep awk sed chmod chown npm npx node git python pip docker curl wget apt',
  html: 'html head body div span script style link meta title img src href class id',
  css: 'color background margin padding border display flex grid position absolute relative fixed none block inline important hover before after root',
  sql: 'select insert update delete from where join inner left right outer on group by order having limit offset create table drop alter index into values set and or not null as distinct count sum avg min max',
  go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var true false nil',
  rust: 'as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self static struct super trait type unsafe use where while true false',
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null',
  cpp: 'alignas auto bool break case catch char class const constexpr continue default delete do double else enum explicit extern float for friend if inline int long mutable namespace new operator private protected public register return short signed sizeof static struct switch template this throw try typedef typename union unsigned using virtual void volatile while true false',
  php: 'abstract and array as break callable case catch class clone const continue declare default die do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield true false null',
  yaml: 'true false null yes no on off',
};

// One-pass tokenizer: comments and strings are consumed together so `//` inside
// a string can never be mistaken for a comment (and quotes inside comments can
// never open a string). Keyword/number/function passes then run only on the
// plain-code segments between those tokens.
function tokenPattern(language) {
  if (language === 'python') {
    return /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
  }
  if (language === 'bash' || language === 'yaml') {
    return /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
  }
  if (language === 'html' || language === 'xml' || language === 'markdown') {
    return /(<!--[\s\S]*?-->)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
  }
  if (language === 'css' || language === 'sql') {
    return /(\/\*[\s\S]*?\*\/|--[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
  }
  return /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g;
}

function highlightPlain(text, language) {
  let out = esc(text);
  const words = KEYWORDS[language];
  if (words) {
    const re = new RegExp(`\\b(${words.split(/\s+/).join('|')})\\b`, 'g');
    out = out.replace(re, '<span class="tok-key">$1</span>');
  }
  out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
  out = out.replace(/\b([A-Za-z_$][\w$]*)(?=\s*\()/g, '<span class="tok-fn">$1</span>');
  return out;
}

function highlight(code, lang) {
  const language = LANG_ALIASES[lang] || lang || 'text';
  const re = tokenPattern(language);
  let html = '';
  let last = 0;
  let match;
  while ((match = re.exec(code))) {
    html += highlightPlain(code.slice(last, match.index), language);
    const cls = match[1] !== undefined ? 'tok-com' : 'tok-str';
    html += `<span class="${cls}">${esc(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  html += highlightPlain(code.slice(last), language);
  return { html, language };
}

function renderInline(text) {
  let out = esc(text);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, '<img src="$2" alt="$1" loading="lazy" />');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener nofollow">$1</a>');
  out = out.replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>');
  out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  out = out.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  return out;
}

function renderTable(lines) {
  const rows = lines.map((line) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  const [head, , ...body] = rows;
  const th = head.map((c) => `<th>${renderInline(c)}</th>`).join('');
  const trs = body.map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="md-table"><table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`;
}

export function renderMarkdown(source = '') {
  const lines = String(source).replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;
  let inList = null;
  const closeList = () => {
    if (inList) {
      html.push(inList === 'ol' ? '</ol>' : '</ul>');
      inList = null;
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^\s*```(\S*)\s*(.*)$/);
    if (fence) {
      closeList();
      const lang = (fence[1] || '').toLowerCase();
      const meta = fence[2] || '';
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const code = buf.join('\n');
      const { html: highlighted, language } = highlight(code, lang);
      const label = meta || LANG_ALIASES[lang] || lang || 'code';
      html.push(
        `<div class="codeblock" data-lang="${esc(language)}">` +
        `<div class="codeblock-head"><span>${esc(label)}</span>` +
        `<button class="code-copy" type="button" data-copy-code>${'<svg class="ico"><use href="#i-copy"/></svg>'}<span>کپی</span></button></div>` +
        `<pre><code>${highlighted}</code></pre></div>`,
      );
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\S]*$/.test(line) && line.replace(/[\s-*_]/g, '') === '') {
      closeList();
      html.push('<hr />');
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*>/.test(line)) {
      closeList();
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${renderMarkdown(buf.join('\n'))}</blockquote>`);
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      closeList();
      const buf = [line];
      i++;
      while (i < lines.length && lines[i].includes('|')) {
        buf.push(lines[i]);
        i++;
      }
      html.push(renderTable(buf));
      continue;
    }

    const ol = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    if (ol || ul) {
      const type = ol ? 'ol' : 'ul';
      if (inList !== type) {
        closeList();
        html.push(type === 'ol' ? '<ol>' : '<ul>');
        inList = type;
      }
      let content = (ol ? ol[2] : ul[1]);
      const task = content.match(/^\[([ xX])\]\s+(.*)$/);
      if (task) {
        const done = task[1].toLowerCase() === 'x';
        html.push(`<li class="task"><span class="taskbox ${done ? 'done' : ''}">${done ? '✓' : ''}</span><span>${renderInline(task[2])}</span></li>`);
      } else {
        html.push(`<li>${renderInline(content)}</li>`);
      }
      i++;
      continue;
    }

    if (line.trim() === '') {
      closeList();
      i++;
      continue;
    }

    closeList();
    const para = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^\s*(```|#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${renderInline(para.join('\n')).replace(/\n/g, '<br />')}</p>`);
  }
  closeList();
  return html.join('\n');
}

// Plain text extractor used for exports / token estimates.
export const stripMarkdown = (source = '') =>
  String(source).replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*\n?|```/g, '')).replace(/[#>*_`~-]/g, '').trim();

export const estimateTokens = (text = '') => Math.max(1, Math.ceil(String(text).length / 3.6));