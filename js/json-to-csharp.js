/* ═══════════════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════════════ */
let mode = 'json2cs';
let editorH = 400;
const MIN_H = 200, MAX_H = 900;

// JSON → C# options
const j2cOpts = { nullable: true, annotations: true, dataAnnotations: true };

// C# → JSON options
const c2jOpts = { includeDefaults: true, resolveNested: true, prettyPrint: false };

/* ═══════════════════════════════════════════════════════════════
   MODE SWITCH
═══════════════════════════════════════════════════════════════ */
window.switchMode = function(m) {
  mode = m;
  const j = m === 'json2cs';

  document.getElementById('tabJ2C').classList.toggle('active', j);
  document.getElementById('tabC2J').classList.toggle('active', !j);

  document.getElementById('inBadge').textContent  = j ? 'JSON' : 'C#';
  document.getElementById('inBadge').className    = 'lang-badge ' + (j ? 'badge-json' : 'badge-cs');
  document.getElementById('inTitle').textContent  = j ? 'Input JSON' : 'Input C# Class';
  document.getElementById('outBadge').textContent = j ? 'C#' : 'JSON';
  document.getElementById('outBadge').className   = 'lang-badge ' + (j ? 'badge-cs' : 'badge-json');
  document.getElementById('outTitle').textContent = j ? 'Generated C# Classes' : 'Generated JSON';
  document.getElementById('convertLabel').textContent = j ? 'Convert to C#' : 'Generate JSON';

  document.getElementById('optJ2C').style.display = j ? 'flex' : 'none';
  document.getElementById('optC2J').style.display = j ? 'none' : 'flex';

  // Format button tooltip
  document.getElementById('fmtBtn').title = j ? 'Format / Beautify JSON' : 'Format / Indent C# (tab-indent)';

  document.getElementById('inputEditor').placeholder = j
    ? 'Paste your JSON here…'
    : 'Paste one or more C# class definitions here…\n\nExample:\npublic class User\n{\n    public int Id { get; set; }\n    public string Name { get; set; }\n}';

  clearAll();
}

/* ═══════════════════════════════════════════════════════════════
   OPTION TOGGLES
═══════════════════════════════════════════════════════════════ */
window.toggleOpt = function(key, btn) {
  j2cOpts[key] = !j2cOpts[key];
  btn.classList.toggle('active', j2cOpts[key]);
}
window.toggleCsOpt = function(key, btn) {
  c2jOpts[key] = !c2jOpts[key];
  btn.classList.toggle('active', c2jOpts[key]);
}

/* ═══════════════════════════════════════════════════════════════
   EDITOR HEIGHT
═══════════════════════════════════════════════════════════════ */
window.changeSize = function(delta) {
  editorH = Math.min(MAX_H, Math.max(MIN_H, editorH + delta));
  document.getElementById('inputBody').style.height  = editorH + 'px';
  document.getElementById('outputBody').style.height = editorH + 'px';
  document.getElementById('sizeLabel').textContent   = editorH + 'px';
}

/* ═══════════════════════════════════════════════════════════════
   LINE NUMBERS
═══════════════════════════════════════════════════════════════ */
function buildLN(n) {
  let h = '';
  for (let i = 1; i <= n; i++) h += '<span>' + i + '</span>';
  return h;
}
function syncLN() {
  const ta  = document.getElementById('inputEditor');
  const pre = document.getElementById('outputEditor');
  document.getElementById('inputLN').innerHTML  = buildLN(Math.max(1, (ta.value || '').split('\n').length));
  document.getElementById('outputLN').innerHTML = buildLN(Math.max(1, (pre.innerText || pre.textContent || '').split('\n').length));
}
function initScrollSync() {
  const ta   = document.getElementById('inputEditor');
  const inLN = document.getElementById('inputLN');
  ta.addEventListener('scroll', () => { inLN.scrollTop = ta.scrollTop; });

  const pre   = document.getElementById('outputEditor');
  const outLN = document.getElementById('outputLN');
  pre.addEventListener('scroll', () => { outLN.scrollTop = pre.scrollTop; });
}

window.onInputType = function() { syncLN(); setInS('', 'Waiting…'); }
window.handleTab = function(e) {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd;
  ta.value = ta.value.substring(0, s) + '    ' + ta.value.substring(en);
  ta.selectionStart = ta.selectionEnd = s + 4;
  syncLN();
}

