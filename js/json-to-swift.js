// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
let editorH = 400;
const MIN_H = 150, MAX_H = 900;
let mode = 'j2s'; // 'j2s' | 's2j'

const leftTA  = () => document.getElementById('leftTA');
const rightTA = () => document.getElementById('rightTA');

// ─────────────────────────────────────────────
// RESIZE (both panels in sync)
// ─────────────────────────────────────────────
window.resizeEditors = function(delta) {
  editorH = Math.min(MAX_H, Math.max(MIN_H, editorH + delta));
  document.getElementById('editorBodyL').style.height = editorH + 'px';
  document.getElementById('editorBodyR').style.height = editorH + 'px';
  document.getElementById('sizeL').textContent = editorH + 'px';
  document.getElementById('sizeR').textContent = editorH + 'px';
  updateLN('leftTA','leftLN');
  updateLN('rightTA','rightLN');
}

// ─────────────────────────────────────────────
// LINE NUMBERS
// ─────────────────────────────────────────────
function updateLN(taId, lnId) {
  const ta = document.getElementById(taId);
  const ln = document.getElementById(lnId);
  const val = ta.value || ta.innerText || ta.textContent || '';
  const n = val.split('\n').length;
  ln.textContent = Array.from({length: n}, (_, i) => i + 1).join('\n');
}

window.syncScroll = function(side) {
    if(side === 'left') {
        document.getElementById('leftLN').scrollTop = document.getElementById('leftTA').scrollTop;
    } else {
        document.getElementById('rightLN').scrollTop = document.getElementById('rightTA').scrollTop;
    }
}

function setRightOutput(text) {
  rightTA().innerHTML = highlightSwift(text);
  updateLN('rightTA','rightLN');
}

function setRightOutputJson(text) {
    rightTA().innerHTML = highlightJson(text);
    updateLN('rightTA','rightLN');
}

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

function highlightSwift(code) {
  let s = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  ['import', 'struct', 'class', 'enum', 'var', 'let', 'case']
    .forEach(k => { s = s.replace(new RegExp('\\b(' + k + ')\\b', 'g'), '<span class="kw">$1</span>'); });
  ['String', 'Int', 'Double', 'Bool', 'Date', 'URL', 'Data', 'Any', 'Codable', 'CodingKey']
    .forEach(k => { s = s.replace(new RegExp('\\b(' + k + ')\\b', 'g'), '<span class="ty">$1</span>'); });
  s = s.replace(/("[^"]*")/g, '<span class="st">$1</span>');
  s = s.replace(/(\/\/[^\n]*)/g, '<span class="cm">$1</span>');
  return s;
}

// ─────────────────────────────────────────────
// LEFT INPUT FEEDBACK
// ─────────────────────────────────────────────
window.onLeftInput = function() {
  const val = leftTA().value;
  document.getElementById('linfo').textContent = val.length + ' chars · ' + val.split('\n').length + ' lines';
  updateLN('leftTA','leftLN');
  if (mode === 'j2s') {
    if (!val.trim()) { setDot('l','grey','Ready'); return; }
    try { JSON.parse(val); setDot('l','green','Valid JSON'); }
    catch { setDot('l','red','Invalid JSON'); }
  } else {
    setDot('l', val.trim() ? 'orange' : 'grey', val.trim() ? 'Swift detected' : 'Ready');
  }
}

window.handleLeftTab = function(e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd;
    ta.value = ta.value.substring(0, s) + '\t' + ta.value.substring(en);
    ta.selectionStart = ta.selectionEnd = s + 1; onLeftInput();
  }
}

function setDot(side, color, msg) {
  const map = { green:'ok', red:'err', orange:'ok', grey:'' };
  document.getElementById(side+'dot').className = 's-dot ' + map[color];
  document.getElementById(side+'status').className = 's-txt ' + map[color];
  document.getElementById(side+'status').textContent = msg;
}

