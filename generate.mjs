#!/usr/bin/env node
// Regenerates the ranked/categorized plugin tables in this repo's README.
// Usage: node generate.mjs   (prints the markdown tables to stdout; paste into README.md
// between the "## Categories" TOC and the "## About this list" section, and update the
// snapshot line near the top).
// Data: official obsidianmd/obsidian-releases registry (community-plugins.json +
// community-plugin-stats.json). Same methodology as vaultpicks.net's Plugin Finder
// (tools/build-finder.mjs in that project) — top 100 here vs top 500 there.
const plugins = await (await fetch('https://raw.githubusercontent.com/obsidianmd/obsidian-releases/master/community-plugins.json')).json();
const stats = await (await fetch('https://raw.githubusercontent.com/obsidianmd/obsidian-releases/master/community-plugin-stats.json')).json();
const NOW = Date.now();

const RULES = [
  ['Tasks & project management', /\btask|todo\b|kanban|checklist|project management/i],
  ['AI', /\bai\b|gpt|llm|copilot|chatgpt|ollama|claude|assistant/i],
  ['Spaced repetition', /spaced repetition|flashcard|anki|\bsrs\b|recall|review queue/i],
  ['Calendar & daily notes', /calendar|daily note|periodic note|journal|day planner|week/i],
  ['Templates', /templat/i],
  ['Sync & backup', /\bsync|backup|\bgit\b|version control|snapshot/i],
  ['Data & queries', /dataview|datacore|query|database|\bsql\b|spreadsheet|\btable of|bases/i],
  ['Drawing & diagrams', /excalidraw|\bdraw|diagram|mermaid|chart|graph view|mind ?map|canvas/i],
  ['Media & attachments', /image|photo|audio|video|media|attachment|\bpdf\b|annotat/i],
  ['Import & export', /import|export|publish|clipper|\bhtml\b|docx|epub|readwise|omnivore|zotero|citation|bibliograph/i],
  ['Appearance', /theme|\bcss\b|style|icon|appearance|color|font|banner|cursor/i],
  ['Search & navigation', /search|\bfind\b|navigat|switcher|jump|hover|explorer|folder|\bfile (manager|tree)|recent file|quick/i],
  ['Editing', /editor|edit|markdown|format|paste|toolbar|autocomplete|shortcut|hotkey|typing|outlin|fold|heading|footnote|highlight/i],
  ['Linking', /\blink|backlink|alias|connection|relation|breadcrumb/i],
];
const cat = d => { for (const [c, r] of RULES) if (r.test(d)) return c; return 'Other'; };

const rows = plugins.map(x => {
  const st = stats[x.id] || {};
  return {
    n: x.name, d: (x.description || '').trim(), a: x.author, r: x.repo,
    dl: st.downloads || 0,
    u: st.updated ? new Date(st.updated).toISOString().slice(0, 7) : null,
    maintained: st.updated ? (NOW - st.updated) < 365 * 24 * 3600 * 1000 : false,
    c: cat(x.name + ' ' + (x.description || '')),
  };
}).filter(x => x.dl > 0).sort((a, b) => b.dl - a.dl).slice(0, 100);

const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
const esc = s => String(s).replace(/\|/g, '\\|');

// Group by category, preserving download-rank order within each group.
const byCat = {};
for (const r of rows) { (byCat[r.c] ||= []).push(r); }
const catOrder = Object.keys(byCat).sort((a, b) => byCat[b].length - byCat[a].length);

let out = '';
for (const c of catOrder) {
  out += `\n### ${c}\n\n`;
  out += `| Plugin | Description | Downloads | Last release | Status |\n`;
  out += `|---|---|---|---|---|\n`;
  for (const r of byCat[c]) {
    const status = r.maintained ? '✅ Maintained' : '⚠️ Stale';
    out += `| [${esc(r.n)}](https://github.com/${r.r}) | ${esc(r.d)} | ${fmt(r.dl)} | ${r.u || '—'} | ${status} |\n`;
  }
}

const staleCount = rows.filter(r => !r.maintained).length;
console.log('TOTAL_ROWS=' + rows.length);
console.log('STALE_COUNT=' + staleCount);
console.log('TOTAL_REGISTRY=' + plugins.length);
console.log('---TABLES-START---');
console.log(out);