/* ═══════════════════════════════════════════════════════════════
   STATUS HELPERS
═══════════════════════════════════════════════════════════════ */
function setInS(state, msg) {
  document.getElementById('inDot').className = 's-dot' + (state ? ' ' + state : '');
  const t = document.getElementById('inStatus');
  t.className = 's-txt' + (state ? ' ' + state : '');
  t.textContent = msg || 'Waiting for input…';
}
function setOutS(state, msg) {
  document.getElementById('outDot').className = 's-dot' + (state ? ' ' + state : '');
  const t = document.getElementById('outStatus');
  t.className = 's-txt' + (state ? ' ' + state : '');
  t.textContent = msg || 'Ready';
}
function showMsg(msg, type) {
  const el = document.getElementById('statusMsg');
  el.textContent = msg;
  el.className = 'status-message ' + (type === 'success' ? 'status-success' : 'status-error');
  if (type === 'success') setTimeout(() => { el.style.display = 'none'; }, 3500);
}
function hideMsg() { document.getElementById('statusMsg').style.display = 'none'; }

/* ═══════════════════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════════════════ */
let _nt;
function toast(msg, type) {
    const n = document.getElementById('notif');
    n.textContent = msg;
    n.className = 'notif show' + (type ? ' ' + type : '');
    clearTimeout(_nt);
    _nt = setTimeout(() => { n.className = 'notif'; }, 2800);
}

/* ═══════════════════════════════════════════════════════════════
   FORMAT INPUT
═══════════════════════════════════════════════════════════════ */
window.formatInput = function() {
  const ta = document.getElementById('inputEditor');
  if (mode === 'json2cs') {
    try {
      ta.value = JSON.stringify(JSON.parse(ta.value.trim()), null, 2);
      syncLN(); setInS('ok', 'Formatted ✓'); toast('✓ JSON formatted', 'success');
    } catch(e) { setInS('err', 'Invalid JSON'); toast('✗ Invalid JSON', 'error'); }
  }
  // For C# mode, just trigger line number sync (already indented by user)
  else { syncLN(); toast('Tip: Use Tab key to indent C# code'); }
}

/* ═══════════════════════════════════════════════════════════════
   CLEAR
═══════════════════════════════════════════════════════════════ */
window.clearInput = function() {
  document.getElementById('inputEditor').value = '';
  syncLN(); setInS('', '');
}
window.clearAll = function() {
  document.getElementById('inputEditor').value = '';
  document.getElementById('outputEditor').innerHTML =
    '<span class="output-placeholder">// Output will appear here after conversion…</span>';
  syncLN(); setInS('', 'Waiting for input…'); setOutS('', 'Ready'); hideMsg();
}

/* ═══════════════════════════════════════════════════════════════
   SAMPLE DATA
═══════════════════════════════════════════════════════════════ */
window.loadSample = function() {
  if (mode === 'cs2json') {
    document.getElementById('inputEditor').value =
`using System;
using System.Collections.Generic;

public class Order
{
    public int OrderId { get; set; }
    public string OrderNumber { get; set; }
    public DateTime OrderDate { get; set; }
    public bool IsPaid { get; set; }
    public decimal TotalAmount { get; set; }
    public Customer Customer { get; set; }
    public List<OrderItem> Items { get; set; }
    public ShippingAddress ShippingAddress { get; set; }
}

public class Customer
{
    public int CustomerId { get; set; }
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string Email { get; set; }
    public string Phone { get; set; }
}

public class OrderItem
{
    public int ItemId { get; set; }
    public string ProductName { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public double Discount { get; set; }
}

public class ShippingAddress
{
    public string Street { get; set; }
    public string City { get; set; }
    public string State { get; set; }
    public string ZipCode { get; set; }
    public string Country { get; set; }
}`;
  } else {
    document.getElementById('inputEditor').value = JSON.stringify({
      orderId: 1001,
      orderNumber: "ORD-2024-001",
      orderDate: "2024-03-15T10:30:00Z",
      isPaid: true,
      totalAmount: 349.97,
      customer: {
        customerId: 42,
        firstName: "Alice",
        lastName: "Johnson",
        email: "alice@example.com",
        phone: "+1-555-0100"
      },
      items: [
        { itemId: 1, productName: "Wireless Keyboard", quantity: 1, unitPrice: 129.99, discount: 0.1 },
        { itemId: 2, productName: "USB Hub",            quantity: 2, unitPrice: 49.99,  discount: 0.0 }
      ],
      shippingAddress: {
        street: "123 Main St",
        city: "San Francisco",
        state: "CA",
        zipCode: "94105",
        country: "US"
      }
    }, null, 2);
  }
  syncLN(); setInS('ok', 'Sample loaded');
}

