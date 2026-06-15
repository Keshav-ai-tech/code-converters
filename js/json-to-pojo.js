/* ══════════════════════════════════════
   STATE
══════════════════════════════════════ */
let currentMode  = 'json2pojo';
let editorHeight = 400;

/* ══════════════════════════════════════
   MODE SWITCH
══════════════════════════════════════ */
function setMode(mode) {
    currentMode = mode;
    document.getElementById('tab-j2p').classList.toggle('active', mode === 'json2pojo');
    document.getElementById('tab-p2j').classList.toggle('active', mode === 'pojo2json');
    document.getElementById('optionsBar').style.display = mode === 'json2pojo' ? 'flex' : 'none';
    document.getElementById('inputLabel').textContent   = mode === 'json2pojo' ? '📥 JSON Input'       : '📥 Java POJO Input';
    document.getElementById('outputLabel').textContent  = mode === 'json2pojo' ? '☕ Java POJO Output' : '📄 JSON Output';
    
    const ta = document.getElementById('inputArea');
    ta.placeholder = mode === 'json2pojo'
        ? 'Paste your JSON here…\n\n{\n  "id": 1,\n  "name": "John"\n}'
        : 'Paste your Java POJO class here…\n\npublic class User {\n  private String name;\n  private int age;\n}';
    
    clearAll(true);
}

/* ══════════════════════════════════════
   LINE NUMBERS
══════════════════════════════════════ */
function buildNums(text, elId) {
    const el   = document.getElementById(elId);
    const n    = Math.max(text.split('\n').length, 1);
    let html   = '';
    for (let i = 1; i <= n; i++) html += '<span>' + i + '</span>';
    el.innerHTML = html;
}

window.syncInput = function() {
    const ta = document.getElementById('inputArea');
    buildNums(ta.value, 'inputLineNums');
    document.getElementById('inputLineNums').scrollTop = ta.scrollTop;
    updateInputStatus();
}

window.syncOutput = function() {
    const pre = document.getElementById('outputArea');
    buildNums(pre.textContent || '', 'outputLineNums');
    document.getElementById('outputLineNums').scrollTop = pre.scrollTop;
}

/* ══════════════════════════════════════
   RESIZE — both panels simultaneously
══════════════════════════════════════ */
function resizeEditors(dir) {
    editorHeight = dir === 'increase'
        ? Math.min(1000, editorHeight + 60)
        : Math.max(180,  editorHeight - 60);
    document.getElementById('editorBodyL').style.height = editorHeight + 'px';
    document.getElementById('editorBodyR').style.height = editorHeight + 'px';
}

/* ══════════════════════════════════════
   INPUT STATUS
══════════════════════════════════════ */
function updateInputStatus() {
    const val = document.getElementById('inputArea').value;
    const dot = document.getElementById('inputDot');
    const txt = document.getElementById('inputStatusTxt');
    const lc  = val ? val.split('\n').length : 0;
    
    document.getElementById('inputLines').textContent = lc + ' line' + (lc !== 1 ? 's' : '');
    document.getElementById('inputChars').textContent = val.length + ' chars';
    
    if (!val.trim()) { 
        dot.className = 's-dot'; 
        txt.textContent = 'Waiting for input…'; 
        return; 
    }
    
    if (currentMode === 'json2pojo') {
        try { 
            JSON.parse(val.trim()); 
            dot.className = 's-dot ok'; 
            txt.textContent = 'Valid JSON ✓'; 
            hideError(); 
        } catch(e) { 
            dot.className = 's-dot err'; 
            txt.textContent = 'Invalid JSON'; 
        }
    } else {
        dot.className = 's-dot ok'; 
        txt.textContent = 'POJO input ready';
    }
}

function showError(msg) {
    document.getElementById('errorMsg').textContent = msg;
    document.getElementById('errorBanner').classList.add('show');
}

function hideError() { 
    document.getElementById('errorBanner').classList.remove('show'); 
}

/* ══════════════════════════════════════
   STATUS & TOAST
══════════════════════════════════════ */
function showStatus(msg, type) {
    const d = document.getElementById('statusMessage');
    d.textContent = msg;
    d.className = 'status-message ' + (type === 'success' ? 'status-success' : 'status-error');
    if (type === 'success') setTimeout(() => { d.className = 'status-message'; }, 3200);
}

let _nt;
function notify(msg, type) {
    const n = document.getElementById('notif');
    n.textContent = msg;
    n.className = 'notif show' + (type ? ' ' + type : '');
    clearTimeout(_nt);
    _nt = setTimeout(() => { n.className = 'notif'; }, 2800);
}