// ─────────────────────────────────────────────
// MODE SWITCH
// ─────────────────────────────────────────────
window.setMode = function(m) {
  mode = m;
  const j2s = m === 'j2s';
  document.getElementById('tabJ2S').classList.toggle('active', j2s);
  document.getElementById('tabS2J').classList.toggle('active', !j2s);
  document.getElementById('optionsBarJ2S').style.display = j2s ? 'flex' : 'none';
  document.getElementById('optionsBarS2J').style.display = j2s ? 'none' : 'flex';

  document.getElementById('leftPill').textContent  = j2s ? 'JSON' : 'Swift';
  document.getElementById('leftPill').className    = 'lang-badge ' + (j2s ? 'badge-json' : 'badge-swift');
  document.getElementById('leftTitle').innerHTML = j2s ? '📥 JSON Input' : '📥 Swift Input';

  document.getElementById('rightPill').textContent = j2s ? 'Swift' : 'JSON';
  document.getElementById('rightPill').className   = 'lang-badge ' + (j2s ? 'badge-swift' : 'badge-json');
  document.getElementById('rightTitle').innerHTML = j2s ? '☕ Swift Model Output' : '☕ JSON Output';

  leftTA().placeholder  = j2s
    ? 'Paste your JSON here...'
    : 'Paste your Swift struct or class here...';
  rightTA().innerHTML = j2s ? '<span class="output-placeholder">// Swift model will appear here...</span>' : '<span class="output-placeholder">// JSON output will appear here...</span>';
  document.getElementById('convertBtn').innerHTML = j2s ? '<i class="ph ph-arrows-clock-wise"></i> Convert to Swift' : '<i class="ph ph-arrows-clock-wise"></i> Convert to JSON';

  clearAll(false);
}

// ─────────────────────────────────────────────
// TOGGLE OPTIONS
// ─────────────────────────────────────────────
document.getElementById('useClass').addEventListener('change', e => {
  document.getElementById('typeLabel').textContent = e.target.checked ? 'class' : 'struct';
});

// ─────────────────────────────────────────────
// SAMPLE DATA
// ─────────────────────────────────────────────
const SAMPLE_JSON = `{
  "id": 1,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "age": 28,
  "is_premium": true,
  "score": 98.5,
  "tags": ["swift", "ios", "developer"],
  "address": {
    "street": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "zip": "94107",
    "coordinates": {
      "lat": 37.7749,
      "lng": -122.4194
    }
  },
  "posts": [
    {
      "id": 101,
      "title": "Getting Started with SwiftUI",
      "published": true,
      "likes": 42
    }
  ],
  "metadata": null
}`;

const SAMPLE_SWIFT = `import Foundation

struct User: Codable {
    var id: Int
    var firstName: String
    var lastName: String
    var email: String
    var age: Int
    var isPremium: Bool
    var score: Double
    var tags: [String]
    var profileImageURL: URL?
    var createdAt: Date
    var address: Address
    var posts: [Post]
    var metadata: String?

    enum CodingKeys: String, CodingKey {
        case id
        case firstName = "first_name"
        case lastName  = "last_name"
        case email
        case age
        case isPremium = "is_premium"
        case score
        case tags
        case profileImageURL = "profile_image_url"
        case createdAt = "created_at"
        case address
        case posts
        case metadata
    }
}

struct Address: Codable {
    var street: String
    var city: String
    var state: String
    var zipCode: String
    var country: String
    var coordinates: Coordinates

    enum CodingKeys: String, CodingKey {
        case street
        case city
        case state
        case zipCode  = "zip_code"
        case country
        case coordinates
    }
}

struct Coordinates: Codable {
    var lat: Double
    var lng: Double
}

struct Post: Codable {
    var id: Int
    var title: String
    var body: String
    var published: Bool
    var likes: Int
    var tags: [String]
}`;

window.loadSample = function() {
  leftTA().value = mode === 'j2s' ? SAMPLE_JSON : SAMPLE_SWIFT;
  updateLN('leftTA','leftLN');
  onLeftInput();
}