/* ═══════════════════════════════════════════════════════════════
   COPY & DOWNLOAD
═══════════════════════════════════════════════════════════════ */
window.copyOutput = function() {
  const pre = document.getElementById('outputEditor');
  const text = (pre.innerText || pre.textContent || '').trim();
  if (!text || text.includes('appear here')) { toast('Nothing to copy yet', 'error'); return; }
  navigator.clipboard.writeText(text)
    .then(() => {
      toast('✓ Copied to clipboard!', 'success');
    })
    .catch(() => toast('Copy failed', 'error'));
}
window.downloadOutput = function() {
  const pre = document.getElementById('outputEditor');
  const text = (pre.innerText || pre.textContent || '').trim();
  if (!text || text.includes('appear here')) { toast('Nothing to download', 'error'); return; }
  const ext  = mode === 'json2cs' ? '.cs' : '.json';
  const base = mode === 'json2cs'
    ? (document.getElementById('rootClassName').value.trim() || 'Output')
    : 'output';
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = base + ext; a.click();
  toast('✓ Downloaded ' + base + ext, 'success');
}

/* ═══════════════════════════════════════════════════════════════
   DISPATCH
═══════════════════════════════════════════════════════════════ */
window.runConvert = function() {
  mode === 'json2cs' ? convertJsonToCs() : convertCsToJson();
}

/* ═══════════════════════════════════════════════════════════════
   ①  JSON → C#
═══════════════════════════════════════════════════════════════ */
function toPascal(s) {
  return s.replace(/[-_\s]+(.)/g, (_, c) => c.toUpperCase())
           .replace(/^(.)/, c => c.toUpperCase());
}

function inferType(v) {
  if (v === null) return j2cOpts.nullable ? 'object?' : 'object';
  const t = typeof v;
  if (t === 'boolean') return j2cOpts.nullable ? 'bool?' : 'bool';
  if (t === 'string') {
    if (/^\d{4}-\d{2}-\d{2}(T[\d:.Z+\-]+)?$/.test(v))
      return j2cOpts.nullable ? 'DateTime?' : 'DateTime';
    return 'string';
  }
  if (t === 'number') {
    if (Number.isInteger(v))
      return (v > 2147483647 || v < -2147483648)
        ? (j2cOpts.nullable ? 'long?' : 'long')
        : (j2cOpts.nullable ? 'int?' : 'int');
    return j2cOpts.nullable ? 'double?' : 'double';
  }
  return null;
}

function buildClass(obj, className, classes) {
  const props = [];
  for (const [key, val] of Object.entries(obj)) {
    const pn = toPascal(key);
    if (Array.isArray(val)) {
      if (val.length > 0 && val[0] !== null && typeof val[0] === 'object') {
        const child = toPascal((key.replace(/s$/, '') || key) + (classes[toPascal(key.replace(/s$/, ''))] ? 'Item' : ''));
        buildClass(val[0], child, classes);
        props.push({ key, name: pn, type: 'List<' + child + '>' });
      } else {
        const et = val.length > 0 ? (inferType(val[0]) || 'object') : 'object';
        props.push({ key, name: pn, type: 'List<' + et + '>' });
      }
    } else if (val !== null && typeof val === 'object') {
      buildClass(val, pn, classes);
      props.push({ key, name: pn, type: pn });
    } else {
      props.push({ key, name: pn, type: inferType(val) || 'object' });
    }
  }
  classes[className] = props;
}

function renderCs(classes, rootName) {
  const L = [];
  L.push('using System;');
  L.push('using System.Collections.Generic;');
  if (j2cOpts.annotations)     L.push('using Newtonsoft.Json;');
  if (j2cOpts.dataAnnotations) L.push('using System.ComponentModel.DataAnnotations;');
  L.push('');
  L.push('namespace GeneratedModels');
  L.push('{');
  const order = [rootName, ...Object.keys(classes).filter(k => k !== rootName)];
  order.forEach((cls, ci) => {
    const props = classes[cls]; if (!props) return;
    if (ci > 0) L.push('');
    L.push('    public class ' + cls);
    L.push('    {');
    props.forEach(p => {
      if (j2cOpts.dataAnnotations) L.push('        [Required]');
      if (j2cOpts.annotations)     L.push('        [JsonProperty("' + p.key + '")]');
      L.push('        public ' + p.type + ' ' + p.name + ' { get; set; }');
    });
    L.push('    }');
  });
  L.push('}');
  return L.join('\n');
}

