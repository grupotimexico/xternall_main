/* Comportamiento de los bloques. Sin dependencias. */
(() => {
  // ---------- Header: sombra al hacer scroll (como xternall.com) ----------
  const header = document.querySelector('[data-header]');
  if (header) {
    const onScroll = () => { header.dataset.scrolled = window.scrollY > 10; };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------- Menú: hamburguesa (móvil) y submenú "Otras Soluciones" ----------
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  const subToggles = [...document.querySelectorAll('.x-nav__sub-toggle')];
  const closeSubs = except => subToggles.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  // Despliegue tipo "slide" (equivalente al slideToggle de Divi en xternall.com)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SWING = 'cubic-bezier(.02, .01, .47, 1)'; // easing "swing" de jQuery (Divi)
  const slide = (el, open) => {
    if (reduceMotion || !el.animate) return Promise.resolve();
    const h = el.scrollHeight;
    const frames = [{ height: '0px', paddingTop: '0px', paddingBottom: '0px' }, { height: h + 'px' }];
    return el.animate(open ? frames : frames.reverse(), { duration: 500, easing: SWING }).finished.catch(() => {});
  };
  const setOpen = open => {
    if (!menu) return;
    const isOpen = menu.dataset.open === 'true';
    if (open === isOpen) return;
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    const mobile = getComputedStyle(toggle).display !== 'none';
    if (open) {
      menu.dataset.open = 'true';
      if (mobile) slide(menu, true);
    } else {
      const done = () => { menu.dataset.open = 'false'; closeSubs(); };
      mobile ? slide(menu, false).then(done) : done();
    }
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => setOpen(menu.dataset.open !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  }
  subToggles.forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    closeSubs(btn);
    btn.setAttribute('aria-expanded', open);
  }));
  document.addEventListener('click', e => {
    if (header && !header.contains(e.target)) { closeSubs(); setOpen(false); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSubs(); setOpen(false); } });

  // ---------- Colapsables con slide (<details data-slide="ms">) ----------
  document.querySelectorAll('details[data-slide]').forEach(det => {
    const summary = det.querySelector('summary');
    const body = summary.nextElementSibling;
    const ms = +det.dataset.slide || 700;
    let busy = false;
    summary.addEventListener('click', e => {
      e.preventDefault();
      if (busy) return;
      if (reduceMotion || !body.animate) { det.open = !det.open; return; }
      busy = true;
      const opening = !det.open;
      if (opening) det.open = true;
      const h = body.scrollHeight;
      const frames = [{ height: '0px', paddingTop: '0px', paddingBottom: '0px' }, { height: h + 'px' }];
      body.animate(opening ? frames : frames.reverse(), { duration: ms, easing: SWING }).finished
        .catch(() => {})
        .then(() => { if (!opening) det.open = false; busy = false; });
    });
  });

  // ---------- Tabs (accesibles, con flechas) ----------
  document.querySelectorAll('[data-tabs]').forEach(root => {
    const tabs = [...root.querySelectorAll(':scope [role="tab"]')];
    const select = tab => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    };
    // Si las pestañas se deslizan (process--side en móvil), centra la elegida sin mover la página
    const reveal = tab => {
      const bar = tab.parentElement;
      if (bar.scrollWidth <= bar.clientWidth) return;
      const shift = tab.getBoundingClientRect().left - bar.getBoundingClientRect().left - (bar.clientWidth - tab.offsetWidth) / 2;
      bar.scrollBy({ left: shift, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => { select(tab); reveal(tab); });
      tab.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        next.focus(); select(next); reveal(next);
      });
    });
  });

  // ---------- Diálogos ----------
  const open = dlg => { if (dlg && !dlg.open) dlg.showModal(); };
  document.querySelectorAll('[data-dialog-open]').forEach(btn =>
    btn.addEventListener('click', () => open(document.getElementById(btn.dataset.dialogOpen))));
  document.querySelectorAll('dialog').forEach(dlg => {
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-dialog-close]')) dlg.close();
    });
  });

  // Detalle de colaborador: los datos viven en <template id="person-xx">
  const personDlg = document.getElementById('person-dialog');
  if (personDlg) {
    const field = name => personDlg.querySelector(`[data-f="${name}"]`);
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-person]');
      if (!btn) return;
      const src = document.getElementById(`person-${btn.dataset.person}`);
      if (!src) return;
      const d = src.dataset;
      field('name').textContent = d.name;
      field('week').textContent = d.week;
      field('state').textContent = d.state;
      field('state').className = `x-badge x-badge--${d.tone}`;
      field('detail').textContent = src.content.textContent.trim();
      field('entry').textContent = d.entry;
      field('exit').textContent = d.exit;
      open(personDlg);
    });
  }

  // ---------- Rellenar desde <template data-*> ----------
  // Elementos con data-f="campo" reciben el texto de data-campo del template.
  // data-f-tone="campo" pone la clase del badge: info | success | warning | danger.
  const badgeClass = tone => 'x-badge' + (tone && tone !== 'info' ? ` x-badge--${tone}` : '');
  const fill = (root, tpl) => {
    const d = tpl.dataset;
    root.querySelectorAll('[data-f]').forEach(el => { if (d[el.dataset.f] != null) el.textContent = d[el.dataset.f]; });
    root.querySelectorAll('[data-f-tone]').forEach(el => { el.className = badgeClass(d[el.dataset.fTone]); });
  };
  // Botón que abre un diálogo con datos: data-fill-dialog="id-del-dialog" data-src="id-del-template"
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-fill-dialog]');
    if (!btn) return;
    const dlg = document.getElementById(btn.dataset.fillDialog);
    const tpl = document.getElementById(btn.dataset.src);
    if (!dlg || !tpl) return;
    fill(dlg, tpl);
    open(dlg);
  });
  // Select que cambia una ficha: <select data-fill-target="id" data-fill-prefix="detail-">
  // El valor elegido apunta al template prefijo+valor; los botones [data-fill-dialog] de la
  // ficha pasan a abrir ese mismo template.
  document.querySelectorAll('[data-fill-target]').forEach(sel => {
    const target = document.getElementById(sel.dataset.fillTarget);
    const update = () => {
      const tpl = document.getElementById(sel.dataset.fillPrefix + sel.value);
      if (!target || !tpl) return;
      fill(target, tpl);
      target.querySelectorAll('[data-fill-dialog]').forEach(b => { b.dataset.src = tpl.id; });
    };
    sel.addEventListener('change', update);
    update();
  });

  // ---------- app-demo: vistas, filtros y conteos ----------
  document.querySelectorAll('[data-app]').forEach(app => {
    // Vistas: todos los botones [data-view] (pestañas y menú lateral) comparten estado
    const viewBtns = [...app.querySelectorAll('[data-view]')];
    const panels = [...app.querySelectorAll('[data-view-panel]')];
    const label = app.querySelector('[data-view-label]');
    const show = view => {
      viewBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
      panels.forEach(p => { p.hidden = p.dataset.viewPanel !== view; });
      const src = viewBtns.find(b => b.dataset.view === view && b.dataset.label);
      if (label && src) label.textContent = src.dataset.label;
    };
    viewBtns.forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
    if (viewBtns[0]) show(viewBtns.find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.view || viewBtns[0].dataset.view);

    // Tabla filtrable: filas con data-region y data-tone; máximo data-max filas visibles
    const table = app.querySelector('[data-rows]');
    if (!table) return;
    const rows = [...table.querySelectorAll('tbody tr')];
    const max = +table.dataset.max || rows.length;
    const region = app.querySelector('[data-filter-region]');
    const modes = [...app.querySelectorAll('[data-filter-mode]')];
    let mode = 'all';
    const pad = n => String(n).padStart(2, '0');
    const apply = () => {
      const all = region ? region.dataset.filterRegion : '';
      const inRegion = rows.filter(r => !region || region.value === all || r.dataset.region === region.value);
      const list = inRegion.filter(r => mode === 'all' || r.dataset.tone !== 'success');
      rows.forEach(r => { r.hidden = !list.slice(0, max).includes(r); });
      app.querySelectorAll('[data-count]').forEach(el => {
        const t = el.dataset.count;
        el.textContent = pad(t === 'all' ? inRegion.length : inRegion.filter(r => r.dataset.tone === t).length);
      });
      const shown = app.querySelector('[data-shown]'), total = app.querySelector('[data-total]');
      if (shown) shown.textContent = Math.min(list.length, max);
      if (total) total.textContent = list.length;
      const empty = app.querySelector('[data-empty]');
      if (empty) empty.hidden = list.length > 0;
    };
    if (region) region.addEventListener('change', apply);
    modes.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.filterMode;
      modes.forEach(x => x.setAttribute('aria-pressed', x === b));
      apply();
    }));
    apply();
  });

  // ---------- Pestañas simples con aria-pressed (ej. expediente) ----------
  // <div data-switch> con botones [data-switch-to="id-panel"]
  document.querySelectorAll('[data-switch]').forEach(group => {
    const btns = [...group.querySelectorAll('[data-switch-to]')];
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => {
        x.setAttribute('aria-pressed', x === b);
        document.getElementById(x.dataset.switchTo).hidden = x !== b;
      });
    }));
  });

  // ---------- compare: comparativo interactivo de propuestas ----------
  // <div data-compare> con botones [data-compare-mode] (data-w-price|tech|time, data-rec),
  // spans [data-w="price|tech|time"] y filas <tr data-name data-price data-tech data-days data-eligible="true|false">
  // con celdas [data-c="note|price|days|score"]. Puntuación = Σ peso × criterio normalizado:
  //   precio = menor precio elegible ÷ precio · técnico = calificación/100 · plazo = menor plazo elegible ÷ plazo.
  // Las propuestas con requisitos pendientes quedan fuera del ranking.
  document.querySelectorAll('[data-compare]').forEach(root => {
    const body = root.querySelector('[data-compare-rows]');
    const rows = [...body.querySelectorAll('tr')];
    const modes = [...root.querySelectorAll('[data-compare-mode]')];
    const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
    const recTitle = root.querySelector('[data-rec-title]');
    const recCopy = root.querySelector('[data-rec-copy]');
    const tpl = recTitle.dataset.recTitle;
    const notes = { top: root.dataset.noteTop, ok: root.dataset.noteOk, out: root.dataset.noteOut };
    const data = rows.map(tr => ({ tr, name: tr.dataset.name, price: +tr.dataset.price, tech: +tr.dataset.tech, days: +tr.dataset.days, ok: tr.dataset.eligible === 'true' }));
    const set = (tr, key, html) => { tr.querySelector(`[data-c="${key}"]`).innerHTML = html; };
    const apply = btn => {
      const w = { price: +btn.dataset.wPrice, tech: +btn.dataset.wTech, time: +btn.dataset.wTime };
      modes.forEach(b => b.setAttribute('aria-pressed', b === btn));
      Object.entries(w).forEach(([k, v]) => { root.querySelector(`[data-w="${k}"]`).textContent = v + '%'; });
      const ok = data.filter(d => d.ok);
      const minPrice = Math.min(...ok.map(d => d.price)), minDays = Math.min(...ok.map(d => d.days));
      data.forEach(d => { d.score = d.ok ? (minPrice / d.price * w.price) + (d.tech / 100 * w.tech) + (minDays / d.days * w.time) : null; });
      const ranked = [...data].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
      ranked.forEach((d, i) => {
        body.appendChild(d.tr);
        d.tr.classList.toggle('is-top', i === 0);
        set(d.tr, 'note', i === 0 ? notes.top : d.ok ? notes.ok : notes.out);
        set(d.tr, 'score', d.score !== null ? `<span class="b-compare__score">${d.score.toFixed(1)}<small>/100</small></span>` : `<span class="b-compare__muted">${root.dataset.noScore}</span>`);
      });
      recTitle.textContent = tpl.replace('{name}', ranked[0].name);
      recCopy.textContent = btn.dataset.rec;
    };
    modes.forEach(b => b.addEventListener('click', () => apply(b)));
    apply(modes.find(b => b.getAttribute('aria-pressed') === 'true') || modes[0]);
  });

  // ---------- Hero con título animado (.b-hero--reveal) ----------
  // Parte el título en palabras (<span class="b-reveal__w" style="--i:n">) para que
  // aparezcan una por una; conserva <strong>, <br> y demás etiquetas.
  document.querySelectorAll('.b-hero--reveal').forEach(hero => {
    const title = hero.querySelector('.x-display');
    if (!title || reduceMotion) return;
    title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'b-reveal__w';
        w.setAttribute('aria-hidden', 'true');
        w.style.setProperty('--i', i++);
        w.textContent = part;
        frag.append(w);
      });
      node.replaceWith(frag);
    });
    hero.classList.add('is-revealing');
  });

  // ---------- cycle: ciclo animado por etapas ([data-cycle]) ----------
  // Cuando el bloque entra en pantalla, enciende las etapas una por una cada 1.5 s
  // (.is-done = cumplida, .is-on = actual) y vuelve a empezar. Se pausa fuera de pantalla.
  document.querySelectorAll('[data-cycle]').forEach(flow => {
    const steps = [...flow.querySelectorAll('.b-cycle__step')];
    const paint = cur => steps.forEach((s, i) => {
      s.classList.toggle('is-done', i < cur);
      s.classList.toggle('is-on', i === cur);
    });
    if (reduceMotion || !('IntersectionObserver' in window)) { paint(steps.length); return; }
    flow.dataset.cycle = 'waiting';
    let cur = -1, timer = null, started = false;
    const tick = () => { cur = (cur + 1) % (steps.length + 1); paint(cur); };
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        if (!started) { started = true; flow.dataset.cycle = 'ready'; }
        if (!timer) timer = setTimeout(function run() { tick(); timer = setTimeout(run, 1500); }, cur < 0 ? 900 : 0);
      } else if (timer) { clearTimeout(timer); timer = null; }
    }, { threshold: .35 }).observe(flow);
  });

  // ---------- Formulario de demo → Sofía (CRM + aviso por correo) ----------
  // ============================ CONFIGURACIÓN ================================
  // Igual que la landing de REPSE publicada (repse.xternall.com).
  // La página NO habla con el CRM ni guarda llaves: manda la solicitud al backend
  // de Sofía, que con las llaves de su secret registra el contacto en el CRM
  // (/ords/crm/api/contactos) y manda el aviso por correo con la plantilla
  // (correos/aviso-nuevo-lead.html, a formulario@xternall.com).
  // Destinatarios, llave del CRM y modo de pruebas se configuran allá, en
  // LandingLeads:Sites:<sitio> (docs/LANDING-LEADS.md de portal-ia-backend-service).
  // PENDIENTE: dar de alta el sitio de esta landing en Sofía y pegar aquí su URL,
  //   con el mismo formato que REPSE:
  //   https://sofia-service.gtim.mx/api/public/landing-leads/<sitio>
  //   (QA: https://sofia-qa-service.gtim.mx/api/public/landing-leads/<sitio>)
  // Sin endpoint: en local se simula (se muestra en consola); publicada, muestra error y no envía.
  const SOFIA = {
    endpoint: '',                                 // ← URL de producción del sitio en Sofía
    endpointLocal: ''                             // opcional: la URL de QA, para probar desde local
  };
  // ===========================================================================

  // Parámetros de campaña del link (?utm_source=…&utm_campaign=…)
  const utm = new URLSearchParams(location.search);
  const recorta = (v, max) => (v ? String(v).slice(0, max) : null);
  // Página desde la que llegó (otro sitio); una recarga o un link interno no cuentan
  const referrer = (() => {
    try { return document.referrer && new URL(document.referrer).origin !== location.origin ? document.referrer : null; }
    catch { return null; }
  })();

  // Lo que recibe Sofía (POST /api/public/landing-leads/{sitio}). Con esto arma el
  // registro del CRM. Para la página principal: servicio = las soluciones elegidas (una o varias)
  // (PLD Actividades Vulnerables, REPSE y Cumplimiento, Prevención Fiscal,
  // Portal de Proveedores, Licitaciones u Onboarding),
  // canal_contacto = "página principal - xternall.com",
  // fuente = "xternall-pagina-principal / <utm_source>", campana = utm_campaign,
  // mensaje_inicial = "Solicitud de demo desde la página principal de Xternall. Soluciones de interés: <soluciones>."
  const toSofia = data => ({
    name: (data.name || '').trim(),
    email: (data.email || '').trim(),
    company: (data.company || '').trim(),
    solution: (data.solutions || []).join(', ') || null,  // soluciones elegidas, separadas por coma
    solutions: data.solutions || [],
    consent: data.consent === 'on',
    website: data.website || '',                  // honeypot
    utmSource: recorta(utm.get('utm_source'), 200),
    utmMedium: recorta(utm.get('utm_medium'), 200),
    utmCampaign: recorta(utm.get('utm_campaign'), 200),
    utmContent: recorta(utm.get('utm_content'), 200),
    utmTerm: recorta(utm.get('utm_term'), 200),
    referrer: recorta(referrer, 1000),
    pageUrl: recorta(location.href, 1000)
  });

  // POST JSON; marca err.network si ni siquiera hubo respuesta (sin conexión / CORS)
  const postJSON = async (url, body) => {
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (err) {
      err.network = true;
      throw err;
    }
    if (!res.ok) throw new Error(`${new URL(url).host} respondió ${res.status}`);
    return res.json().catch(() => ({}));
  };

  // Textos del formulario: data-busy, data-error y data-error-network en el <form>
  document.querySelectorAll('[data-demo-form]').forEach(form => {
    const card = form.parentElement;
    const errorBox = form.querySelector('.b-demo__error');
    const success = card.querySelector('.b-demo__success');
    const submit = form.querySelector('[type="submit"]');
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';

    const showError = msg => { errorBox.textContent = msg; errorBox.hidden = false; };
    const setBusy = busy => {
      submit.setAttribute('aria-busy', busy);
      submit.innerHTML = busy ? `<span class="x-spin" aria-hidden="true"></span>${form.dataset.busy || 'Guardando solicitud…'}` : submit.dataset.label;
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      errorBox.hidden = true;
      if (!form.reportValidity()) return;
      if (form.website.value) return; // honeypot: bots

      const fd = new FormData(form);
      const solicitud = toSofia({ ...Object.fromEntries(fd), solutions: fd.getAll('solutions') });
      const endpoint = isLocal ? SOFIA.endpointLocal : SOFIA.endpoint;

      setBusy(true);
      try {
        let folio = null;
        if (endpoint) {
          const json = await postJSON(endpoint, solicitud);
          folio = json.folio ?? null;
        } else if (isLocal) {
          console.info('[demo-form] Envío SIMULADO. Esto se mandaría a Sofía:', solicitud);
          await new Promise(r => setTimeout(r, 600));
        } else {
          throw new Error('Falta el endpoint de Sofía');
        }

        const folioBox = success.querySelector('[data-folio]');
        if (folioBox && folio != null) { folioBox.querySelector('b').textContent = folio; folioBox.hidden = false; }
        form.hidden = true;
        success.hidden = false;
        success.focus();
      } catch (err) {
        console.error('[demo-form]', err);
        showError(err.network && form.dataset.errorNetwork ? form.dataset.errorNetwork : form.dataset.error || 'No pudimos guardar tu solicitud. Inténtalo de nuevo.');
      } finally {
        setBusy(false);
      }
    });
  });
  // ---------- Selección de soluciones para la demo (agregado con la página principal) ----------
  // Botones [data-pick="Nombre"] (aria-pressed) en las tarjetas, casillas input[name="solutions"][value="Nombre"]
  // en el formulario y links [data-pick-add="Nombre"] que agregan la solución y siguen su href.
  // Todo se mantiene sincronizado; [data-pick-count] muestra el conteo y [data-pick-clear] limpia.
  const pickBoxes = [...document.querySelectorAll('input[name="solutions"]')];
  const pickBtns = [...document.querySelectorAll('[data-pick]')];
  const pickCount = document.querySelector('[data-pick-count]');
  const pickClear = document.querySelector('[data-pick-clear]');
  const choices = document.querySelector('[data-choices]');
  const picked = () => pickBoxes.filter(b => b.checked).map(b => b.value);
  const syncPicks = () => {
    const on = picked();
    pickBtns.forEach(btn => {
      const sel = on.includes(btn.dataset.pick);
      btn.setAttribute('aria-pressed', sel);
      const card = btn.closest('.b-suite');
      if (card) card.classList.toggle('is-picked', sel);
    });
    if (pickCount) {
      pickCount.hidden = !on.length;
      pickCount.textContent = on.length === 1 ? pickCount.dataset.one : (pickCount.dataset.many || '').replace('{n}', on.length);
    }
    if (pickClear) pickClear.hidden = !on.length;
    // Al menos una solución: la primera casilla lleva la validación nativa
    if (choices && pickBoxes[0]) {
      pickBoxes[0].setCustomValidity(on.length ? '' : (choices.dataset.msg || 'Elige al menos una opción.'));
    }
  };
  const setPick = (name, value) => {
    const box = pickBoxes.find(b => b.value === name);
    if (box) box.checked = value;
    syncPicks();
  };
  pickBtns.forEach(btn => btn.addEventListener('click', e => {
    e.preventDefault();
    setPick(btn.dataset.pick, btn.getAttribute('aria-pressed') !== 'true');
  }));
  document.querySelectorAll('[data-pick-add]').forEach(a => a.addEventListener('click', () => setPick(a.dataset.pickAdd, true)));
  pickBoxes.forEach(b => b.addEventListener('change', syncPicks));
  if (pickClear) pickClear.addEventListener('click', () => { pickBoxes.forEach(b => { b.checked = false; }); syncPicks(); });
  syncPicks();

  // ---------- FAQ con temas y buscador ----------
  // <div data-faq> con input [data-faq-search], pestañas [data-tabs] y paneles [role="tabpanel"] con <details>.
  // Al buscar se muestran todos los temas y solo las preguntas que coinciden (sin distinguir acentos).
  const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  document.querySelectorAll('[data-faq]').forEach(root => {
    const input = root.querySelector('[data-faq-search]');
    const panels = [...root.querySelectorAll('[role="tabpanel"]')];
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const empty = root.querySelector('.b-faq__empty');
    if (!input) return;
    const restore = () => {
      root.classList.remove('is-searching');
      root.querySelectorAll('details').forEach(d => { d.hidden = false; });
      const sel = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
      panels.forEach(p => { p.hidden = p.id !== sel.getAttribute('aria-controls'); });
      if (empty) empty.hidden = true;
    };
    input.addEventListener('input', () => {
      const q = plain(input.value.trim());
      if (!q) return restore();
      root.classList.add('is-searching');
      let total = 0;
      panels.forEach(p => {
        let n = 0;
        p.querySelectorAll('details').forEach(d => {
          const hit = plain(d.textContent).includes(q);
          d.hidden = !hit;
          if (hit) n++;
        });
        p.hidden = !n;
        total += n;
      });
      if (empty) empty.hidden = total > 0;
    });
    tabs.forEach(t => t.addEventListener('click', () => { if (input.value) { input.value = ''; restore(); } }));
  });

  // ---------- Autodiagnóstico "¿Qué tienes cubierto?" ----------
  // Casillas input[data-suite][data-href]; el resultado lista las soluciones de las áreas sin marcar.
  // [data-selfcheck-demo] agrega esas soluciones a la selección; [data-selfcheck-reset] reinicia.
  document.querySelectorAll('[data-selfcheck]').forEach(root => {
    const boxes = [...root.querySelectorAll('input[data-suite]')];
    const out = root.querySelector('[data-selfcheck-result]');
    const demo = root.querySelector('[data-selfcheck-demo]');
    const reset = root.querySelector('[data-selfcheck-reset]');
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const render = () => {
      const any = boxes.some(b => b.checked);
      const pending = boxes.filter(b => !b.checked);
      if (!any) { out.textContent = out.dataset.empty; return; }
      if (!pending.length) { out.textContent = out.dataset.done; return; }
      out.innerHTML = `${esc(out.dataset.pending)}<ul>${pending.map(b => `<li><a href="${esc(b.dataset.href)}">${esc(b.dataset.suite)}</a></li>`).join('')}</ul>`;
    };
    boxes.forEach(b => b.addEventListener('change', render));
    if (demo) demo.addEventListener('click', () => {
      const pending = boxes.some(b => b.checked) ? boxes.filter(b => !b.checked) : boxes;
      pending.forEach(b => setPick(b.dataset.suite, true));
    });
    if (reset) reset.addEventListener('click', () => { boxes.forEach(b => { b.checked = false; }); render(); });
    render();
  });

  // ---------- Contador de cifras (b-figures--dark) ----------
  // <ul data-countup-group> con <strong data-countup="6000" data-prefix="+" data-suffix=" años" data-final="+1 millón">
  // Cuenta de 0 al valor cuando el grupo entra en pantalla. Sin JS o con "reducir movimiento" queda el texto final.
  const reduceCount = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-countup-group]').forEach(group => {
    if (reduceCount || !('IntersectionObserver' in window)) return;
    const nums = [...group.querySelectorAll('[data-countup]')];
    const fmt = n => n.toLocaleString('es-MX');
    const label = el => (el.dataset.prefix || '') + '%' + (el.dataset.suffix || '');
    nums.forEach(el => { el.dataset.original = el.textContent; el.textContent = label(el).replace('%', '0'); });
    group.classList.add('is-ready');
    const run = () => {
      group.classList.add('is-in');
      const t0 = performance.now(), dur = 1600;
      const tick = now => {
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        nums.forEach(el => { el.textContent = label(el).replace('%', fmt(Math.round(+el.dataset.countup * e))); });
        if (p < 1) requestAnimationFrame(tick);
        else nums.forEach(el => { el.textContent = el.dataset.final || el.dataset.original; });
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) { io.disconnect(); run(); }
    }, { threshold: 0.35 });
    io.observe(group);
  });

  // ---------- Pregunta que cambia + burbuja iluminada (b-ask / b-orbit) ----------
  // <p class="b-ask" data-ask> con <span class="b-ask__q" data-ask-for="id">. Ilumina .b-orbit__node cuyo link va a #id.
  document.querySelectorAll('[data-ask]').forEach(box => {
    const qs = [...box.querySelectorAll('.b-ask__q')];
    if (!qs.length) return;
    const node = q => {
      const a = q.dataset.askFor && document.querySelector(`.b-orbit__node a[href="#${q.dataset.askFor}"]`);
      return a ? a.closest('.b-orbit__node') : null;
    };
    const orbit = document.querySelector('.b-orbit');
    let i = 0, timer = null, paused = false, visible = true;
    const show = n => {
      qs.forEach((q, k) => {
        q.classList.toggle('is-out', k === i && n !== i);
        q.classList.toggle('is-on', k === n);
        q.setAttribute('aria-hidden', k !== n);
        const nd = node(q); if (nd) nd.classList.toggle('is-lit', k === n && !paused);
      });
      i = n;
    };
    show(0);
    // Táctil o móvil: el primer toque en una ilustración muestra su pregunta y la ilumina;
    // un segundo toque en la misma ya lleva a su tarjeta.
    const touchMQ = window.matchMedia('(hover: none), (max-width: 767px)');
    document.querySelectorAll('.b-orbit__node > a').forEach(a => {
      a.addEventListener('click', e => {
        if (!touchMQ.matches) return;
        const n = qs.findIndex(q => node(q) === a.closest('.b-orbit__node'));
        if (n < 0 || (n === i && a.closest('.b-orbit__node').classList.contains('is-lit'))) return;
        e.preventDefault();
        paused = false; stop(); show(n); start();
      });
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || qs.length < 2) return;
    const start = () => { if (!timer && !paused && visible) timer = setInterval(() => show((i + 1) % qs.length), 3800); };
    const stop = () => { clearInterval(timer); timer = null; };
    if (orbit) {
      // Solo pausa con mouse real: en celular un toque dispara mouseenter y nunca mouseleave,
      // y la rotación se quedaba detenida.
      orbit.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; paused = true; stop(); qs.forEach(q => { const nd = node(q); if (nd) nd.classList.remove('is-lit'); }); });
      orbit.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; paused = false; show(i); start(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(box);
    }
    start();
  });


  /* ---------- parallax: [data-parallax] mueve la capa de fondo al hacer scroll ---------- */
  (function () {
    var els = [].slice.call(document.querySelectorAll('[data-parallax]'));
    if (!els.length || !window.requestAnimationFrame) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var live = [], ticking = false, RANGE = 48;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      live.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        p = Math.max(-1, Math.min(1, p));
        el.style.setProperty('--b-px', (p * RANGE).toFixed(1) + 'px');
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    if ('IntersectionObserver' in window) {
      var pxObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var i = live.indexOf(e.target);
          if (e.isIntersecting && i < 0) live.push(e.target);
          if (!e.isIntersecting && i > -1) live.splice(i, 1);
        });
        onScroll();
      });
      els.forEach(function (el) { pxObserver.observe(el); });
    } else { live = els; }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  })();

})();
