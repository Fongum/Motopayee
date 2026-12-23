#!/usr/bin/env node
/**
 * Moves text written inside .tsx files into messages/fr.json and en.json.
 *
 *   node scripts/i18n-codemod.cjs extract <plan.json>   list the text to translate
 *   node scripts/i18n-codemod.cjs apply   <plan.json>   rewrite the files
 *
 * plan.json: { "files": { "app/x/page.tsx": "XPage" },      file -> namespace
 *              "text":  { "Bonjour {name}": "Hello {name}", the translation
 *                         "km": null,                       leave in the code
 *                         "{n} avis": { "fr": "...", "en": "..." } } }  reword both
 *
 * Text with expressions becomes one message with placeholders. Module-level
 * constants holding text move into the component that uses them. Anything it
 * cannot do safely is printed as MANUAL. Always review the diff.
 */
const fs = require('fs');
const ts = require('typescript');

const [mode, planPath] = process.argv.slice(2);
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const LETTER = /[A-Za-zÀ-ÿ]/;
const SKIP_ATTR = new Set(['className', 'href', 'type', 'name', 'value', 'src', 'd', 'viewBox', 'fill', 'stroke', 'id', 'key', 'method', 'action', 'htmlFor', 'role', 'target', 'rel', 'sizes', 'strokeLinecap', 'strokeLinejoin', 'autoComplete', 'inputMode', 'defaultValue', 'surface', 'leadType', 'campaignName', 'entityType', 'searchType', 'basePath', 'tone', 'accept', 'loading', 'as', 'variant', 'channel', 'rows', 'step', 'encType', 'pattern', 'aria-haspopup', 'aria-current', 'fillRule', 'clipRule', 'preload', 'property', 'accent', 'align']);
const SKIP_PROP = new Set(['href', 'value', 'className', 'key', 'icon', 'type', 'route', 'context', 'source', 'method', 'headers', 'locale', 'id', 'color', 'cls', 'style', 'currency', 'bucket', 'bg', 'border', '@context', '@type', 'priceCurrency', 'unitCode', 'availability', 'behavior', 'month', 'day', 'year', 'weekday', 'hour', 'minute', 'surface', 'channel', 'url', 'siteName', 'card', 'mode', 'credentials', 'cache', 'accent', 'tone', 'Content-Type']);
const SKIP_CALL = new Set(['from', 'select', 'eq', 'neq', 'in', 'order', 'get', 'set', 'has', 'delete', 'append', 'fetch', 'push', 'replace', 'includes', 'startsWith', 'endsWith', 'split', 'join', 'addEventListener', 'removeEventListener', 'querySelector', 'getElementById', 'getItem', 'setItem', 'campaignNameFromSearch', 'leadSourceFromSearch', 'rowOrNull', 'reportError', 'fetchDocumentsFor', 'redirect', 'localePath', 'localizePath', 't', 'common', 'useTranslations', 'getTranslations', 'match', 'test', 'require', 'is', 'or', 'padStart', 'createElement', 'canPlayType', 'error', 'warn', 'info', 'log', 'execCommand', 'toLocaleString', 'toLocaleDateString', 'NumberFormat', 'DateTimeFormat', 'RegExp', 'URL', 'trackContact', 'getAll']);

const decode = (s) => s.replace(/&apos;|&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&eacute;/g, 'é').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»');
const squash = (s) => decode(s).replace(/[ \t\r\n]+/g, ' ').trim();
const looksLikeText = (s) => LETTER.test(s) && !/^[a-z0-9_\-./:#?=&%[\](),*!@$]+$/.test(s) && !/^(https?:|\/|#|data:|image\/|application\/)/.test(s) && !/^[A-Z]{1,4}$/.test(s);
const looksLikeClasses = (s) => /(^|\s)(bg|text|border|flex|grid|px|py|p|mt|mb|w|h|rounded|hover|font|inline|absolute|relative|items|block|space|max|min|ring)-[\w[]/.test(s) && !/[é’.?!]/.test(s);

const found = new Map(), manual = [], used = new Set();
const catalogs = Object.fromEntries(['fr', 'en'].map((l) => [l, JSON.parse(fs.readFileSync(`messages/${l}.json`, 'utf8'))]));

function keyFor(ns, fr, en) {
  const cat = (catalogs.fr[ns] ??= {}), cen = (catalogs.en[ns] ??= {});
  for (const k of Object.keys(cat)) if (cat[k] === fr && cen[k] === en) return k;
  const words = en.replace(/\{[^}]*\}/g, ' ').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/).filter(Boolean).slice(0, 5);
  let base = words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('') || 'text';
  if (/^\d/.test(base)) base = `n${base}`;
  let k = base, n = 2;
  while (k in cat) k = `${base}${n++}`;
  cat[k] = fr; cen[k] = en;
  return k;
}