function highlightCs(code) {
  let s = code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  ['using','namespace','public','class','get','set','return','void','var',
   'string','int','long','double','bool','float','decimal','object']
    .forEach(k => { s = s.replace(new RegExp('\\b(' + k + ')\\b', 'g'), '<span class="kw">$1</span>'); });
  s = s.replace(/\b(DateTime|Guid|List&lt;[^&]*(?:&gt;)+)\??/g, m => '<span class="ty">' + m + '</span>');
  s = s.replace(/(\[Required\]|\[JsonProperty\([^\)]*\)\])/g, '<span class="at">$1</span>');
  s = s.replace(/"([^"]*)"/g, '<span class="st">"$1"</span>');
  s = s.replace(/(\/\/[^\n]*)/g, '<span class="cm">$1</span>');
  return s;
}

function convertJsonToCs() {
  const raw = document.getElementById('inputEditor').value.trim();
  if (!raw) { setInS('err', 'Input is empty'); toast('✗ Paste some JSON first', 'error'); return; }
  let parsed;
  try { parsed = JSON.parse(raw); setInS('ok', 'Valid JSON ✓'); }
  catch(e) { setInS('err', 'JSON parse error'); showMsg('JSON parse error: ' + e.message, 'error'); return; }
  if (Array.isArray(parsed)) parsed = parsed[0] || {};
  if (typeof parsed !== 'object' || parsed === null) {
    setInS('err', 'Root must be a JSON object');
    showMsg('Root value must be a JSON object, not a primitive.', 'error'); return;
  }
  const rootName = toPascal(document.getElementById('rootClassName').value.trim() || 'RootObject');
  const classes = {};
  buildClass(parsed, rootName, classes);
  const code = renderCs(classes, rootName);
  document.getElementById('outputEditor').innerHTML = highlightCs(code);
  syncLN();
  const cc = Object.keys(classes).length, lc = code.split('\n').length;
  setOutS('ok', cc + ' class' + (cc > 1 ? 'es' : '') + ' · ' + lc + ' lines');
  showMsg('✓ Generated ' + cc + ' C# class' + (cc > 1 ? 'es' : '') + ' (' + lc + ' lines)', 'success');
  toast('✓ ' + cc + ' class' + (cc > 1 ? 'es' : '') + ' generated!', 'success');
}

/* ═══════════════════════════════════════════════════════════════
   ②  C# CLASS → JSON
═══════════════════════════════════════════════════════════════ */

/* --- Key formatting --- */
function formatKey(name) {
  const fmt = document.getElementById('csKeyFormat').value;
  // name comes in as PascalCase
  if (fmt === 'pascal') return name;
  if (fmt === 'camel')  return name.charAt(0).toLowerCase() + name.slice(1);
  // Convert PascalCase to words first
  const words = name.replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
                    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
                    .toLowerCase()
                    .split('_');
  if (fmt === 'snake')  return words.join('_');
  if (fmt === 'kebab')  return words.join('-');
  return name;
}