// ─────────────────────────────────────────────
// CLEAR
// ─────────────────────────────────────────────
window.clearAll = function(doStatus = true) {
  leftTA().value = '';
  rightTA().innerHTML =  mode === 'j2s' ? '<span class="output-placeholder">// Swift model will appear here...</span>' : '<span class="output-placeholder">// JSON output will appear here...</span>';
  updateLN('leftTA','leftLN');
  updateLN('rightTA','rightLN');
  document.getElementById('linfo').textContent = '0 chars · 0 lines';
  document.getElementById('rinfo').textContent = '—';
  setDot('l','grey','Ready');
  setDot('r','grey','Waiting');
  if (doStatus) showStatus('');
}

// ─────────────────────────────────────────────
// STATUS / TOAST
// ─────────────────────────────────────────────
function showStatus(msg, type) {
  const el = document.getElementById('statusMsg');
  if (!msg) { el.style.display = 'none'; return; }
  el.className = 'status-message ' + (type === 'success' ? 'status-success' : 'status-error');
  el.textContent = msg;
  el.style.display = 'flex';
  if (type === 'success') setTimeout(() => { el.style.display = 'none'; }, 4000);
}

window.showToast = function(msg, type) {
  const t = document.getElementById('notif');
  t.textContent = msg;
  t.className = 'notif show' + (type ? ' ' + type : '');
  setTimeout(() => t.className = 'notif', 2600);
}

// ─────────────────────────────────────────────
// COPY / DOWNLOAD
// ─────────────────────────────────────────────
window.copyOutput = async function() {
  const text = rightTA().innerText || rightTA().textContent;
  if (!text.trim() || text.includes('appear here...')) { showToast('Nothing to copy yet!', 'error'); return; }
  try {
      await navigator.clipboard.writeText(text);
      showToast('✓ Copied to clipboard!', 'success');
  } catch (err) {
      showToast('⚠ Copy failed', 'error');
  }
}

window.downloadOutput = function() {
  const text = rightTA().innerText || rightTA().textContent;
  if (!text.trim() || text.includes('appear here...')) { showToast('Generate output first!', 'error'); return; }
  const ext  = mode === 'j2s' ? '.swift' : '.json';
  const base = mode === 'j2s'
    ? (document.getElementById('rootName')?.value.trim() || 'Model')
    : 'output';
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = base + ext;
  a.click();
  showToast('✓ Downloaded ' + base + ext, 'success');
}

// ─────────────────────────────────────────────
// FAQ
// ─────────────────────────────────────────────
window.toggleFAQ = function(btn) {
  const item = btn.closest('.faq-item');
  const wasOpen = item.classList.contains('active');
  document.querySelectorAll('.faq-item.active').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.faq-answer.active').forEach(i => i.classList.remove('active'));
  document.querySelectorAll('.faq-question.active').forEach(i => i.classList.remove('active'));
  
  if (!wasOpen) {
      item.classList.add('active');
      btn.classList.add('active');
      const ans = item.querySelector('.faq-answer');
      if(ans) ans.classList.add('active');
  }
}

// ─────────────────────────────────────────────
// DISPATCH
// ─────────────────────────────────────────────
window.runConvert = function() {
  mode === 'j2s' ? convertJ2S() : convertS2J();
}

