function parseCsv(text) {
  const input = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '"') {
      if (inQuotes && input[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      lines.push(cur); cur = '';
      continue;
    } else if (ch === '\n' && !inQuotes) {
      lines.push(cur); cur = '';
      lines.push('\n');
    } else {
      cur += ch;
    }
  }
  lines.push(cur);

  // Rebuild rows from token stream
  const rows = [];
  let row = [];
  for (const token of lines) {
    if (token === '\n') { rows.push(row); row = []; }
    else row.push(token);
  }
  if (row.length > 1 || (row.length === 1 && row[0].trim() !== '')) rows.push(row);
  if (rows.length === 0) return [];

  const headers = rows[0].map((h) => h.trim());
  const data = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length === 1 && r[0].trim() === '') continue;
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = (r[idx] ?? '').trim(); });
    data.push(obj);
  }
  return data;
}

module.exports = { parseCsv };
