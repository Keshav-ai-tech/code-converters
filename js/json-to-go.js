/* ══════════════════════════════════════════════
   STATE
══════════════════════════════════════════════ */
const S = {
  mode: 'j2g',
  tags: new Set(['json']),
  omitempty: true,
  pointers: false,
  g2j: { pretty: true, compact: false, zeros: true, sample: true, indent: '2', root: '' },
  h: 400
};
const MIN_H = 200, MAX_H = 900;

/* ══════════════════════════════════════════════
   MODE SWITCH
══════════════════════════════════════════════ */
window.setMode = function(m) {
  S.mode = m;
  const j2g = m === 'j2g';
  document.getElementById('tab-j2g').classList.toggle('active', j2g);
  document.getElementById('tab-g2j').classList.toggle('active', !j2g);
  
  document.getElementById('optJ2G').style.display = j2g ? 'flex' : 'none';
  document.getElementById('optG2J').style.display = j2g ? 'none' : 'flex';
  
  document.getElementById('inputLabel').innerHTML  = j2g ? '📥 JSON Input' : '📥 Go Struct Input';
  document.getElementById('outputLabel').innerHTML = j2g ? '☕ Go Struct Output' : '☕ JSON Output';
  
  document.getElementById('inBadge').textContent = j2g ? 'JSON' : 'Go';
  document.getElementById('inBadge').className = 'lang-badge ' + (j2g ? 'badge-json' : 'badge-go');
  
  document.getElementById('outBadge').textContent = j2g ? 'Go' : 'JSON';
  document.getElementById('outBadge').className = 'lang-badge ' + (j2g ? 'badge-go' : 'badge-json');
  
  document.getElementById('convertLabel').textContent = j2g ? 'Convert to Go Struct' : 'Convert to JSON';
  document.getElementById('fmtBtnText').textContent = j2g ? 'Format JSON' : 'Format Go';
  
  document.getElementById('inputArea').placeholder = j2g
    ? 'Paste your JSON here...\n\nExample:\n{\n  "name": "Alice",\n  "age": 30\n}'
    : 'Paste your Go struct(s) here...\n\nExample:\ntype User struct {\n\tName string `json:"name"`\n\tAge  int64  `json:"age"`\n}';
  document.getElementById('outputArea').innerHTML = j2g ? '<span class="output-placeholder">// Go struct will appear here...</span>' : '<span class="output-placeholder">// JSON will appear here...</span>';
  
  clearAll();
}

/* ══════════════════════════════════════════════
   OPTIONS
══════════════════════════════════════════════ */
window.toggleTag = function(btn) {
  const t = btn.dataset.tag;
  if (S.tags.has(t)) { if (S.tags.size === 1) return; S.tags.delete(t); btn.classList.remove('active'); }
  else { S.tags.add(t); btn.classList.add('active'); }
  autoConvert();
}
window.toggleOpt = function(opt, btn) { S[opt] = !S[opt]; btn.classList.toggle('active', S[opt]); autoConvert(); }
window.toggleG2JOpt = function(opt, btn) {
  if (opt === 'compact') {
    S.g2j.pretty = false; S.g2j.compact = true;
    document.getElementById('optPretty').classList.remove('active');
    document.getElementById('optCompact').classList.add('active');
  } else if (opt === 'pretty') {
    S.g2j.pretty = true; S.g2j.compact = false;
    document.getElementById('optPretty').classList.add('active');
    document.getElementById('optCompact').classList.remove('active');
  } else {
    S.g2j[opt] = !S.g2j[opt];
    btn.classList.toggle('active', S.g2j[opt]);
  }
  autoConvert();
}

/* ══════════════════════════════════════════════
   RESIZE
══════════════════════════════════════════════ */
window.resizeEditors = function(dir) {
  S.h = Math.max(MIN_H, Math.min(MAX_H, S.h + (dir === 'increase' ? 50 : -50)));
  document.getElementById('editorBodyL').style.height  = S.h + 'px';
  document.getElementById('editorBodyR').style.height = S.h + 'px';
  document.getElementById('sizeLabel').textContent   = S.h + 'px';
  updateLN('input'); updateLN('output');
}