function processFile(file, ns) {
  let src = fs.readFileSync(file, 'utf8');
  const crlf = src.includes('\r\n'); src = src.replace(/\r\n/g, '\n');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const isClient = /^\s*['"]use client['"]/.test(src);
  const need = new Map(); // top-level statement -> { t, locale }
  const topOf = (n) => { while (n.parent !== sf) n = n.parent; return n; };
  const want = (node, what) => { const top = topOf(node); if (!need.has(top)) need.set(top, new Set()); need.get(top).add(what); };
  const where = (n) => `${file}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
  // Messages are trimmed, so " · Zone" after a price would lose its space.
  const warnSpace = (n, text) => { if (/^\s+\S/.test(text)) manual.push(`${where(n)} starts with a space the message loses: "${text.trim().slice(0, 40)}"`); };

  const message = (node, text, args) => {
    if (!found.has(text)) found.set(text, where(node));
    const tr = plan.text[text];
    if (tr === undefined || tr === null) return null;
    used.add(text);
    const fr = typeof tr === 'object' ? tr.fr : text, en = typeof tr === 'object' ? tr.en : tr;
    want(node, 't');
    const kept = args.filter(([name]) => new RegExp(`\\{\\s*${name}\\b`).test(fr + en));
    const list = kept.map(([name, code]) => (name === code ? name : `${name}: ${code}`)).join(', ');
    return `t('${keyFor(ns, fr, en)}'${list ? `, { ${list} }` : ''})`;
  };

  const argName = (expr, taken) => {
    let name = 'value';
    const visit = (n) => {
      if (ts.isPropertyAccessExpression(n)) { if (/^(toLocale\w+|toFixed|toString|length|replace|join|trim|toUpperCase)$/.test(n.name.text)) visit(n.expression); else name = n.name.text; }
      else if (ts.isIdentifier(n)) name = n.text;
      else if (ts.isCallExpression(n)) { if (n.arguments[0] && ts.isIdentifier(n.expression)) visit(n.arguments[0]); else visit(n.expression); }
      else if (ts.isBinaryExpression(n) || ts.isNonNullExpression(n) || ts.isParenthesizedExpression(n)) visit(n.left ?? n.expression);
      else if (ts.isConditionalExpression(n)) { name = ts.isStringLiteral(n.whenTrue) && n.whenTrue.text.length < 3 ? 's' : 'part'; }
      else if (ts.isElementAccessExpression(n)) visit(n.argumentExpression);
      else if (ts.isPropertyAccessChain?.(n)) name = n.name.text;
    };
    visit(expr);
    name = name.replace(/[^A-Za-z0-9]/g, '') || 'value';
    let k = name, i = 2;
    while (taken.has(k)) k = `${name}${i++}`;
    taken.add(k); return k;
  };

  // Text of a node after rewriting everything inside it.
  const render = (node) => {
    const own = rewrite(node);
    if (own !== undefined) return own;
    const start = node.getStart(sf), end = node.end;
    let out = '', pos = start;
    const kids = []; ts.forEachChild(node, (c) => { kids.push(c); });
    if (ts.isJsxElement(node) || ts.isJsxFragment(node)) {
      const [open, close] = ts.isJsxElement(node) ? [node.openingElement, node.closingElement] : [node.openingFragment, node.closingFragment];
      return render(open) + renderChildren(node.children) + src.slice(close.getFullStart(), end);
    }
    for (const c of kids) {
      if (c.kind === ts.SyntaxKind.EndOfFileToken) continue;
      const cs = c.getStart(sf); if (cs < pos) continue;
      out += src.slice(pos, cs) + render(c); pos = c.end;
    }
    return out + src.slice(pos, end);
  };

  const simple = (e) => e && !/=>|</.test(e.getText(sf).replace(/ < | <= /g, '')) && (ts.isIdentifier(e) || ts.isPropertyAccessExpression(e) || ts.isCallExpression(e) || ts.isTemplateExpression(e) || ts.isElementAccessExpression(e) || ts.isNonNullExpression(e) || ts.isParenthesizedExpression(e)
    || (ts.isConditionalExpression(e) && !ts.isJsxElement(e.whenTrue)) || (ts.isBinaryExpression(e) && e.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken && e.operatorToken.kind !== ts.SyntaxKind.BarBarToken));

  function renderChildren(children) {
    let out = '', i = 0;
    const literalOf = (c) => ts.isJsxExpression(c) && c.expression && ts.isStringLiteral(c.expression) ? c.expression.text : null;
    while (i < children.length) {
      let j = i, hasText = false;
      while (j < children.length && (ts.isJsxText(children[j]) || (ts.isJsxExpression(children[j]) && (literalOf(children[j]) !== null || simple(children[j].expression))))) {
        if (ts.isJsxText(children[j]) && LETTER.test(decode(children[j].text))) hasText = true; j++;
      }
      if (j > i && hasText) {
        const run = children.slice(i, j), taken = new Set(), args = [];
        let raw = '';
        for (const c of run) {
          if (ts.isJsxText(c)) raw += c.text.replace(/\s*\n\s*/g, (m, off) => (off === 0 || off + m.length === c.text.length ? '\u0001' : ' '));
          else if (literalOf(c) !== null) raw += literalOf(c);
          else { const name = argName(c.expression, taken); args.push([name, c.expression]); raw += `{${name}}`; }
        }
        // A line break next to an expression is not a space in JSX.
        if (literalOf(run[0]) !== null) warnSpace(run[0], raw.replace(/\u0001/g, ''));
        const text = decode(raw.replace(/\u0001/g, '')).replace(/[ \t]+/g, ' ').trim();
        if (looksLikeText(text.replace(/\{\w+\}/g, '').trim()) || LETTER.test(text.replace(/\{\w+\}/g, ''))) {
          const m = message(run[0], text, args.map(([n, e]) => [n, plan.text[text] ? render(e) : '']));
          if (m) {
            const full = src.slice(run[0].getFullStart(), run[run.length - 1].end);
            out += full.match(/^\s*/)[0] + `{${m}}` + full.match(/\s*$/)[0];
            i = j; continue;
          }
        }
      }
      if (j === i) j = i + 1;
      for (const c of children.slice(i, j)) out += ts.isJsxText(c) ? src.slice(c.getFullStart(), c.end) : render(c);
      i = j;
    }
    return out;
  }

  function skipped(node) {
    for (let p = node.parent, c = node; p; c = p, p = p.parent) {
      if (ts.isJsxAttribute(p)) return (SKIP_ATTR.has(p.name.getText(sf)) && !(p.name.getText(sf) === 'action' && c !== node && node.parent !== c)) || p.name.getText(sf).startsWith('data-');
      if (ts.isPropertyAssignment(p)) { if (p.name === c) return true; if (SKIP_PROP.has(p.name.getText(sf).replace(/['"]/g, ''))) return true; }
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isTypeNode(p) || ts.isLiteralTypeNode(p) || ts.isCaseClause(p) || ts.isExternalModuleReference(p)) return true;
      if (ts.isElementAccessExpression(p) && p.argumentExpression === c) return true;
      if (ts.isBinaryExpression(p) && /^[!=<>]=/.test(p.operatorToken.getText(sf)) ) return true;
      if ((ts.isCallExpression(p) || ts.isNewExpression(p)) && p.expression !== c) { const f = p.expression; const n = ts.isPropertyAccessExpression(f) ? f.name.text : f.getText(sf); if (SKIP_CALL.has(n) && !(n === 'push' && c !== node)) return true; }
      if (ts.isExpressionStatement(p) && p.parent === sf) return true;
      if (ts.isJsxElement(p) || ts.isJsxExpression(p) && !ts.isJsxAttribute(p.parent)) return false;
      if (ts.isFunctionLike(p) || ts.isVariableStatement(p)) return false;
    }
    return false;
  }

  function rewrite(node) {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!looksLikeText(node.text) || looksLikeClasses(node.text) || skipped(node)) return src.slice(node.getStart(sf), node.end);
      warnSpace(node, node.text);
      const m = message(node, squash(node.text), []);
      if (!m) return src.slice(node.getStart(sf), node.end);
      return ts.isJsxAttribute(node.parent) ? `{${m}}` : m;
    }
    if (ts.isTemplateExpression(node)) {
      const lit = [node.head.text, ...node.templateSpans.map((s) => s.literal.text)].join(' ');
      if (!skipped(node) && looksLikeText(lit.trim()) && !looksLikeClasses(lit) && !/^\s*\/|https?:|[?&]\w+=/.test(node.head.text)) {
        warnSpace(node, node.head.text);
        const taken = new Set(), args = []; let text = node.head.text;
        for (const s of node.templateSpans) { const n = argName(s.expression, taken); args.push([n, s.expression]); text += `{${n}}${s.literal.text}`; }
        text = squash(text);
        const m = message(node, text, args.map(([n, e]) => [n, plan.text[text] ? render(e) : '']));
        if (m) return m;
      }
      return undefined;
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.arguments[0] && /^['"]fr/.test(node.arguments[0].getText(sf))) {
      const fn = node.expression.name.text, rest = node.arguments[1] ? `, ${node.arguments[1].getText(sf)}` : '';
      let obj = node.expression.expression; 
      const isDate = /new Date|[dD]ate|_at\b/.test(obj.getText(sf));
      if (ts.isNewExpression(obj) && obj.arguments?.length === 1) obj = obj.arguments[0];
      if (ts.isParenthesizedExpression(obj)) obj = obj.expression;
      if (fn === 'toLocaleTimeString') { want(node, 'locale'); want(node, 'formatTime'); return `formatTime(${render(obj)}, locale)`; }
      if (fn === 'toLocaleDateString') { want(node, 'locale'); want(node, 'formatDate'); return `formatDate(${render(obj)}, locale${rest})`; }
      if (fn === 'toLocaleString' && !isDate) { want(node, 'locale'); want(node, 'formatNumber'); return `formatNumber(${render(obj)}, locale${rest})`; }
      manual.push(`${where(node)} ${node.getText(sf).slice(0, 80)}`);
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'format' && /^new Intl\.NumberFormat\('fr-\w+',[\s\S]*'XAF'/.test(node.expression.expression.getText(sf))) {
      want(node, 'locale'); want(node, 'formatXAF'); return `formatXAF(${render(node.arguments[0])}, locale)`;
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'formatXAF' && node.arguments.length === 1 && localFormat) {
      want(node, 'locale'); want(node, 'formatXAF'); return `formatXAF(${render(node.arguments[0])}, locale)`;
    }
    return undefined;
  }

  const stmts = sf.statements;
  const isFormat = (s) => ts.isFunctionDeclaration(s) && /^format(XAF|Xaf|Price|Currency)$/.test(s.name?.text ?? '');
  const localFormat = stmts.find((s) => isFormat(s) && s.name.text === 'formatXAF');
  stmts.filter((s) => isFormat(s) && s !== localFormat).forEach((s) => manual.push(`${where(s)} local ${s.name.text}`));

  const pieces = stmts.map((s) => ({ s, lead: src.slice(s.getFullStart(), s.getStart(sf)), code: s === localFormat || ts.isImportDeclaration(s) ? src.slice(s.getStart(sf), s.end) : render(s) }));
  if (mode !== 'apply') return;

  // Constants with text move into the functions that use them.
  const nameOf = (s) => ts.isVariableStatement(s) ? s.declarationList.declarations[0].name.getText(sf) : s.name?.text;
  const isFn = (s) => ts.isFunctionDeclaration(s) || (ts.isVariableStatement(s) && s.declarationList.declarations[0].initializer && ts.isFunctionLike(s.declarationList.declarations[0].initializer));
  const consts = pieces.filter((p) => ts.isVariableStatement(p.s) && !isFn(p.s) && nameOf(p.s) !== 'metadata');
  const moving = new Set(consts.filter((p) => need.has(p.s)));
  const refs = (code, name) => new RegExp(`(?<![\\w.'])${name}(?![\\w'])`).test(code);
  for (let grew = true; grew;) { grew = false; for (const p of consts) if (!moving.has(p) && [...moving].some((m) => refs(p.code, nameOf(m.s)))) { moving.add(p); grew = true; } }
  const isMeta = (p) => ts.isVariableStatement(p.s) && nameOf(p.s) === 'metadata';

  const imports = new Set();
  for (const p of pieces) {
    if (ts.isImportDeclaration(p.s) || moving.has(p)) continue;
    const mine = []; let text = p.code;
    for (let grew = true; grew;) { grew = false; for (const m of moving) if (!mine.includes(m) && refs(text, nameOf(m.s))) { mine.push(m); text += m.code; grew = true; } }
    const wants = new Set([...(need.get(p.s) ?? []), ...mine.flatMap((m) => [...(need.get(m.s) ?? [])])]);
    if (!wants.size) continue;
    ['formatDate', 'formatNumber', 'formatTime', 'formatXAF'].forEach((f) => wants.has(f) && imports.add(f));
    if (isMeta(p) && wants.has('t')) {
      const init = p.code.replace(/^export const metadata(: Metadata)? = /, '').replace(/;\s*$/, '');
      imports.add('getTranslations');
      p.code = `export async function generateMetadata(): Promise<Metadata> {\n  const t = await getTranslations('${ns}');\n  return ${init.replace(/\n/g, '\n  ')};\n}`;
      continue;
    }
    if (!isFn(p.s)) { manual.push(`${where(p.s)} text outside a component`); continue; }
    const fn = ts.isFunctionDeclaration(p.s) ? p.s : p.s.declarationList.declarations[0].initializer;
    const async = fn.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword);
    if (!async && !/^[A-Z]|^use[A-Z]/.test(nameOf(p.s))) { manual.push(`${where(p.s)} ${nameOf(p.s)}() is not a component; pass t/locale in`); }
    if (!fn.body || !ts.isBlock(fn.body)) { manual.push(`${where(p.s)} ${nameOf(p.s)} has no block body`); continue; }
    const hooks = async ? ['getTranslations', 'getLocale'] : ['useTranslations', 'useLocale'];
    let head = '';
    if (wants.has('t')) { imports.add(hooks[0]); head += `\n  const t = ${async ? 'await ' : ''}${hooks[0]}('${ns}');`; }
    if (wants.has('locale') && !/const locale = /.test(p.code)) { imports.add(hooks[1]); head += `\n  const locale = ${async ? 'await ' : ''}${hooks[1]}();`; }
    for (const c of consts) if (mine.includes(c)) head += `\n${c.code.replace(/^export /, '').replace(/^/gm, '  ')}`;
    // The body brace is the first one after the parameter list.
    const upTo = src.slice(p.s.getStart(sf), fn.body.getStart(sf));
    const at = p.code.startsWith(upTo) ? upTo.length : -1;
    if (at < 0) { manual.push(`${where(p.s)} could not find the body`); continue; }
    p.code = p.code.slice(0, at + 1) + head + p.code.slice(at + 1);
    mine.forEach((m) => { m.placed = true; });
  }
  let out = '';
  for (const p of pieces) {
    if (moving.has(p) && p.placed) { out += /\/\/|\/\*/.test(p.lead) ? p.lead.trimEnd() : ''; continue; }
    if (p.s === localFormat && imports.has('formatXAF')) continue;
    out += p.lead + p.code;
  }
  out += src.slice(stmts[stmts.length - 1].end);
  const add = [];
  const have = (n) => new RegExp(`^import[^;]*\\b${n}\\b[^;]*;`, 'm').test(out);
  const pick = (names) => names.filter((n) => imports.has(n) && !have(n));
  const c1 = pick(['useLocale', 'useTranslations']), c2 = pick(['getLocale', 'getTranslations']), c3 = pick(['formatDate', 'formatNumber', 'formatTime', 'formatXAF']);
  if (c1.length) add.push(`import { ${c1.join(', ')} } from 'next-intl';`);
  if (c2.length) add.push(`import { ${c2.join(', ')} } from 'next-intl/server';`);
  if (c3.length) add.push(`import { ${c3.join(', ')} } from '@/lib/format';`);
  if (add.length) { const at = out.search(/^import /m); out = out.slice(0, at) + add.join('\n') + '\n' + out.slice(at); }
  fs.writeFileSync(file, crlf ? out.replace(/\n/g, '\r\n') : out);
}

for (const [file, ns] of Object.entries(plan.files)) processFile(file, ns);

if (mode === 'apply') {
  for (const l of ['fr', 'en']) fs.writeFileSync(`messages/${l}.json`, JSON.stringify(catalogs[l], null, 2) + '\n');
  const left = [...found].filter(([t]) => plan.text[t] === undefined);
  if (left.length) console.log('UNTRANSLATED\n' + left.map(([t, w]) => `  ${w} ${JSON.stringify(t)}`).join('\n'));
  if (manual.length) console.log('MANUAL\n  ' + manual.join('\n  '));
  console.log(`${used.size} texts moved`);
} else {
  let last = '';
  for (const [t, w] of found) { if (plan.text[t] !== undefined) continue; const f = w.split(':')[0]; if (f !== last) console.log(`## ${last = f}`); console.log(t); }
  if (manual.length) console.log('MANUAL\n  ' + manual.join('\n  '));
}