/* ══════════════════════════════════════
   SAMPLES
══════════════════════════════════════ */
const SAMPLE_JSON = `{
  "id": 1,
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "age": 28,
  "isActive": true,
  "salary": 75000.50,
  "address": {
    "street": "123 Main St",
    "city": "New York",
    "zipCode": "10001"
  },
  "tags": ["developer", "java"],
  "metadata": null
}`;

const SAMPLE_POJO = `package com.example.model;

public class Employee {
    private int id;
    private String firstName;
    private String lastName;
    private String email;
    private double salary;
    private boolean isActive;
    private String department;
    private int yearsOfExperience;

    public Employee() {}

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public String getEmail() { return email; }
    public double getSalary() { return salary; }
    public boolean isActive() { return isActive; }
    public String getDepartment() { return department; }
    public int getYearsOfExperience() { return yearsOfExperience; }
}`;

function loadSample() {
    document.getElementById('inputArea').value = currentMode === 'json2pojo' ? SAMPLE_JSON : SAMPLE_POJO;
    syncInput(); hideError(); convert();
}

/* ══════════════════════════════════════
   FORMAT INPUT
══════════════════════════════════════ */
function formatInput() {
    if (currentMode !== 'json2pojo') { notify('Format applies in JSON mode only'); return; }
    const ta = document.getElementById('inputArea');
    try {
        ta.value = JSON.stringify(JSON.parse(ta.value.trim()), null, 2);
        syncInput(); notify('JSON formatted ✓', 'success');
    } catch(e) { notify('Invalid JSON — cannot format', 'error'); }
}

/* ══════════════════════════════════════
   CLEAR
══════════════════════════════════════ */
function clearAll(silent) {
    document.getElementById('inputArea').value = '';
    setOutput('// Output cleared.');
    syncInput(); hideError();
    document.getElementById('outputDot').className = 's-dot';
    document.getElementById('outputStatusTxt').textContent = 'No output yet';
    document.getElementById('outputClasses').textContent = '—';
    document.getElementById('outputFields').textContent  = '—';
    document.getElementById('statusMessage').className   = 'status-message';
    if (!silent) notify('Cleared');
}

/* ══════════════════════════════════════
   COPY
══════════════════════════════════════ */
async function copyOutput() {
    const text = document.getElementById('outputArea').textContent || '';
    if (!text || text.startsWith('//')) { notify('Nothing to copy', 'error'); return; }
    try { await navigator.clipboard.writeText(text); }
    catch(e) {
        const ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
    }
    notify('Copied to clipboard ✓', 'success');
}

/* ══════════════════════════════════════
   DOWNLOAD
══════════════════════════════════════ */
function downloadOutput() {
    const text = document.getElementById('outputArea').textContent || '';
    if (!text || text.startsWith('//')) { notify('Nothing to download', 'error'); return; }
    const ext  = currentMode === 'json2pojo' ? '.java' : '.json';
    const name = (document.getElementById('rootClass').value.trim() || 'output') + ext;
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    URL.revokeObjectURL(a.href);
    notify('Downloaded ' + name + ' ✓', 'success');
}

/* ══════════════════════════════════════
   FAQ
══════════════════════════════════════ */
function toggleFAQ(btn) {
    const item   = btn.closest('.faq-item');
    const answer = item.querySelector('.faq-answer');
    const isOpen = answer.classList.contains('active');
    document.querySelectorAll('.faq-answer.active').forEach(a => a.classList.remove('active'));
    document.querySelectorAll('.faq-question.active').forEach(b => b.classList.remove('active'));
    if (!isOpen) { answer.classList.add('active'); btn.classList.add('active'); }
}

/* ══════════════════════════════════════
   HELPERS — JSON → POJO
══════════════════════════════════════ */
function toCamel(s) { return s.replace(/[-_\s](.)/g, (_, c) => c.toUpperCase()); }
function toPascal(s) { const c = toCamel(s); return c.charAt(0).toUpperCase() + c.slice(1); }

function inferJavaType(val, key, nested) {
    if (val === null || val === undefined) return 'Object';
    if (typeof val === 'boolean') return 'Boolean';
    if (typeof val === 'string')  return 'String';
    if (typeof val === 'number')  return Number.isInteger(val) ? (val > 2147483647 ? 'Long' : 'Integer') : 'Double';
    if (Array.isArray(val)) {
        if (!val.length) return 'List<Object>';
        return 'List<' + inferJavaType(val[0], key, nested) + '>';
    }
    if (typeof val === 'object') {
        const cn = toPascal(key);
        nested[cn] = val;
        return cn;
    }
    return 'Object';
}