/* ══════════════════════════════════════════════
   LINE NUMBERS
══════════════════════════════════════════════ */
function updateLN(side) {
  const idEl = side === 'input' ? 'inputArea' : 'outputArea';
  const ta = document.getElementById(idEl);
  const ln = document.getElementById(side === 'input' ? 'inputLineNums' : 'outputLineNums');
  
  let val = '';
  if (idEl === 'inputArea') {
    val = ta.value || '';
  } else {
    val = ta.innerText || ta.textContent || '';
  }
  
  const n  = val.split('\n').length;
  let h = ''; for (let i = 1; i <= n; i++) h += `<span>${i}</span>`;
  ln.innerHTML = h; ln.scrollTop = ta.scrollTop;
}
window.syncLN = function(side) {
  const ta = document.getElementById(side === 'input' ? 'inputArea' : 'outputArea');
  document.getElementById(side === 'input' ? 'inputLineNums' : 'outputLineNums').scrollTop = ta.scrollTop;
}
function initScrollSync() {
  const inA = document.getElementById('inputArea');
  const inL = document.getElementById('inputLineNums');
  inA.addEventListener('scroll', () => { inL.scrollTop = inA.scrollTop; });

  const outA = document.getElementById('outputArea');
  const outL = document.getElementById('outputLineNums');
  outA.addEventListener('scroll', () => { outL.scrollTop = outA.scrollTop; });
}

/* ══════════════════════════════════════════════
   INPUT EVENTS
══════════════════════════════════════════════ */
window.onInput = function() {
  const v = document.getElementById('inputArea').value;
  document.getElementById('inputLines').textContent = `${(v||'').split('\n').length} lines`;
  document.getElementById('inputChars').textContent = `${v.length} chars`;
  updateLN('input');
  if (S.mode === 'g2j') updateRootOptions(v);
  autoConvert();
}
window.handleTab = function(e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd;
    ta.value = ta.value.substring(0, s) + '\t' + ta.value.substring(en);
    ta.selectionStart = ta.selectionEnd = s + 1; onInput();
  }
}

/* Populate root struct dropdown */
function updateRootOptions(raw) {
  const sel = document.getElementById('g2jRoot');
  const prev = sel.value;
  const names = [];
  const rx = /type\s+(\w+)\s+struct/g; let m;
  while ((m = rx.exec(raw)) !== null) names.push(m[1]);
  sel.innerHTML = '<option value="">Auto (first)</option>';
  names.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; sel.appendChild(o); });
  if (names.includes(prev)) sel.value = prev;
  S.g2j.root = sel.value;
}

/* ══════════════════════════════════════════════
   AUTO CONVERT
══════════════════════════════════════════════ */
let _dbt;
window.autoConvert = function() { clearTimeout(_dbt); _dbt = setTimeout(doConvert, 300); }
window.convertNow = function()  { doConvert(); }

function highlightJson(json) {
  return json
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function(m) {
      let cls = 'nn'; // number/bool/null
      if (/^"/.test(m)) {
        if (/:$/.test(m)) cls = 'nb'; // key
        else               cls = 'nv'; // string value
      } else if (/true|false/.test(m)) {
        cls = 'kw';
      } else if (/null/.test(m)) {
        cls = 'cm';
      }
      return '<span class="' + cls + '">' + m + '</span>';
    });
}