// ═════════════════════════════════════════════
// JSON → SWIFT
// ═════════════════════════════════════════════
function convertJ2S() {
  const raw = leftTA().value.trim();
  if (!raw) { showStatus('⚠ Please paste some JSON first.', 'error'); return; }

  let parsed;
  try { parsed = JSON.parse(raw); }
  catch(e) { showStatus('❌ Invalid JSON: ' + e.message, 'error'); setDot('l','red','Invalid JSON'); return; }

  const opts = {
    useClass:    document.getElementById('useClass').checked,
    codable:     document.getElementById('useCodable').checked,
    codingKeys:  document.getElementById('useCodingKeys').checked,
    optional:    document.getElementById('optionals').checked,
    rootName:    document.getElementById('rootName').value.trim() || 'RootModel'
  };

  const collector = [];
  buildSwift(Array.isArray(parsed) ? (parsed[0] || {}) : parsed, opts.rootName, opts, collector);

  const code = collector.join('\n\n');
  setRightOutput(code);
  setDot('r','green','Generated');
  document.getElementById('rinfo').textContent = collector.length + ' model' + (collector.length !== 1 ? 's' : '');
  showStatus('✅ Generated ' + collector.length + ' Swift model' + (collector.length !== 1 ? 's' : '') + ' successfully!', 'success');
}

function buildSwift(obj, name, opts, out) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
  const kw = opts.useClass ? 'class' : 'struct';
  const pr = opts.codable ? ': Codable' : '';
  const lines = [];

  lines.push(`${kw} ${cap(name)}${pr} {`);

  const keys = Object.keys(obj);
  for (const k of keys) {
    const swName = camel(k);
    const type   = resolveType(obj[k], k, opts, out);
    const q      = opts.optional ? '?' : '';
    lines.push(`    var ${swName}: ${type}${q}`);
  }

  if (opts.codingKeys && keys.length) {
    lines.push('');
    lines.push('    enum CodingKeys: String, CodingKey {');
    for (const k of keys) {
      const swName = camel(k);
      lines.push(swName !== k ? `        case ${swName} = "${k}"` : `        case ${swName}`);
    }
    lines.push('    }');
  }

  lines.push('}');
  out.push(lines.join('\n'));
}

function resolveType(val, key, opts, out) {
  if (val === null) return 'String?';
  switch (typeof val) {
    case 'string':  return 'String';
    case 'boolean': return 'Bool';
    case 'number':  return Number.isInteger(val) ? 'Int' : 'Double';
    case 'object':
      if (Array.isArray(val)) {
        if (!val.length) return '[Any]';
        const first = val[0];
        if (first && typeof first === 'object' && !Array.isArray(first)) {
          const inner = cap(camel(key)) + 'Item';
          buildSwift(first, inner, opts, out);
          return '[' + inner + ']';
        }
        return '[' + resolveType(first, key, opts, out) + ']';
      } else {
        const inner = cap(camel(key));
        buildSwift(val, inner, opts, out);
        return inner;
      }
    default: return 'Any';
  }
}

function camel(s) { return s.replace(/[_\-\s]+(.)/g, (_, c) => c.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase()); }
function cap(s)   { return s.charAt(0).toUpperCase() + s.slice(1); }

// ═════════════════════════════════════════════
// SWIFT MODEL → JSON  (fully rewritten)
// ═════════════════════════════════════════════
function convertS2J() {
  const raw = leftTA().value.trim();
  if (!raw) { showStatus('⚠ Please paste a Swift struct or class definition first.', 'error'); return; }

  try {
    const models = parseSwiftModels(raw);
    if (!models.length) { showStatus('❌ No Swift struct or class definitions found.', 'error'); return; }

    const opts = {
      indent:         document.getElementById('s2jIndent').value,
      useCodingKeys:  document.getElementById('s2jUseCodingKeys').checked,
      nullOptionals:  document.getElementById('s2jNullOptionals').checked,
      realistic:      document.getElementById('s2jRealistic').checked,
      wrapArray:      document.getElementById('s2jArray').checked,
    };

    // Build model map: name → { name, props, codingKeys }
    const map = {};
    models.forEach(m => { map[m.name] = m; });

    const root = models[0];
    let result = modelToJSONObj(root, map, opts, 0);
    if (opts.wrapArray) result = [result, { ...result }];

    const indentVal = opts.indent === 'tab' ? '\t' : parseInt(opts.indent, 10);
    const json = JSON.stringify(result, null, indentVal);

    setRightOutputJson(json);
    setDot('r','green','Generated');
    document.getElementById('rinfo').textContent = models.length + ' model' + (models.length !== 1 ? 's' : '') + ' parsed';
    showStatus('✅ Generated JSON from ' + models.length + ' Swift model' + (models.length !== 1 ? 's' : '') + '!', 'success');
  } catch(e) {
    showStatus('❌ Error: ' + e.message, 'error');
    console.error(e);
  }
}

