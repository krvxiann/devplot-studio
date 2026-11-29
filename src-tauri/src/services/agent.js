/* DevPlot preview agent: real-DOM selection, editing, error capture, live reload. */
(function () {
  var AGENT_ID = '__devplot_agent__';
  var selected = null;
  var editing = false;

  function send(type, data) {
    try { (window.parent || window).postMessage(Object.assign({ __devplot: true, type: type }, data || {}), '*'); } catch (e) {}
  }

  /* ---------- diagnostics ---------- */
  window.addEventListener('error', function (e) {
    send('js-error', { message: String(e.message || (e.error && e.error.message) || 'Error'), filename: e.filename || '', lineno: e.lineno || 0, colno: e.colno || 0, stack: e.error && e.error.stack ? String(e.error.stack) : '' });
  });
  window.addEventListener('unhandledrejection', function (e) {
    send('unhandledrejection', { message: String(e.reason && e.reason.message ? e.reason.message : e.reason) });
  });
  ['warn', 'error'].forEach(function (level) {
    var orig = console[level] ? console[level].bind(console) : function () {};
    console[level] = function () {
      try { send('console-' + level, { message: Array.prototype.slice.call(arguments).map(function (a) { try { return typeof a === 'string' ? a : JSON.stringify(a); } catch (e) { return String(a); } }).join(' ') }); } catch (e) {}
      orig.apply(null, arguments);
    };
  });

  /* ---------- live reload ---------- */
  try {
    var es = new EventSource('/__devplot/events');
    es.addEventListener('reload', function () { location.reload(); });
    es.addEventListener('close', function () { es.close(); });
  } catch (e) {}

  /* ---------- selectors ---------- */
  function cssEscape(s) { return (window.CSS && CSS.escape) ? CSS.escape(s) : s.replace(/[^a-zA-Z0-9_-]/g, '\\$&'); }

  function selectorFor(el) {
    if (!(el instanceof Element)) return '';
    if (el.id) return '#' + cssEscape(el.id);
    var parts = [];
    var node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      var part = node.tagName.toLowerCase();
      if (node.classList && node.classList.length) {
        part += '.' + Array.prototype.slice.call(node.classList).map(cssEscape).join('.');
      }
      var parent = node.parentElement;
      if (parent) {
        var sameTag = Array.prototype.filter.call(parent.children, function (c) { return c.tagName === node.tagName; });
        if (sameTag.length > 1) part += ':nth-of-type(' + (sameTag.indexOf(node) + 1) + ')';
      }
      parts.unshift(part);
      node = parent;
    }
    return parts.join(' > ');
  }

  function rectOf(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
  }

  /* ---------- DOM tree ---------- */
  function buildTree(el, depth) {
    if (!(el instanceof Element)) return null;
    if (el.id === AGENT_ID || el.hasAttribute && el.hasAttribute('data-dp-overlay')) return null;
    var node = {
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      classes: el.className && typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean) : [],
      selector: selectorFor(el),
      name: layerName(el),
      rect: rectOf(el),
      childCount: 0,
      children: []
    };
    var kids = Array.prototype.filter.call(el.children, function (c) { return c.id !== AGENT_ID && !c.hasAttribute('data-dp-overlay'); });
    node.childCount = kids.length;
    if (depth < 14) {
      for (var i = 0; i < kids.length; i++) {
        var t = buildTree(kids[i], depth + 1);
        if (t) node.children.push(t);
      }
    }
    return node;
  }

  function layerName(el) {
    var label = el.getAttribute && el.getAttribute('data-name');
    if (label) return label;
    if (el.id) return el.tagName.toLowerCase() + '#' + el.id;
    var txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return el.tagName.toLowerCase() + (txt ? ' — ' + txt : '');
  }

  /* ---------- selection overlay ---------- */
  var overlay = null;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.setAttribute('data-dp-overlay', '');
    overlay.id = AGENT_ID + '_overlay';
    overlay.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483646;border:2px solid #6e8bff;box-shadow:0 0 0 1px rgba(0,0,0,.3);border-radius:1px;display:none;';
    document.body.appendChild(overlay);
    return overlay;
  }
  function highlight(el) {
    var o = ensureOverlay();
    if (!el) { o.style.display = 'none'; return; }
    var r = el.getBoundingClientRect();
    o.style.display = 'block';
    o.style.left = r.left + 'px';
    o.style.top = r.top + 'px';
    o.style.width = r.width + 'px';
    o.style.height = r.height + 'px';
  }

  /* ---------- inspect ---------- */
  var STYLE_PROPS = ['display','position','top','right','bottom','left','width','height','minWidth','minHeight','maxWidth','maxHeight',
    'marginTop','marginRight','marginBottom','marginLeft','paddingTop','paddingRight','paddingBottom','paddingLeft',
    'flexDirection','flexWrap','justifyContent','alignItems','alignContent','gap','rowGap','columnGap','flexGrow','flexShrink','flexBasis','order',
    'gridTemplateColumns','gridTemplateRows','gridTemplateAreas','gridColumn','gridRow','placeItems','overflow','overflowX','overflowY',
    'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign','textDecoration','textTransform','color',
    'background','backgroundColor','backgroundImage','backgroundSize','backgroundPosition','opacity','border','borderWidth','borderStyle','borderColor',
    'borderRadius','borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius','boxShadow','filter','transform','zIndex','cursor','userSelect','boxSizing'];

  function inspect(el) {
    if (!(el instanceof Element)) return null;
    var cs = window.getComputedStyle(el);
    var computed = {};
    for (var i = 0; i < STYLE_PROPS.length; i++) { var p = STYLE_PROPS[i]; computed[p] = cs[p]; }
    var inline = {};
    for (var j = 0; j < el.style.length; j++) { var name = el.style[j]; inline[name] = el.style.getPropertyValue(name); }
    var attrs = {};
    for (var k = 0; k < el.attributes.length; k++) { attrs[el.attributes[k].name] = el.attributes[k].value; }
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || '',
      classes: el.className && typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean) : [],
      selector: selectorFor(el),
      name: layerName(el),
      text: el.children.length === 0 ? (el.textContent || '') : '',
      innerHTML: el.innerHTML,
      outerHTML: el.outerHTML,
      rect: rectOf(el),
      computed: computed,
      inlineStyle: inline,
      attributes: attrs,
      hidden: !!(el.offsetWidth === 0 && el.offsetHeight === 0)
    };
  }

  /* ---------- serialization (strip injected agent) ---------- */
  function serializeDoc() {
    var clone = document.documentElement.cloneNode(true);
    var injected = clone.querySelectorAll('#' + AGENT_ID + ', [data-dp-overlay], #' + AGENT_ID + '_overlay');
    for (var i = 0; i < injected.length; i++) injected[i].remove();
    // remove injected <script id=AGENT_ID>
    var scripts = clone.getElementsByTagName('script');
    for (var s = scripts.length - 1; s >= 0; s--) { if (scripts[s].id === AGENT_ID) scripts[s].remove(); }
    return '<!doctype html>\n' + clone.outerHTML;
  }

  var notifyTimer = null;
  function notifyChange() {
    if (notifyTimer) clearTimeout(notifyTimer);
    notifyTimer = setTimeout(function () {
      send('dom-changed', { html: serializeDoc(), tree: buildTree(document.body, 0), selected: selected ? inspect(selected) : null });
    }, 60);
  }

  /* ---------- commands ---------- */
  function resolve(sel) { try { return sel ? document.querySelector(sel) : null; } catch (e) { return null; } }

  function applyCommand(msg) {
    var cmd = msg.command;
    var el = resolve(msg.selector);
    switch (cmd) {
      case 'setStyle': {
        if (!el) return;
        el.style.setProperty(camelToKebab(msg.prop), msg.value == null ? '' : String(msg.value), msg.priority || '');
        break;
      }
      case 'setAttribute': {
        if (!el) return;
        if (msg.value == null || msg.value === '') el.removeAttribute(msg.name); else el.setAttribute(msg.name, String(msg.value));
        break;
      }
      case 'setText': { if (el) el.textContent = msg.value == null ? '' : String(msg.value); break; }
      case 'setInnerHTML': { if (el) el.innerHTML = String(msg.value || ''); break; }
      case 'addClass': { if (el && msg.name) el.classList.add(msg.name); break; }
      case 'removeClass': { if (el && msg.name) el.classList.remove(msg.name); break; }
      case 'toggleClass': { if (el && msg.name) el.classList.toggle(msg.name); break; }
      case 'setId': { if (el) el.id = String(msg.value || ''); break; }
      case 'remove': { if (el && el !== document.body && el !== document.documentElement) el.remove(); selected = null; highlight(null); break; }
      case 'duplicate': {
        if (el && el.parentElement) { var c = el.cloneNode(true); el.parentElement.insertBefore(c, el.nextSibling); }
        break;
      }
      case 'insert': {
        var parent = msg.parentSelector ? resolve(msg.parentSelector) : document.body;
        if (parent) { var holder = document.createElement('div'); holder.innerHTML = String(msg.html || '').trim(); while (holder.firstChild) parent.appendChild(holder.firstChild); }
        break;
      }
      case 'move': {
        if (el && msg.newParentSelector) { var np = resolve(msg.newParentSelector); if (np && np !== el && !el.contains(np)) { if (msg.beforeSelector) { var before = resolve(msg.beforeSelector); np.insertBefore(el, before); } else np.appendChild(el); } }
        break;
      }
      case 'setStyles': { if (el && msg.styles) { for (var k in msg.styles) el.style.setProperty(camelToKebab(k), String(msg.styles[k])); } break; }
      case 'highlight': { highlight(resolve(msg.selector)); break; }
      case 'select': { selected = resolve(msg.selector); highlight(selected); send('selected', { element: inspect(selected) }); break; }
      case 'getTree': { send('tree', { tree: buildTree(document.body, 0) }); break; }
      case 'getSelected': { send('selected', { element: inspect(selected) }); break; }
      case 'setEditing': { editing = !!msg.value; setEditingMode(editing); break; }
      default: break;
    }
    if (cmd !== 'getTree' && cmd !== 'getSelected' && cmd !== 'highlight') { if (selected) highlight(selected); notifyChange(); }
  }

  function camelToKebab(s) { return String(s).replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }); }

  /* ---------- editing mode ---------- */
  function setEditingMode(on) {
    var styleId = AGENT_ID + '_style';
    var existing = document.getElementById(styleId);
    if (on) {
      if (!existing) {
        var st = document.createElement('style'); st.id = styleId;
        st.textContent = '*:not(html):not(body){cursor:default;}';
        document.head.appendChild(st);
      }
    } else if (existing) { existing.remove(); }
  }

  document.addEventListener('click', function (e) {
    if (!editing) return;
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.id === AGENT_ID + '_overlay' || t.hasAttribute('data-dp-overlay')) return;
    if (t.id === AGENT_ID) return;
    e.preventDefault(); e.stopPropagation();
    selected = t; highlight(t);
    send('selected', { element: inspect(t) });
  }, true);

  // keep overlay in sync on scroll/resize
  window.addEventListener('scroll', function () { if (selected) highlight(selected); }, true);
  window.addEventListener('resize', function () { if (selected) highlight(selected); });

  /* ---------- receive commands ---------- */
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.__devplot !== true) return;
    if (d.type === 'dp-command') applyCommand(d);
  });

  send('preview-ready', {});
})();
