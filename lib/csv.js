// Spreadsheet programs run a cell as a formula when it starts with = + - @ (and some also after a tab, a space or an invisible character,
// or when written with the full-width forms of those signs). Such a cell gets an apostrophe in front, so it shows as plain text.
// Plain numbers such as -5 or 12.5 are left alone. Characters are listed by code so the file has no invisible characters in it.
const FORMULA_SIGNS = new Set(["=", "+", "-", "@", String.fromCharCode(0xff1d), String.fromCharCode(0xff0b), String.fromCharCode(0xff0d), String.fromCharCode(0xff20)]);
const PLAIN_NUMBER = /^[-+]?\d+(\.\d+)?$/;

/** Characters a spreadsheet may ignore in front of a formula: spaces, control characters, and the invisible and non-breaking ones. */
function skippable(code) {
  return code <= 0x20 || code === 0x7f || code === 0xa0 || code === 0xad || code === 0x61c || code === 0x180e
    || (code >= 0x2000 && code <= 0x200f) || (code >= 0x2028 && code <= 0x202f) || (code >= 0x205f && code <= 0x2064) || code === 0x3000 || code === 0xfeff;
}
function firstVisible(s) {
  for (const ch of s) if (!skippable(ch.codePointAt(0))) return ch;
  return "";
}

function neutralise(v, s) {
  if (typeof v === "number" || PLAIN_NUMBER.test(s)) return s;
  const startsWithControl = s.length > 0 && s.charCodeAt(0) < 0x20 && s[0] !== " ";
  return startsWithControl || FORMULA_SIGNS.has(firstVisible(s)) ? `'${s}` : s;
}

const esc = (v) => {
  const raw = v === null || v === undefined ? "" : String(v);
  const s = neutralise(v, raw);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Rows + column definitions -> CSV text. A column may give `csv(row)` to control what is exported. */
export function toCsv(rows, columns) {
  const cols = columns.filter((c) => c.label);
  return [cols.map((c) => esc(c.label)).join(","), ...rows.map((r) => cols.map((c) => esc(c.csv ? c.csv(r) : c.value ? c.value(r) : r[c.key])).join(","))].join("\r\n");
}

export function downloadText(name, text, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob(["﻿", text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