// ── Parse all struct/class blocks ──
function parseSwiftModels(code) {
  // Strip single-line and block comments
  let clean = code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');

  const models = [];
  const re = /\b(?:struct|class)\s+(\w+)\s*(?::[^{]*)?\{/g;
  let m;
  while ((m = re.exec(clean)) !== null) {
    const name  = m[1];
    // Skip CodingKeys enum which is usually a nested inner type
    if (name === 'CodingKeys') continue;
    const start = m.index + m[0].length;
    // find matching }
    let depth = 1, i = start;
    while (i < clean.length && depth > 0) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') depth--;
      i++;
    }
    const body       = clean.slice(start, i - 1);
    const props      = parseSwiftProps(body);
    const codingKeys = parseCodingKeysEnum(body);
    models.push({ name, props, codingKeys });
  }
  return models;
}

// ── Parse var/let declarations ──
function parseSwiftProps(body) {
  const props = [];
  // Match: var/let name: Type (with optional ?, default value, computed props excluded)
  // Exclude computed property bodies { get { ... } }
  const re = /\b(?:var|let)\s+(\w+)\s*:\s*([^=\n{]+)/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const propName = m[1].trim();
    if (propName === '_') continue;
    let rawType = m[2].trim().replace(/,\s*$/, '').trim();
    props.push({ name: propName, type: rawType });
  }
  return props;
}

// ── Parse CodingKeys enum → map swiftName → jsonKey ──
function parseCodingKeysEnum(body) {
  const map = {};
  // find enum CodingKeys ... { ... }
  const enumRe = /\benum\s+CodingKeys\s*[^{]*\{([^}]*)\}/s;
  const enumMatch = body.match(enumRe);
  if (!enumMatch) return map;

  const enumBody = enumMatch[1];
  // case swiftName = "jsonKey"  OR  case swiftName
  const caseRe = /\bcase\s+(\w+)(?:\s*=\s*"([^"]+)")?/g;
  let cm;
  while ((cm = caseRe.exec(enumBody)) !== null) {
    const swiftName = cm[1];
    const jsonKey   = cm[2] || swiftName;
    map[swiftName]  = jsonKey;
  }
  return map;
}

// ── Build JSON object from model ──
function modelToJSONObj(model, map, opts, depth) {
  if (depth > 8) return {};
  const obj = {};

  for (const prop of model.props) {
    // Determine the JSON key
    let jsonKey = prop.name;
    if (opts.useCodingKeys && model.codingKeys && model.codingKeys[prop.name]) {
      jsonKey = model.codingKeys[prop.name];
    }
    obj[jsonKey] = typeToSampleValue(prop.type, prop.name, map, opts, depth);
  }
  return obj;
}