function buildClass(className, obj, nested, opts) {
    const pkg   = document.getElementById('packageName').value.trim();
    const style = document.getElementById('style').value;

    const fields = Object.entries(obj).map(([k, v]) => ({
        key: k, jk: toCamel(k), type: inferJavaType(v, k, nested)
    }));

    const lines = [];

    if (pkg) { lines.push('package ' + pkg + ';', ''); }

    const imports = new Set();
    if (opts.jk)   imports.add('com.fasterxml.jackson.annotation.JsonProperty');
    if (fields.some(f => f.type.startsWith('List'))) imports.add('java.util.List');
    if (style === 'lombok') {
        imports.add('lombok.Data');
        imports.add('lombok.NoArgsConstructor');
        imports.add('lombok.AllArgsConstructor');
    }
    if (imports.size) { [...imports].sort().forEach(i => lines.push('import ' + i + ';')); lines.push(''); }

    if (style === 'record') {
        const params = fields.map(f =>
            (opts.jk ? '@JsonProperty("' + f.key + '") ' : '') + f.type + ' ' + f.jk
        ).join(',\n    ');
        lines.push('public record ' + className + '(');
        lines.push('    ' + params);
        lines.push(') {}');
        return lines.join('\n');
    }

    if (style === 'lombok') {
        lines.push('@Data');
        lines.push('@NoArgsConstructor');
        lines.push('@AllArgsConstructor');
    }

    lines.push('public class ' + className + ' {', '');

    fields.forEach(f => {
        if (opts.jk) lines.push('    @JsonProperty("' + f.key + '")');
        lines.push('    private ' + f.type + ' ' + f.jk + ';');
    });
    lines.push('');

    if (style === 'builder') {
        lines.push('    private ' + className + '() {}', '');
        lines.push('    public static Builder builder() { return new Builder(); }', '');
        lines.push('    public static class Builder {');
        fields.forEach(f => lines.push('        private ' + f.type + ' ' + f.jk + ';'));
        lines.push('');
        fields.forEach(f => {
            lines.push('        public Builder ' + f.jk + '(' + f.type + ' ' + f.jk + ') {');
            lines.push('            this.' + f.jk + ' = ' + f.jk + '; return this;');
            lines.push('        }');
        });
        lines.push('');
        lines.push('        public ' + className + ' build() {');
        lines.push('            ' + className + ' o = new ' + className + '();');
        fields.forEach(f => lines.push('            o.' + f.jk + ' = this.' + f.jk + ';'));
        lines.push('            return o;'); lines.push('        }'); lines.push('    }', '');

    } else if (style === 'standard') {
        if (opts.ct) {
            lines.push('    public ' + className + '() {}', '');
            if (fields.length) {
                lines.push('    public ' + className + '(' + fields.map(f => f.type + ' ' + f.jk).join(', ') + ') {');
                fields.forEach(f => lines.push('        this.' + f.jk + ' = ' + f.jk + ';'));
                lines.push('    }', '');
            }
        }

        if (opts.gs) {
            fields.forEach(f => {
                const cap = f.jk.charAt(0).toUpperCase() + f.jk.slice(1);
                const pre = f.type === 'Boolean' ? 'is' : 'get';
                lines.push('    public ' + f.type + ' ' + pre + cap + '() {');
                lines.push('        return ' + f.jk + ';');
                lines.push('    }', '');
                lines.push('    public void set' + cap + '(' + f.type + ' ' + f.jk + ') {');
                lines.push('        this.' + f.jk + ' = ' + f.jk + ';');
                lines.push('    }', '');
            });
        }

        if (opts.ts && fields.length) {
            lines.push('    @Override');
            lines.push('    public String toString() {');
            const parts = fields.map((f, i) =>
                (i === 0 ? '"' + f.jk + '=" + ' : '" + ", ' + f.jk + '=" + ') + f.jk
            );
            lines.push('        return "' + className + '{" +');
            lines.push('                ' + parts.join(' +\n                ') + ' +');
            lines.push('                \'}\';');
            lines.push('    }', '');
        }
    }

    lines.push('}');
    return lines.join('\n');
}

/* ══════════════════════════════════════
   HELPERS — POJO → JSON
══════════════════════════════════════ */
function typeToDefault(t) {
    t = t.trim();
    if (t === 'String')                              return 'example_string';
    if (t === 'int'   || t === 'Integer')            return 0;
    if (t === 'long'  || t === 'Long')               return 0;
    if (t === 'double'|| t === 'Double'
     || t === 'float' || t === 'Float')              return 0.0;
    if (t === 'boolean' || t === 'Boolean')          return false;
    if (t === 'char'  || t === 'Character')          return '';
    if (t.startsWith('List') || t.startsWith('ArrayList') || t.endsWith('[]')) return [];
    if (t.startsWith('Map'))                         return {};
    return {};
}