function highlightGo(code) {
  let s = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  ['package', 'import', 'type', 'struct', 'interface', 'map', 'func', 'return']
    .forEach(k => { s = s.replace(new RegExp('\\b(' + k + ')\\b', 'g'), '<span class="kw">$1</span>'); });
  ['string', 'int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'byte', 'rune', 'float32', 'float64', 'complex64', 'complex128', 'bool', 'any']
    .forEach(k => { s = s.replace(new RegExp('\\b(' + k + ')\\b', 'g'), '<span class="ty">$1</span>'); });
  s = s.replace(/(`[^`]*`)/g, '<span class="st">$1</span>');
  s = s.replace(/(\/\/[^\n]*)/g, '<span class="cm">$1</span>');
  return s;
}

function setInS(state, msg) {
  document.getElementById('inputDot').className = 's-dot' + (state ? ' ' + state : '');
  const t = document.getElementById('inputStatusTxt');
  t.className = 's-txt' + (state ? ' ' + state : '');
  t.textContent = msg || 'Waiting for input…';
}
function setOutS(state, msg) {
  document.getElementById('outputDot').className = 's-dot' + (state ? ' ' + state : '');
  const t = document.getElementById('outputStatusTxt');
  t.className = 's-txt' + (state ? ' ' + state : '');
  t.textContent = msg || 'Ready';
}
function showMsg(msg, type) {
  const el = document.getElementById('statusMessage');
  el.textContent = msg;
  el.className = 'status-message ' + (type === 'success' ? 'status-success' : 'status-error');
  if (type === 'success') setTimeout(() => { el.style.display = 'none'; }, 3500);
}

function doConvert() {
  const input = document.getElementById('inputArea').value.trim();
  const outEl = document.getElementById('outputArea');
  hideMsg();

  if (!input) {
    outEl.innerHTML = '<span class="output-placeholder">// Output will appear here after conversion…</span>';
    setInS('', 'Waiting for input…'); setOutS('', 'Ready');
    document.getElementById('outputLines').textContent = '—';
    updateLN('output'); return;
  }
  try {
    const result = S.mode === 'j2g' ? jsonToGo(input) : goToJSON(input);
    outEl.innerHTML = S.mode === 'j2g' ? highlightGo(result) : highlightJson(result);
    setInS('ok', '✓ ' + (S.mode === 'j2g' ? 'Valid JSON' : 'Parsed'));
    setOutS('ok', '✓ Generated');
    document.getElementById('outputLines').textContent = result.split('\n').length + ' lines';
    showMsg('✓ Generated ' + result.split('\n').length + ' lines', 'success');
    updateLN('output');
  } catch (e) {
    outEl.innerHTML = '<span class="output-placeholder">// Output will appear here after conversion…</span>';
    setInS('err', '✗ Error');
    setOutS('', 'Error'); document.getElementById('outputLines').textContent = '—';
    showMsg('⚠  ' + e.message, 'error');
    updateLN('output');
  }
}

/* ══════════════════════════════════════════════
   JSON → GO STRUCT
══════════════════════════════════════════════ */
function toPascal(s) {
  return s.replace(/[-_\s.](.)/g, (_, c) => c.toUpperCase())
          .replace(/^(.)/, (_, c) => c.toUpperCase())
          .replace(/[^a-zA-Z0-9]/g, '') || 'Field';
}

function goType(val, key, structs) {
  if (val === null || val === undefined) return 'interface{}';
  const t = typeof val;
  if (t === 'boolean') return S.pointers ? '*bool'    : 'bool';
  if (t === 'string')  return S.pointers ? '*string'  : 'string';
  if (t === 'number')  {
    if (Number.isInteger(val)) return S.pointers ? '*int64'   : 'int64';
    return S.pointers ? '*float64' : 'float64';
  }
  if (Array.isArray(val)) {
    if (!val.length) return '[]interface{}';
    const first = val.find(v => v !== null && v !== undefined);
    if (first === undefined) return '[]interface{}';
    return '[]' + goType(first, key, structs);
  }
  if (t === 'object') {
    const nm = toPascal(key);
    buildStruct(nm, val, structs);
    return nm;
  }
  return 'interface{}';
}

function buildStruct(name, obj, structs) {
  if (structs.has(name)) return;
  // reserve the name immediately to prevent infinite loops on recursive schemas
  structs.set(name, []);
  const fields = [];
  for (const [k, v] of Object.entries(obj))
    fields.push({ n: toPascal(k), t: goType(v, k, structs), k });
  structs.set(name, fields);
}

function mkTag(key) {
  const sfx = S.omitempty ? ',omitempty' : '';
  const parts = []; for (const t of S.tags) parts.push(`${t}:"${key}${sfx}"`);
  return parts.length ? ' `' + parts.join(' ') + '`' : '';
}

function jsonToGo(raw) {
  const parsed = JSON.parse(raw); // throws on invalid JSON
  const rootName = (document.getElementById('structName').value.trim() || 'Root');
  const structs = new Map();
  let rootObj = parsed;
  if (Array.isArray(parsed)) {
    if (!parsed.length) return `// Empty array\ntype ${rootName} []interface{}`;
    rootObj = parsed[0];
    if (typeof rootObj !== 'object' || rootObj === null)
      return `type ${rootName} []${goType(rootObj, rootName, new Map())}`;
  }
  if (typeof rootObj !== 'object' || rootObj === null)
    throw new Error('Root JSON must be an object or an array of objects.');
  buildStruct(rootName, rootObj, structs);

  // Output: root first, then nested structs
  const root   = structs.get(rootName);
  const others = [...structs.entries()].filter(([n]) => n !== rootName);
  const ordered = [[rootName, root], ...others];

  let out = '';
  for (const [name, fields] of ordered) {
    if (!fields.length) continue;
    out += `type ${name} struct {\n`;
    const mN = Math.max(...fields.map(f => f.n.length));
    const mT = Math.max(...fields.map(f => f.t.length));
    for (const f of fields)
      out += `\t${f.n.padEnd(mN + 1)} ${f.t.padEnd(mT + 1).trimEnd()}${mkTag(f.k)}\n`;
    out += '}\n\n';
  }
  return out.trimEnd();
}

/* ══════════════════════════════════════════════
   GO STRUCT → JSON  (robust parser)
══════════════════════════════════════════════ */

/* Parse all struct definitions from raw Go source */
function parseStructs(raw) {
  const structs = {}; // name → [{name, type, jsonKey}]

  // Tokenise: find every `type XYZ struct { ... }` block
  // We walk character by character to handle nested braces correctly
  let i = 0;
  while (i < raw.length) {
    // Look for `type`
    const typeMatch = raw.slice(i).match(/^type\s+(\w+)\s+struct\s*\{/);
    if (!typeMatch) { i++; continue; }
    const structName = typeMatch[1];
    i += typeMatch[0].length;

    // Collect body until matching closing brace
    let depth = 1, body = '';
    while (i < raw.length && depth > 0) {
      if (raw[i] === '{') depth++;
      else if (raw[i] === '}') { depth--; if (depth === 0) { i++; break; } }
      body += raw[i++];
    }
    structs[structName] = parseStructBody(body);
  }
  return structs;
}

function parseStructBody(body) {
  const fields = [];
  for (let line of body.split('\n')) {
    line = line.trim();
    if (!line || line.startsWith('//') || line.startsWith('/*')) continue;

    // Handle embedded / anonymous struct fields (skip for now)
    // Match: FieldName  TypeExpression  `tags`
    // TypeExpression can be: string, *string, int64, []int64, []SubStruct,
    //   map[string]interface{}, *SubStruct, time.Time, etc.
    const m = line.match(/^(\w+)\s+([\w\[\]\{\}\*\.,\s]+?)\s*(?:`([^`]*)`)?$/);
    if (!m) continue;

    const fieldName = m[1];
    const rawType   = m[2].trim();
    const tagStr    = m[3] || '';

    // Derive JSON key from tag, or camelCase field name
    const jsonTagMatch = tagStr.match(/json:"([^"]+)"/);
    let jsonKey = null;
    if (jsonTagMatch) {
      const parts = jsonTagMatch[1].split(',');
      if (parts[0] === '-') continue; // json:"-" means omit
      jsonKey = parts[0] || null;
    }
    if (!jsonKey) jsonKey = fieldName.charAt(0).toLowerCase() + fieldName.slice(1);

    fields.push({ name: fieldName, type: rawType, jsonKey });
  }
  return fields;
}

/* Sample data generators */
const SAMPLE_MAP = {
  name: 'Alice Johnson',   fullname: 'Alice Johnson', first_name: 'Alice', last_name: 'Johnson',
  firstname: 'Alice',      lastname: 'Johnson',        username: 'alice_j',
  email: 'alice@example.com', phone: '+1-555-0100',   mobile: '+1-555-0101',
  url: 'https://example.com', website: 'https://example.com', link: 'https://example.com',
  address: '123 Main Street', street: '123 Main St',  city: 'San Francisco',
  state: 'CA',             country: 'US',              zip: '94102', zipcode: '94102', postal_code: '94102',
  title: 'Software Engineer', role: 'admin',           status: 'active', type: 'user',
  description: 'A sample description text.', bio: 'Software engineer at Acme Corp.',
  message: 'Hello, world!', content: 'Sample content here.',
  id: 1, user_id: 42, order_id: 1001, product_id: 99,
  age: 30, count: 10, total: 100, score: 98, quantity: 5, price: 29.99, amount: 150.00,
  lat: 37.7749, lng: -122.4194, latitude: 37.7749, longitude: -122.4194,
  created_at: '2024-01-15T10:30:00Z', updated_at: '2024-06-20T14:22:00Z',
  date: '2024-01-15', time: '10:30:00', timestamp: 1705311000,
  token: 'eyJhbGciOiJIUzI1NiJ9.sample', api_key: 'sk-abc123def456',
  is_active: true, is_admin: false, is_verified: true, active: true, enabled: true,
  tags: ['golang', 'backend', 'api'], items: ['item1', 'item2'],
  color: '#2563eb', image: 'https://example.com/avatar.png', avatar: 'https://example.com/avatar.png',
  version: '1.0.0', language: 'en', locale: 'en-US', timezone: 'America/Los_Angeles',
};

function sampleVal(jsonKey, goType) {
  const key = jsonKey.toLowerCase().replace(/-/g, '_');
  if (SAMPLE_MAP[key] !== undefined) return SAMPLE_MAP[key];
  // fallback by type
  return zeroValByType(goType);
}

function zeroValByType(t) {
  const bare = t.replace(/^\*/, '').trim();
  if (bare === 'string' || bare === 'time.Time') return '';
  if (bare === 'bool')   return false;
  if (/^u?int|^byte$|^rune$/.test(bare)) return 0;
  if (/^float/.test(bare)) return 0.0;
  if (bare === 'interface{}' || bare === 'any') return null;
  return null;
}

function goToJSON(raw) {
  if (!raw.trim()) throw new Error('Input is empty.');

  const structs = parseStructs(raw);
  const names = Object.keys(structs);

  if (!names.length) {
    // Try anonymous struct
    const anonMatch = raw.match(/struct\s*\{([\s\S]*?)\}/);
    if (anonMatch) structs['Root'] = parseStructBody(anonMatch[1]);
    else throw new Error('No Go struct found. Expected: type Name struct { ... }');
  }

  // Determine root struct
  const sel = document.getElementById('g2jRoot').value.trim();
  const rootName = (sel && structs[sel]) ? sel : Object.keys(structs)[0];
  if (!structs[rootName]) throw new Error(`Struct "${rootName}" not found.`);

  const useSample = S.g2j.sample;
  const useZeros  = S.g2j.zeros;

  function resolveType(goType, jsonKey) {
    const bare = goType.replace(/^\*/, '').trim();

    // Named struct
    if (structs[bare]) return resolveStruct(bare);

    // Slice
    if (bare.startsWith('[]')) {
      const inner = bare.slice(2).replace(/^\*/, '').trim();
      if (structs[inner]) return [resolveStruct(inner)];
      // primitive slice
      const sample = useSample ? sampleValForSlice(inner) : zeroValByType(inner);
      return sample !== null ? [sample] : [];
    }

    // Map
    if (bare.startsWith('map[')) return {};

    // interface{} / any
    if (bare === 'interface{}' || bare === 'any') return null;

    // Primitive
    if (useSample) return sampleVal(jsonKey, goType);
    if (useZeros)  return zeroValByType(goType);
    return null;
  }

  function sampleValForSlice(inner) {
    if (inner === 'string')  return 'example';
    if (/^u?int|^byte$|^rune$/.test(inner)) return 1;
    if (/^float/.test(inner)) return 1.0;
    if (inner === 'bool') return true;
    return null;
  }

  function resolveStruct(name) {
    const fields = structs[name];
    if (!fields || !fields.length) return {};
    const obj = {};
    for (const f of fields) {
      obj[f.jsonKey] = resolveType(f.type, f.jsonKey);
    }
    return obj;
  }

  const result = resolveStruct(rootName);

  // Indentation
  const indentVal = document.getElementById('g2jIndent').value;
  const indent    = indentVal === 'tab' ? '\t' : ' '.repeat(parseInt(indentVal));

  if (S.g2j.compact) return JSON.stringify(result);
  return JSON.stringify(result, null, indent);
}

/* ══════════════════════════════════════════════
   ACTIONS
══════════════════════════════════════════════ */
window.fmtInput = function() {
  const ta = document.getElementById('inputArea');
  if (S.mode === 'j2g') {
    try { ta.value = JSON.stringify(JSON.parse(ta.value), null, 2); onInput(); showToast('✓ JSON formatted'); }
    catch { showToast('⚠  Invalid JSON — cannot format'); }
  } else {
    // Basic Go indent: normalise braces and indentation
    try {
      let src = ta.value;
      const lines = src.split('\n');
      let depth = 0, out = '';
      for (let line of lines) {
        line = line.trim();
        if (!line) { out += '\n'; continue; }
        if (line.startsWith('}')) depth = Math.max(0, depth - 1);
        out += '\t'.repeat(depth) + line + '\n';
        if (line.endsWith('{')) depth++;
      }
      ta.value = out.trimEnd();
      onInput(); showToast('✓ Go code formatted');
    } catch { showToast('⚠  Could not format Go code'); }
  }
}

window.clearInput = function() { document.getElementById('inputArea').value = ''; onInput(); }
window.clearAll = function() {
  document.getElementById('inputArea').value  = '';
  document.getElementById('outputArea').innerHTML = '<span class="output-placeholder">// Output will appear here after conversion…</span>';
  hideMsg();
  setInS('', 'Waiting for input…'); setOutS('', 'Ready');
  document.getElementById('outputLines').textContent = '—'; document.getElementById('inputLines').textContent = '0 lines'; document.getElementById('inputChars').textContent = '0 chars';
  document.getElementById('g2jRoot').innerHTML = '<option value="">Auto (first)</option>';
  updateLN('input'); updateLN('output');
}
window.copyOutput = async function() {
  const v = document.getElementById('outputArea').innerText || document.getElementById('outputArea').textContent;
  if (!v || v.includes('appear here')) { showToast('Nothing to copy', 'error'); return; }
  try { await navigator.clipboard.writeText(v); showToast('✓ Copied to clipboard!', 'success'); }
  catch { showToast('⚠  Copy failed', 'error'); }
}
window.downloadOutput = function() {
  const v = document.getElementById('outputArea').innerText || document.getElementById('outputArea').textContent;
  if (!v || v.includes('appear here')) { showToast('Nothing to download', 'error'); return; }
  const ext  = S.mode === 'j2g' ? '.go' : '.json';
  const name = (S.mode === 'j2g' ? (document.getElementById('structName').value.trim() || 'output') : 'output').toLowerCase();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([v], { type: 'text/plain' }));
  a.download = name + ext; a.click(); URL.revokeObjectURL(a.href);
  showToast('✓ Downloaded ' + name + ext, 'success');
}

window.loadSample = function() {
  if (S.mode === 'j2g') {
    document.getElementById('inputArea').value = JSON.stringify({
      id: 1, name: "Alice Johnson", email: "alice@example.com", age: 30,
      is_active: true, score: 98.6,
      address: { street: "123 Main St", city: "San Francisco", zip: "94102", country: "US" },
      tags: ["golang", "backend", "api"],
      metadata: null
    }, null, 2);
  } else {
    document.getElementById('inputArea').value =
`type User struct {
\tID        int64       \`json:"id"\`
\tName      string      \`json:"name"\`
\tEmail     string      \`json:"email"\`
\tAge       int64       \`json:"age"\`
\tIsActive  bool        \`json:"is_active"\`
\tScore     float64     \`json:"score"\`
\tAddress   Address     \`json:"address"\`
\tTags      []string    \`json:"tags"\`
\tMetadata  interface{} \`json:"metadata"\`
}

type Address struct {
\tStreet  string \`json:"street"\`
\tCity    string \`json:"city"\`
\tZip     string \`json:"zip"\`
\tCountry string \`json:"country"\`
}`;
  }
  onInput();
  doConvert();
}

/* ══════════════════════════════════════════════
   TOAST / FAQ
══════════════════════════════════════════════ */
let _tt;
window.showToast = function(msg, type) {
  const t = document.getElementById('notif');
  t.textContent = msg; 
  t.className = 'notif show' + (type ? ' ' + type : '');
  clearTimeout(_tt); _tt = setTimeout(() => t.className='notif', 2400);
}

function hideMsg() {
  document.getElementById('statusMessage').style.display = 'none';
}

window.toggleFAQ = function(btn) {
  const item = btn.closest('.faq-item');
  const open = item.classList.contains('active');
  document.querySelectorAll('.faq-item.active').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.faq-answer.active').forEach(a => a.classList.remove('active'));
  document.querySelectorAll('.faq-question.active').forEach(b => b.classList.remove('active'));
  
  if (!open) { 
      item.classList.add('active'); 
      const answer = item.querySelector('.faq-answer');
      if(answer) answer.classList.add('active');
      btn.classList.add('active');
  }
}

/* ══════════════════════════════════════════════
   INIT
══════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('editorBodyL').style.height  = S.h + 'px';
  document.getElementById('editorBodyR').style.height = S.h + 'px';
  document.getElementById('inputArea').placeholder  = 'Paste your JSON here...\n\nExample:\n{\n  "name": "Alice",\n  "age": 30\n}';
  document.getElementById('outputArea').innerHTML = '<span class="output-placeholder">// Go struct will appear here...</span>';
  updateLN('input'); updateLN('output');
  initScrollSync();
});