/* --- Parse all classes from C# input --- */
function parseCsClasses(raw) {
  // Remove single-line comments
  let src = raw.replace(/\/\/[^\n]*/g, '');
  // Remove multi-line comments
  src = src.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove using/namespace lines (don't affect class parsing)

  const classMap = {}; // className -> [ {name, type} ]

  // Match each class block
  const classRx = /public\s+(?:partial\s+)?class\s+(\w+)(?:\s*:\s*[\w,\s<>]+?)?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g;
  let cm;
  while ((cm = classRx.exec(src)) !== null) {
    const className = cm[1];
    const body = cm[2];
    const props = [];

    // Match properties: public TYPE NAME { get; set; }
    // Handles: string, int?, List<X>, Dictionary<K,V>, X[]
    const propRx = /public\s+([\w?]+(?:\s*<[^>]+(?:<[^>]*>[^>]*)?>)?(?:\[\])?)\s+(\w+)\s*\{\s*get\s*;\s*set\s*;\s*\}/g;
    let pm;
    while ((pm = propRx.exec(body)) !== null) {
      props.push({ name: pm[2], type: pm[1].trim() });
    }
    classMap[className] = props;
  }
  return classMap;
}

/* --- Resolve a C# type to a JSON sample value --- */
function resolveType(type, classMap, depth) {
  if (depth > 6) return null; // guard recursion
  const t = type.trim();

  // List<T> → array with one element
  const listMatch = t.match(/^List\s*<(.+)>$/);
  if (listMatch) {
    const inner = resolveType(listMatch[1].trim(), classMap, depth + 1);
    return [inner];
  }

  // T[] → array with one element
  const arrMatch = t.match(/^(.+)\[\]$/);
  if (arrMatch) {
    const inner = resolveType(arrMatch[1].trim(), classMap, depth + 1);
    return [inner];
  }

  // Dictionary<K,V> → object with one sample key
  const dictMatch = t.match(/^Dictionary\s*<(.+),\s*(.+)>$/);
  if (dictMatch) {
    return { "key": resolveType(dictMatch[2].trim(), classMap, depth + 1) };
  }

  // Strip nullable ?
  const base = t.replace(/\?$/, '').toLowerCase();

  // Primitive types
  switch (base) {
    case 'string':   return 'sample_string';
    case 'char':     return 'A';
    case 'int':
    case 'int32':    return 1;
    case 'uint':
    case 'uint32':   return 1;
    case 'short':
    case 'int16':    return 1;
    case 'ushort':
    case 'uint16':   return 1;
    case 'long':
    case 'int64':    return 1000;
    case 'ulong':
    case 'uint64':   return 1000;
    case 'byte':     return 255;
    case 'sbyte':    return 127;
    case 'double':   return 1.5;
    case 'float':    return 1.5;
    case 'decimal':  return 9.99;
    case 'bool':
    case 'boolean':  return true;
    case 'datetime': return '2024-01-15T10:30:00Z';
    case 'datetimeoffset': return '2024-01-15T10:30:00+00:00';
    case 'timespan': return '01:30:00';
    case 'guid':     return '3fa85f64-5717-4562-b3fc-2c963f66afa6';
    case 'object':   return null;
    case 'dynamic':  return null;
    case 'uri':      return 'https://example.com';
  }

  // Known class type → expand it
  if (c2jOpts.resolveNested && classMap[t]) {
    return buildJsonFromClass(t, classMap, depth + 1);
  }

  // Unknown → empty object
  return {};
}

/* --- Build JSON object from a parsed class --- */
function buildJsonFromClass(className, classMap, depth) {
  if (depth > 6) return {};
  const props = classMap[className];
  if (!props || props.length === 0) return {};

  const obj = {};
  props.forEach(p => {
    const key = formatKey(p.name);
    let val = resolveType(p.type, classMap, depth);

    // If includeDefaults is OFF, skip null/empty defaults for non-required types
    if (!c2jOpts.includeDefaults && val === null) {
      return; // skip
    }

    obj[key] = val;
  });
  return obj;
}

/* --- JSON syntax highlighter --- */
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

function convertCsToJson() {
  const raw = document.getElementById('inputEditor').value.trim();
  if (!raw) { setInS('err', 'Input is empty'); toast('✗ Paste a C# class first', 'error'); return; }

  const classMap = parseCsClasses(raw);
  const classNames = Object.keys(classMap);

  if (classNames.length === 0) {
    setInS('err', 'No public class found');
    showMsg('No "public class ClassName { ... }" found. Make sure your class uses "public class" syntax with { get; set; } properties.', 'error');
    return;
  }

  // Root = first class parsed
  const rootClass = classNames[0];
  const rootProps = classMap[rootClass];

  if (!rootProps || rootProps.length === 0) {
    setInS('err', 'No properties found');
    showMsg('No "public TYPE Name { get; set; }" properties were found in the first class. Check your class definition.', 'error');
    return;
  }

  const jsonObj = buildJsonFromClass(rootClass, classMap, 0);
  const json = JSON.stringify(jsonObj, null, c2jOpts.prettyPrint ? 0 : 2);

  // Render with syntax highlighting
  document.getElementById('outputEditor').innerHTML = highlightJson(json);
  syncLN();

  const propCount = Object.keys(jsonObj).length;
  const lc = json.split('\n').length;
  const classInfo = classNames.length > 1
    ? classNames.length + ' classes resolved'
    : '1 class';

  setInS('ok', classNames.length + ' class' + (classNames.length > 1 ? 'es' : '') + ' parsed ✓');
  setOutS('ok', propCount + ' properties · ' + lc + ' lines');
  showMsg('✓ JSON generated from ' + classInfo + ' · ' + propCount + ' root properties · ' + lc + ' lines', 'success');
  toast('✓ JSON generated!', 'success');
}

/* ═══════════════════════════════════════════════════════════════
   FAQ
═══════════════════════════════════════════════════════════════ */
window.toggleFaq = function(btn) {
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

/* ═══════════════════════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('inputBody').style.height  = editorH + 'px';
  document.getElementById('outputBody').style.height = editorH + 'px';
  syncLN();
  initScrollSync();
  document.getElementById('inputEditor').addEventListener('input', syncLN);
});