function pojoToJson(src) {
    const re = /private\s+([\w<>,\s\[\]]+?)\s+(\w+)\s*;/g;
    const fields = {};
    let m;
    while ((m = re.exec(src)) !== null) {
        fields[m[2].trim()] = typeToDefault(m[1].trim());
    }
    if (!Object.keys(fields).length)
        throw new Error('No "private TYPE fieldName;" declarations found. Check your POJO syntax.');
    return JSON.stringify(fields, null, 2);
}

/* ══════════════════════════════════════
   CONVERT (dispatcher)
══════════════════════════════════════ */
window.convert = function() {
    const raw = document.getElementById('inputArea').value.trim();
    if (!raw) { 
        showError('Please paste some input first.'); 
        showStatus('Please paste some input first.', 'error'); 
        return; 
    }
    currentMode === 'json2pojo' ? doJson2Pojo(raw) : doPojo2Json(raw);
}

function doJson2Pojo(raw) {
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch(e) { 
        showError('Invalid JSON: ' + e.message); 
        showStatus('Invalid JSON: ' + e.message, 'error'); 
        return; 
    }
    hideError();

    let root = Array.isArray(parsed) ? (parsed[0] || {}) : parsed;
    if (typeof root !== 'object' || root === null) {
        showError('Root JSON must be an object or array of objects.'); return;
    }

    const rootName = toPascal(document.getElementById('rootClass').value.trim() || 'RootClass');
    const opts = {
        gs: document.getElementById('optGetSet').checked,
        ct: document.getElementById('optConstructor').checked,
        ts: document.getElementById('optToString').checked,
        jk: document.getElementById('optJackson').checked
    };

    const nested = {};
    let code = buildClass(rootName, root, nested, opts);
    let cls  = 1, fld = Object.keys(root).length;

    const queue = Object.assign({}, nested);
    while (Object.keys(queue).length) {
        const key = Object.keys(queue)[0];
        const obj = queue[key]; delete queue[key];
        const more = {};
        code += '\n\n' + buildClass(key, obj, more, opts);
        cls++; fld += Object.keys(obj).length;
        Object.assign(queue, more);
    }

    setOutput(code);
    document.getElementById('outputDot').className = 's-dot ok';
    document.getElementById('outputStatusTxt').textContent = 'Generated ✓';
    document.getElementById('outputClasses').textContent = cls + ' class' + (cls > 1 ? 'es' : '');
    document.getElementById('outputFields').textContent  = fld + ' fields';
    showStatus('✓ ' + cls + ' Java class' + (cls > 1 ? 'es' : '') + ' generated!', 'success');
    notify('✓ Converted!', 'success');
}

function doPojo2Json(raw) {
    try {
        const json = pojoToJson(raw);
        setOutput(json);
        document.getElementById('outputDot').className = 's-dot ok';
        document.getElementById('outputStatusTxt').textContent = 'Generated ✓';
        document.getElementById('outputClasses').textContent = '1 class';
        const f = (raw.match(/private\s+[\w<>,\s\[\]]+?\s+\w+\s*;/g) || []).length;
        document.getElementById('outputFields').textContent = f + ' field' + (f !== 1 ? 's' : '');
        showStatus('✓ JSON generated from POJO!', 'success');
        notify('✓ Converted!', 'success');
    } catch(e) {
        showError(e.message); showStatus(e.message, 'error');
        notify('Error: ' + e.message, 'error');
    }
}

function setOutput(text) {
    document.getElementById('outputArea').textContent = text;
    syncOutput();
}

/* Bind events once DOM ready */
document.addEventListener('DOMContentLoaded', () => {
    const ta  = document.getElementById('inputArea');
    const pre = document.getElementById('outputArea');
    ta.addEventListener('input',  syncInput);
    ta.addEventListener('scroll', () => {
        document.getElementById('inputLineNums').scrollTop = ta.scrollTop;
    });
    pre.addEventListener('scroll', () => {
        document.getElementById('outputLineNums').scrollTop = pre.scrollTop;
    });

    ['rootClass','packageName','style','optGetSet','optConstructor','optToString','optJackson'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
            if (document.getElementById('inputArea').value.trim()) convert();
        });
    });

    syncInput();
    syncOutput();
    loadSample();
});
