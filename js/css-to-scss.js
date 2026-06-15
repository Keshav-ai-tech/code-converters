/* ══════════════════════════════════════════════════
   CSS → SCSS ENGINE
══════════════════════════════════════════════════ */

function getIndent() {
  const v = document.getElementById('indent-sel').value;
  return v === 'tab' ? '\t' : ' '.repeat(+v);
}

function tokenizeCSS(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*/g, '')
    .replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function extractVars(css) {
  const re = /#([0-9a-fA-F]{3,6})\b/g;
  const cnt = {}; let m;
  while ((m = re.exec(css)) !== null) {
    const v = m[0].toLowerCase(); cnt[v] = (cnt[v] || 0) + 1;
  }
  const vars = {}; let idx = 1;
  for (const [v, c] of Object.entries(cnt)) {
    if (c >= 2) { vars['$color-' + idx] = v; idx++; }
  }
  return vars;
}

function parseProps(block) {
  const props = [];
  block.split(';').forEach(line => {
    const t = line.trim(); if (!t) return;
    const colon = t.indexOf(':'); if (colon < 1) return;
    const prop = t.substring(0, colon).trim();
    const val  = t.substring(colon + 1).trim();
    if (prop && val) props.push({ prop, val });
  });
  return props;
}

function parseRulesCSS(css) {
  const rules = []; let i = 0; const len = css.length;
  const skipWS  = () => { while (i < len && /\s/.test(css[i])) i++; };
  const readSel = () => { let s = ''; while (i < len && css[i] !== '{') s += css[i++]; return s.trim(); };
  const readBlk = () => {
    i++; let d = 1, b = '';
    while (i < len && d > 0) {
      if (css[i] === '{') d++;
      else if (css[i] === '}') { d--; if (!d) { i++; break; } }
      b += css[i++];
    }
    return b;
  };
  while (i < len) {
    skipWS(); if (i >= len) break;
    if (css[i] === '@') {
      let at = ''; while (i < len && css[i] !== '{' && css[i] !== ';') at += css[i++];
      at = at.trim();
      if (i < len && css[i] === '{') {
        const blk = readBlk();
        /^@(-webkit-|-moz-|-o-|-ms-)?keyframes/i.test(at)
          ? rules.push({ type: 'at-kf', selector: at, body: blk })
          : rules.push({ type: 'at-block', selector: at, children: parseRulesCSS(blk) });
      } else { if (css[i] === ';') i++; rules.push({ type: 'at-simple', selector: at }); }
    } else {
      const sel = readSel(); if (!sel || i >= len) break;
      const blk = readBlk();
      if (sel) rules.push({ type: 'rule', selector: sel, props: parseProps(blk) });
    }
  }
  return rules;
}

function nestRules(rules) {
  const reg = rules.filter(r => r.type === 'rule');
  const done = new Set(); const nested = [];
  for (let i = 0; i < reg.length; i++) {
    if (done.has(i)) continue;
    const rule = reg[i];
    const pSel = rule.selector.split(',')[0].trim();
    const children = [];
    for (let j = i + 1; j < reg.length; j++) {
      if (done.has(j)) continue;
      const child = reg[j];
      const cSels = child.selector.split(',').map(s => s.trim());
      const match = cSels.every(cs =>
        cs.startsWith(pSel + ' ') || cs.startsWith(pSel + ':') ||
        cs.startsWith(pSel + '.') || cs.startsWith(pSel + '[') || cs.startsWith(pSel + '#')
      );
      if (match && cSels.length) {
        done.add(j);
        const stripped = cSels.map(cs =>
          cs.startsWith(pSel + ' ') ? cs.substring(pSel.length + 1) : '&' + cs.substring(pSel.length)
        ).join(', ');
        children.push({ ...child, selector: stripped });
      }
    }
    nested.push({ ...rule, children: nestRules(children) }); done.add(i);
  }
  const result = [];
  for (const r of rules) {
    if (r.type !== 'rule') { result.push(r.type === 'at-block' ? { ...r, children: nestRules(r.children) } : r); }
    else { const f = nested.find(n => n.selector === r.selector && !result.includes(n)); if (f) result.push(f); }
  }
  return result;
}

