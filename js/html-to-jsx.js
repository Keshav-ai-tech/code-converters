  /* ══════════════════════════════════════
     CONVERSION HELPERS
  ══════════════════════════════════════ */

  /* CSS string ↔ object */
  function cssToCamel(p) {
    return p.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  }
  function styleStrToObj(str) {
    const pairs = str.split(';').map(s => s.trim()).filter(Boolean).map(e => {
      const ci = e.indexOf(':'); if (ci === -1) return null;
      return cssToCamel(e.slice(0, ci)) + ": '" + e.slice(ci + 1).trim().replace(/'/g, "\\'") + "'";
    }).filter(Boolean);
    return '{{ ' + pairs.join(', ') + ' }}';
  }
  function styleObjToStr(str) {
    // {{ color: 'red', fontSize: '14px' }} → "color: red; font-size: 14px"
    str = str.replace(/^\{\{|\}\}$/g, '').trim();
    const pairs = str.split(',').map(s => s.trim()).filter(Boolean);
    return pairs.map(p => {
      const ci = p.indexOf(':'); if (ci === -1) return p;
      const k = p.slice(0, ci).trim().replace(/([A-Z])/g, '-$1').toLowerCase();
      const v = p.slice(ci + 1).trim().replace(/^['"]|['"]$/g, '');
      return k + ': ' + v;
    }).join('; ');
  }

  /* Event attr camelCase map */
  const EVT_TO_JSX = {
    onclick:'onClick', ondblclick:'onDoubleClick', onmousedown:'onMouseDown',
    onmouseup:'onMouseUp', onmouseover:'onMouseOver', onmouseout:'onMouseOut',
    onmousemove:'onMouseMove', onkeydown:'onKeyDown', onkeyup:'onKeyUp',
    onkeypress:'onKeyPress', onchange:'onChange', oninput:'onInput',
    onfocus:'onFocus', onblur:'onBlur', onsubmit:'onSubmit', onreset:'onReset',
    onload:'onLoad', onerror:'onError', onscroll:'onScroll', onresize:'onResize',
    oncontextmenu:'onContextMenu', onselect:'onSelect', oncopy:'onCopy',
    oncut:'onCut', onpaste:'onPaste'
  };
  const EVT_FROM_JSX = Object.fromEntries(Object.entries(EVT_TO_JSX).map(([k,v]) => [v, k]));

  /* Misc attr maps */
  const ATTR_TO_JSX = {
    'tabindex':'tabIndex','readonly':'readOnly','maxlength':'maxLength',
    'minlength':'minLength','accesskey':'accessKey','contenteditable':'contentEditable',
    'crossorigin':'crossOrigin','enctype':'encType','formaction':'formAction',
    'formenctype':'formEncType','formmethod':'formMethod','formnovalidate':'formNoValidate',
    'formtarget':'formTarget','novalidate':'noValidate','colspan':'colSpan',
    'rowspan':'rowSpan','autofocus':'autoFocus','autoplay':'autoPlay',
    'spellcheck':'spellCheck','srcdoc':'srcDoc','srcset':'srcSet'
  };
  const ATTR_FROM_JSX = Object.fromEntries(Object.entries(ATTR_TO_JSX).map(([k,v]) => [v,k]));

  /* ══════════════════════════════════════
     HTML → JSX
  ══════════════════════════════════════ */
  function htmlToJsx(html, opts) {
    let out = html; let conv = 0;

    // HTML comments → JSX comments
    if (opts.comments) {
      out = out.replace(/<!--([\s\S]*?)-->/g, (_, c) => { conv++; return '{/*' + c + '*/}'; });
    }
    // class → className
    if (opts.className) {
      out = out.replace(/\bclass=/g, () => { conv++; return 'className='; });
    }
    // for → htmlFor
    if (opts.htmlFor) {
      out = out.replace(/\bfor=/g, () => { conv++; return 'htmlFor='; });
    }
    // event handlers
    out = out.replace(/\b(on[a-z]+)=/gi, (match, ev) => {
      const camel = EVT_TO_JSX[ev.toLowerCase()];
      if (camel) { conv++; return camel + '='; }
      return match;
    });
    // inline style string → object
    if (opts.style) {
      out = out.replace(/style="([^"]*)"/g, (_, s) => { conv++; return 'style=' + styleStrToObj(s); });
    }
    // self-close void elements
    if (opts.selfClose) {
      out = out.replace(/<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)([^>]*?)(?<!\/)>/gi,
        (_, tag, attrs) => { conv++; return '<' + tag + attrs + ' />'; });
    }
    // misc attrs
    for (const [h, j] of Object.entries(ATTR_TO_JSX)) {
      const re = new RegExp('\\b' + h + '=', 'gi');
      out = out.replace(re, () => { conv++; return j + '='; });
    }
    // fragment
    if (opts.fragment) {
      out = '<>\n' + out.split('\n').map(l => '  ' + l).join('\n') + '\n</>';
    }
    return { result: out, conv };
  }

  /* ══════════════════════════════════════
     JSX → HTML
  ══════════════════════════════════════ */
  function jsxToHtml(jsx, opts) {
    let out = jsx; let conv = 0;

    // JSX comments → HTML comments
    if (opts.comments) {
      out = out.replace(/\{\/\*([\s\S]*?)\*\/\}/g, (_, c) => { conv++; return '<!--' + c + '-->'; });
    }
    // className → class
    if (opts.className) {
      out = out.replace(/\bclassName=/g, () => { conv++; return 'class='; });
    }
    // htmlFor → for
    if (opts.htmlFor) {
      out = out.replace(/\bhtmlFor=/g, () => { conv++; return 'for='; });
    }
    // camelCase event handlers → lowercase HTML events
    for (const [jsxE, htmlE] of Object.entries(EVT_FROM_JSX)) {
      const re = new RegExp('\\b' + jsxE + '=', 'g');
      out = out.replace(re, () => { conv++; return htmlE + '='; });
    }
    // style object → string
    if (opts.style) {
      out = out.replace(/style=(\{\{[\s\S]*?\}\})/g, (_, obj) => {
        conv++; return 'style="' + styleObjToStr(obj) + '"';
      });
    }
    // self-closing → normal void tags (remove trailing space-slash for void elements)
    if (opts.selfClose) {
      out = out.replace(/<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)([^>]*?)\s*\/>/gi,
        (_, tag, attrs) => { conv++; return '<' + tag + attrs + '>'; });
    }
    // misc attrs JSX → HTML
    for (const [j, h] of Object.entries(ATTR_FROM_JSX)) {
      const re = new RegExp('\\b' + j + '=', 'g');
      out = out.replace(re, () => { conv++; return h + '='; });
    }
    // remove React fragment tags
    out = out.replace(/^\s*<>\n?/, '').replace(/\n?<\/>\s*$/, '').replace(/^  /mg, '');

    return { result: out, conv };
  }

  /* ══════════════════════════════════════
     SYNTAX HIGHLIGHT (output display)
  ══════════════════════════════════════ */
  function esc(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }
  function highlight(code) {
    let h = esc(code);
    // JSX comments
    h = h.replace(/\{\/\*([\s\S]*?)\*\/\}/g, '<span class="hl-cmt">{/*$1*/}</span>');
    // HTML comments
    h = h.replace(/(&lt;!--([\s\S]*?)--&gt;)/g, '<span class="hl-cmt">$1</span>');
    // Tags: crude but effective
    h = h.replace(/(&lt;\/?)([\w.-]+)((?:\s[^&]*?)?)(\s*\/?&gt;)/g, (_, open, tag, attrs, close) => {
      const a = attrs
        .replace(/([\w-]+)=/g, '<span class="hl-attr">$1</span>=')
        .replace(/="([^"]*)"/g, '=<span class="hl-val">"$1"</span>');
      return '<span class="hl-punct">' + open + '</span><span class="hl-tag">' + tag + '</span>' + a + '<span class="hl-punct">' + close + '</span>';
    });
    // JSX expressions
    h = h.replace(/\{([^}]*)\}/g, '<span class="hl-expr">{$1}</span>');
    return h;
  }