// ── Map a Swift type string to a sample JSON value ──
function typeToSampleValue(rawType, propName, map, opts, depth) {
  const t    = rawType.trim();
  const isOpt = t.endsWith('?');
  const base = isOpt ? t.slice(0, -1).trim() : t;

  // If optional and user wants nulls
  if (isOpt && opts.nullOptionals) return null;

  // Array  [T]
  const arrMatch = base.match(/^\[(.+)\]$/);
  if (arrMatch) {
    const inner = arrMatch[1].trim();
    const val   = typeToSampleValue(inner, propName, map, opts, depth);
    return [val];
  }

  // Dictionary [K: V]
  const dictMatch = base.match(/^\[(\w+)\s*:\s*(.+)\]$/);
  if (dictMatch) {
    const valType = dictMatch[2].trim();
    return { key: typeToSampleValue(valType, propName, map, opts, depth) };
  }

  if (opts.realistic) {
    const n = propName.toLowerCase();
    // Name-based realistic values
    if (/\bid\b/.test(n))                              return 1;
    if (/userid|user_id/.test(n))                      return 42;
    if (/firstname|first_name/.test(n))                return 'Jane';
    if (/lastname|last_name/.test(n))                  return 'Doe';
    if (/\bname\b/.test(n))                            return 'Jane Doe';
    if (/username|user_name/.test(n))                  return 'janedoe';
    if (/email/.test(n))                               return 'jane@example.com';
    if (/phone|mobile/.test(n))                        return '+1-555-0100';
    if (/\bage\b/.test(n))                             return 28;
    if (/title/.test(n))                               return 'My Title';
    if (/\bbody\b|\bcontent\b|\bdescription\b/.test(n)) return 'Sample text content here.';
    if (/\bslug\b/.test(n))                            return 'sample-slug';
    if (/street/.test(n))                              return '123 Main St';
    if (/\bcity\b/.test(n))                            return 'San Francisco';
    if (/\bstate\b/.test(n))                           return 'CA';
    if (/zip|postal/.test(n))                          return '94107';
    if (/country/.test(n))                             return 'US';
    if (/\blat\b|latitude/.test(n))                    return 37.7749;
    if (/\blng\b|\blon\b|longitude/.test(n))           return -122.4194;
    if (/score|rating/.test(n))                        return 4.5;
    if (/price|amount|cost/.test(n))                   return 9.99;
    if (/count|total|quantity/.test(n))                return 10;
    if (/likes|views|follows/.test(n))                 return 42;
    if (/width/.test(n))                               return 1920;
    if (/height/.test(n))                              return 1080;
    if (/token|key|secret/.test(n))                    return 'abc123token';
    if (/avatar|image|photo|picture|thumbnail/.test(n)) return 'https://example.com/image.jpg';
    if (/url|link|href/.test(n))                       return 'https://example.com';
    if (/color|colour/.test(n))                        return '#FF5733';
    if (/\btype\b|\bkind\b|\bcategory\b/.test(n))      return 'default';
    if (/status/.test(n))                              return 'active';
    if (/role/.test(n))                                return 'user';
    if (/\btag/.test(n) && base === 'String')          return 'swift';
    if (/ispremium|is_premium|premium/.test(n))        return true;
    if (/\bis[A-Z]|has[A-Z]|can[A-Z]|show/.test(propName)) return true;
    if (/enabled|active|visible|published|verified/.test(n)) return true;
  }

  // Type-based fallback
  switch (base) {
    case 'String':    return opts.realistic ? 'string_value' : '';
    case 'Int': case 'Int8': case 'Int16': case 'Int32': case 'Int64':
    case 'UInt': case 'UInt8': case 'UInt16': case 'UInt32': case 'UInt64':
      return 0;
    case 'Double': case 'Float': case 'CGFloat': return 0.0;
    case 'Bool':    return false;
    case 'Date':    return '2024-01-01T00:00:00Z';
    case 'URL':     return 'https://example.com';
    case 'Data':    return '';
    case 'UUID':    return '00000000-0000-0000-0000-000000000000';
    case 'Any':     return null;
    case 'NSNumber': return 0;
    case 'NSString': return '';
  }

  // Nested model reference
  if (map[base]) return modelToJSONObj(map[base], map, opts, depth + 1);

  // Optional with no match
  if (isOpt) return null;

  return '';
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
window.addEventListener('load', () => {
  window.resizeEditors(0); // apply default height
  updateLN('leftTA','leftLN');
  updateLN('rightTA','rightLN');
  document.getElementById('leftTA').value = SAMPLE_JSON;
  updateLN('leftTA','leftLN');
  onLeftInput();
});