function extractMixins(rules) {
  const mixins = []; const seen = new Set();
  const scan = r => {
    if (r.props) {
      const vp = r.props.filter(p => /^-(webkit|moz|ms|o)-/.test(p.prop));
      if (vp.length >= 2) {
        const base = vp[0].prop.replace(/^-(webkit|moz|ms|o)-/, '');
        if (!seen.has(base)) {
          seen.add(base);
          let mx = '@mixin ' + base.replace(/-/g,'_') + '($value) {\n';
          vp.forEach(p => { mx += '  ' + p.prop + ': $value;\n'; });
          mx += '  ' + base + ': $value;\n}';
          mixins.push(mx);
        }
      }
    }
    if (r.children) r.children.forEach(scan);
  };
  rules.forEach(scan); return mixins;
}

function renderSCSS(r, varMap, depth, IND) {
  const pad = IND.repeat(depth);
  if (r.type === 'at-kf') {
    const body = r.body.trim().split('\n').map(l => pad + IND + l.trim()).join('\n');
    return pad + r.selector + ' {\n' + body + '\n' + pad + '}\n\n';
  }
  if (r.type === 'at-simple') return pad + r.selector + ';\n\n';
  if (r.type === 'at-block') {
    let o = pad + r.selector + ' {\n';
    (r.children||[]).forEach(c => { o += renderSCSS(c, varMap, depth+1, IND); });
    return o + pad + '}\n\n';
  }
  const hasP = r.props && r.props.length;
  const hasC = r.children && r.children.length;
  if (!hasP && !hasC) return '';
  let o = pad + r.selector + ' {\n';
  if (hasP) {
    r.props.forEach(({ prop, val }) => {
      let v = val;
      for (const [name, cv] of Object.entries(varMap)) {
        if (v.toLowerCase() === cv.toLowerCase()) { v = name; break; }
      }
      o += pad + IND + prop + ': ' + v + ';\n';
    });
  }
  if (hasC) { if (hasP) o += '\n'; r.children.forEach(c => { o += renderSCSS(c, varMap, depth+1, IND); }); }
  return o + pad + '}\n\n';
}

function convertCSStoSCSS(css) {
  const useNesting  = document.getElementById('opt-nesting').checked;
  const useVars     = document.getElementById('opt-vars').checked;
  const useMixins   = document.getElementById('opt-mixins').checked;
  const useComments = document.getElementById('opt-comments').checked;
  const IND = getIndent();

  const cleaned = tokenizeCSS(css);
  const varMap  = useVars ? extractVars(cleaned) : {};
  let   rules   = parseRulesCSS(cleaned);
  if (useNesting) rules = nestRules(rules);
  const mixins  = useMixins ? extractMixins(rules) : [];

  let out = '';
  if (Object.keys(varMap).length) {
    if (useComments) out += '// ─── Variables ────────────────────────\n';
    Object.entries(varMap).forEach(([n, v]) => { out += n + ': ' + v + ';\n'; }); out += '\n';
  }
  if (mixins.length) {
    if (useComments) out += '// ─── Mixins ───────────────────────────\n';
    mixins.forEach(mx => { out += mx + '\n\n'; });
  }
  if (useComments) out += '// ─── Styles ───────────────────────────\n';
  rules.forEach(r => { out += renderSCSS(r, varMap, 0, IND); });
  return out.trimEnd();
}

/* ══════════════════════════════════════════════════
   SCSS → CSS ENGINE
══════════════════════════════════════════════════ */

function convertSCSStoCSS(scss) {
  const minify       = document.getElementById('opt-minify').checked;
  const stripComments= document.getElementById('opt-strip-comments').checked;

  let src = scss.replace(/\/\*[\s\S]*?\*\//g, '');
  if (stripComments) src = src.replace(/\/\/.*/g, '');
  src = src.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const vars = {};
  src = src.replace(/\$([a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g, (_, name, val) => {
    vars[name] = val.trim(); return '';
  });

  const mixins = {};
  src = src.replace(/@mixin\s+([\w-]+)\s*(?:\(([^)]*)\))?\s*\{([\s\S]*?)\n\}/g, (_, name, params, body) => {
    mixins[name] = { params: params ? params.split(',').map(p => p.trim().replace(/^\$/, '')) : [], body };
    return '';
  });

  function resolveVars(str, localVars) {
    const merged = Object.assign({}, vars, localVars || {});
    return str.replace(/\$([a-zA-Z0-9_-]+)/g, (_, name) => merged[name] || ('$' + name));
  }

  function parseScssTree(str) {
    const nodes = []; let i = 0; const len = str.length;
    const skipWS  = () => { while (i < len && /\s/.test(str[i])) i++; };
    const readSel = () => { let s = ''; while (i < len && str[i] !== '{') s += str[i++]; return s.trim(); };
    const readBlk = () => {
      i++; let d = 1, b = '';
      while (i < len && d > 0) {
        if (str[i] === '{') d++;
        else if (str[i] === '}') { d--; if (!d) { i++; break; } }
        b += str[i++];
      }
      return b;
    };
    while (i < len) {
      skipWS(); if (i >= len) break;
      if (str[i] !== '@' && str.indexOf('{', i) > str.indexOf(';', i) && str.indexOf(';', i) !== -1) {
        let line = ''; while (i < len && str[i] !== ';' && str[i] !== '{') line += str[i++];
        if (str[i] === ';') { i++; nodes.push({ type: 'decl', text: line.trim() }); continue; }
        i -= line.length;
      }
      if (str[i] === '@') {
        let at = ''; while (i < len && str[i] !== '{' && str[i] !== ';') at += str[i++];
        at = at.trim();
        if (i < len && str[i] === '{') {
          const blk = readBlk();
          nodes.push({ type: 'at-block', selector: at, children: parseScssTree(blk) });
        } else { if (str[i] === ';') i++; nodes.push({ type: 'at-simple', selector: at }); }
      } else {
        const sel = readSel(); if (!sel || i >= len) break;
        const blk = readBlk(); if (sel) nodes.push({ type: 'rule', selector: sel, children: parseScssTree(blk) });
      }
    }
    return nodes;
  }

  function parseDeclsFromBlock(block) {
    const decls = [];
    const lines = block.split('\n');
    for (const line of lines) {
      const t = line.trim(); if (!t) continue;
      if (t.startsWith('@include') || t.startsWith('@extend') || t.startsWith('@') || t.startsWith('//')) continue;
      const colon = t.indexOf(':');
      if (colon > 0) {
        const prop = t.substring(0, colon).trim();
        const val  = t.substring(colon + 1).replace(/;$/, '').trim();
        if (prop && val && !prop.includes('{') && !prop.includes('}')) decls.push(prop + ': ' + val);
      }
    }
    return decls;
  }

  function resolveIncludes(block, localVars) {
    return block.replace(/@include\s+([\w-]+)\s*(?:\(([^)]*)\))?\s*;?/g, (_, name, args) => {
      const mx = mixins[name];
      if (!mx) return '';
      let body = mx.body;
      if (args && mx.params.length) {
        const argVals = args.split(',').map(a => a.trim().replace(/^\$/, '').trim());
        const argMap = {};
        mx.params.forEach((p, i) => { if (argVals[i]) argMap[p] = resolveVars(argVals[i], localVars); });
        body = body.replace(/\$([a-zA-Z0-9_-]+)/g, (_, p) => argMap[p] || vars[p] || ('$' + p));
      }
      return body;
    });
  }

  const flatRules = [];

  function flatten(nodes, parentSel) {
    for (const node of nodes) {
      if (node.type === 'at-simple') {
        flatRules.push({ isAt: true, text: node.selector + ';' }); continue;
      }
      if (node.type === 'at-block') {
        const innerRules = [];
        flattenForAt(node.children, '', innerRules);
        flatRules.push({ isAt: true, atSel: node.selector, innerRules }); continue;
      }
      if (node.type === 'rule') {
        const rawSel = resolveVars(node.selector).trim();
        const parents = parentSel ? parentSel.split(',').map(s => s.trim()) : [''];
        const rawSelParts = rawSel.split(',').map(s => s.trim());
        const expanded = [];
        for (const p of parents) {
          for (const s of rawSelParts) {
            if (s.includes('&')) {
              expanded.push(s.replace(/&/g, p).trim());
            } else {
              expanded.push((p ? p + ' ' : '') + s);
            }
          }
        }
        const fullSel = expanded.join(', ');
        const decls = [];
        const nestedChildren = [];
        for (const child of node.children) {
          if (child.type === 'decl') {
            const t = child.text;
            if (t.startsWith('@include')) {
              const resolved = resolveIncludes(t + ';', {});
              parseDeclsFromBlock(resolved).forEach(d => decls.push(resolveVars(d)));
            } else if (t.startsWith('@extend')) {
              // skip
            } else {
              const colon = t.indexOf(':');
              if (colon > 0) {
                const prop = t.substring(0, colon).trim();
                const val  = t.substring(colon + 1).replace(/;$/, '').trim();
                if (prop && val) decls.push(prop + ': ' + resolveVars(val));
              }
            }
          } else {
            nestedChildren.push(child);
          }
        }
        if (decls.length) flatRules.push({ selector: fullSel, decls });
        flatten(nestedChildren, fullSel);
      }
    }
  }

  function flattenForAt(nodes, parentSel, results) {
    for (const node of nodes) {
      if (node.type === 'rule') {
        const rawSel = resolveVars(node.selector).trim();
        const parents = parentSel ? parentSel.split(',').map(s => s.trim()) : [''];
        const rawParts = rawSel.split(',').map(s => s.trim());
        const expanded = [];
        for (const p of parents) {
          for (const s of rawParts) {
            expanded.push(s.includes('&') ? s.replace(/&/g, p).trim() : (p ? p + ' ' + s : s));
          }
        }
        const fullSel = expanded.join(', ');
        const decls = [];
        const nested = [];
        for (const child of node.children) {
          if (child.type === 'decl') {
            const t = child.text;
            if (t.startsWith('@include')) {
              parseDeclsFromBlock(resolveIncludes(t + ';', {})).forEach(d => decls.push(resolveVars(d)));
            } else {
              const colon = t.indexOf(':');
              if (colon > 0) decls.push(t.substring(0, colon).trim() + ': ' + resolveVars(t.substring(colon+1).replace(/;$/,'').trim()));
            }
          } else nested.push(child);
        }
        if (decls.length) results.push({ selector: fullSel, decls });
        flattenForAt(nested, fullSel, results);
      }
    }
  }

  src = resolveIncludes(src, {});
  src = resolveVars(src);

  const tree = parseScssTree(src);
  flatten(tree, '');

  let out = '';
  for (const rule of flatRules) {
    if (rule.isAt && rule.text) {
      out += rule.text + '\n\n';
    } else if (rule.isAt && rule.atSel) {
      if (!rule.innerRules || !rule.innerRules.length) continue;
      out += rule.atSel + ' {\n';
      for (const ir of rule.innerRules) {
        out += '  ' + ir.selector + ' {\n';
        ir.decls.forEach(d => { out += '    ' + d + ';\n'; });
        out += '  }\n';
      }
      out += '}\n\n';
    } else if (rule.selector && rule.decls && rule.decls.length) {
      if (minify) {
        out += rule.selector + '{' + rule.decls.join(';') + '}\n';
      } else {
        out += rule.selector + ' {\n';
        rule.decls.forEach(d => { out += '  ' + d + ';\n'; });
        out += '}\n\n';
      }
    }
  }

  return minify ? out.replace(/\n+/g, '') : out.trimEnd();
}
