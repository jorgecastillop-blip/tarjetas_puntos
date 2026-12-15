// Funciones compartidas por cliente, panel y admin
window.TP = (() => {
  const cfg = window.TP_CONFIG || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Cada parte del sistema guarda su sesión aparte, para que el dueño
  // y un cliente puedan usar el mismo celular sin pisarse.
  const conectar = clave => {
    if (!window.supabase || !cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('TU-PROYECTO')) return null;
    return window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {storageKey: clave, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}
    });
  };

  let toastT = 0;
  const toast = m => {
    let el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
    el.innerHTML = `<div class="toast" role="status">${esc(m)}</div>`;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.innerHTML = ''; }, 3800);
  };

  // Convierte los errores en mensajes entendibles
  const error = e => {
    const m = (e && (e.message || e.error_description)) || '';
    if (/Invalid login credentials/i.test(m)) return 'Correo o clave incorrectos.';
    if (/anonymous sign-?ins are disabled/i.test(m)) return 'El registro de clientes no está activado. El administrador debe activar "Allow anonymous sign-ins" en Supabase.';
    if (/duplicate key.*clientes_negocio_tel/i.test(m)) return 'Ese número ya tiene tarjeta en este negocio.';
    if (/Token has expired|invalid.*otp|Token.*invalid/i.test(m)) return 'El código no es válido o ya venció. Pide uno nuevo.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera un momento y vuelve a intentar.';
    if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión. Revisa tu internet.';
    if (/duplicate key.*slug/i.test(m)) return 'Ya existe un negocio con esa dirección.';
    return m || 'Algo salió mal. Inténtalo de nuevo.';
  };

  const DIA = 864e5;
  const diasDesde = t => t ? Math.floor((Date.now() - new Date(t).getTime()) / DIA) : null;
  const hace = t => { const d = diasDesde(t); return d == null ? 'sin visitas' : d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
  const soloDigitos = s => String(s || '').replace(/\D/g, '');
  // '573001234567' -> '300 123 4567'
  const verTel = t => { const d = soloDigitos(t); const l = d.slice(-10); return l.length === 10 ? `${l.slice(0, 3)} ${l.slice(3, 6)} ${l.slice(6)}` : d; };
  // Lo que escribe el usuario -> formato internacional para Supabase
  const telInternacional = s => {
    const raw = String(s || '').trim(), d = soloDigitos(raw);
    if (raw.startsWith('+')) return '+' + d;
    if (d.length === 10) return '+' + (cfg.PAIS || '57') + d;
    return '+' + d;
  };
  const codigo = id => 'C-' + String(id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
  const iniciales = n => String(n || '').split(/\s+/).filter(w => !/^(barber[ií]a|peluquer[ií]a|caf[eé]|de|del)$/i.test(w)).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'N';
  const marca = color => document.documentElement.style.setProperty('--brand', /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#d7263d');
  const visto = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const candado = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  // Dirección fija para QR y enlaces (no la temporal de Vercel)
  const urlPublica = () => String(cfg.URL_PUBLICA || location.origin).replace(/\/+$/, '');
  const sinConfig = '<div class="wrap"><h2>Falta configurar</h2><p class="note">Abre el archivo <b>config.js</b> y pega la dirección y la clave pública (anon key) de tu proyecto de Supabase. Lee la guía de instalación.</p></div>';

  const logoOk = l => typeof l === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(l);
  const logo = n => n && logoOk(n.logo) ? `<div class="logo foto"><img src="${n.logo}" alt=""></div>` : `<div class="logo">${esc(iniciales(n && n.nombre))}</div>`;
  // Reduce la imagen a 256x256 para que pese poco
  const achicarLogo = file => new Promise((ok, mal) => {
    if (!file || !/^image\//.test(file.type)) return mal(new Error('Elige una imagen (JPG o PNG).'));
    if (file.size > 15e6) return mal(new Error('La imagen es muy pesada. Usa una de menos de 15 MB.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const T = 256, c = document.createElement('canvas'); c.width = c.height = T;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, T, T);
      const pad = T * 0.08, k = Math.min((T - 2 * pad) / img.width, (T - 2 * pad) / img.height);
      const w = img.width * k, h = img.height * k;
      x.imageSmoothingQuality = 'high'; x.drawImage(img, (T - w) / 2, (T - h) / 2, w, h);
      URL.revokeObjectURL(url);
      let d = c.toDataURL('image/webp', 0.85);
      if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', 0.85);
      ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer esa imagen.')); };
    img.src = url;
  });
  // Editor para ajustar el logo: zoom, mover arrastrando y color de fondo
  const editorLogo = file => new Promise((ok, mal) => {
    if (!file || !/^image\//.test(file.type)) return mal(new Error('Elige una imagen (JPG o PNG).'));
    if (file.size > 15e6) return mal(new Error('La imagen es muy pesada. Usa una de menos de 15 MB.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer esa imagen.')); };
    img.onload = () => {
      const T = 256, W = img.naturalWidth, H = img.naturalHeight;
      const base = Math.max(T / W, T / H);
      // color de fondo: la esquina de la imagen (si es transparente, blanco)
      const m = document.createElement('canvas'); m.width = m.height = 1;
      const mx = m.getContext('2d'); mx.drawImage(img, 0, 0, Math.max(1, W / 20), Math.max(1, H / 20), 0, 0, 1, 1);
      const px = mx.getImageData(0, 0, 1, 1).data;
      const hex = v => v.toString(16).padStart(2, '0');
      let st = {z: 1, x: 0, y: 0, bg: px[3] < 128 ? '#ffffff' : '#' + hex(px[0]) + hex(px[1]) + hex(px[2])};
      const ov = document.createElement('div');
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Ajustar logo');
      ov.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px';
      ov.innerHTML = `<div style="background:var(--bg);color:var(--ink);border-radius:18px;padding:20px;width:min(340px,100%);text-align:center">
        <h3 style="margin:0 0 4px;font-size:20px">Ajusta tu logo</h3>
        <p class="muted" style="margin:0 0 14px;font-size:14px">Arrastra para moverlo y usa la barra para el tamaño.</p>
        <canvas width="${T}" height="${T}" style="width:220px;height:220px;border-radius:50%;touch-action:none;cursor:grab;box-shadow:0 0 0 1px var(--line);display:block;margin:0 auto"></canvas>
        <label class="field" style="margin:16px 0 8px;text-align:left">Tamaño<input type="range" min="0.4" max="3" step="0.01" value="1" style="min-height:auto;padding:0;border:0"></label>
        <label class="field" style="margin:0 0 16px;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:10px">Color de fondo<input type="color" value="${st.bg}" style="width:56px;min-height:38px;padding:2px;margin:0"></label>
        <div style="display:flex;gap:10px;justify-content:center"><button class="btn small" type="button" data-x="no">Cancelar</button><button class="btn small" type="button" data-x="centrar">Centrar</button><button class="btn main small" type="button" data-x="si">Guardar</button></div></div>`;
      document.body.appendChild(ov);
      const cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), rg = ov.querySelector('input[type=range]'), co = ov.querySelector('input[type=color]');
      const dibujar = () => {
        cx.fillStyle = st.bg; cx.fillRect(0, 0, T, T);
        const k = base * st.z, w = W * k, h = H * k;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(img, (T - w) / 2 + st.x, (T - h) / 2 + st.y, w, h);
      };
      dibujar();
      rg.oninput = () => { st.z = Number(rg.value); dibujar(); };
      co.oninput = () => { st.bg = co.value; dibujar(); };
      let arr = null;
      cv.onpointerdown = e => { arr = {px: e.clientX, py: e.clientY, x: st.x, y: st.y}; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
      cv.onpointermove = e => { if (!arr) return; const f = T / cv.clientWidth; st.x = arr.x + (e.clientX - arr.px) * f; st.y = arr.y + (e.clientY - arr.py) * f; dibujar(); };
      cv.onpointerup = cv.onpointercancel = () => { arr = null; cv.style.cursor = 'grab'; };
      cv.onwheel = e => { e.preventDefault(); st.z = Math.min(3, Math.max(0.4, st.z * (e.deltaY < 0 ? 1.05 : 0.95))); rg.value = st.z; dibujar(); };
      const cerrar = v => { ov.remove(); URL.revokeObjectURL(url); ok(v); };
      ov.onclick = e => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        if (b.dataset.x === 'no') cerrar(null);
        else if (b.dataset.x === 'centrar') { st.x = 0; st.y = 0; st.z = 1; rg.value = 1; dibujar(); }
        else { let d = cv.toDataURL('image/webp', 0.88); if (!/^data:image\/webp/.test(d)) d = cv.toDataURL('image/jpeg', 0.88); cerrar(d); }
      };
      ov.onkeydown = e => { if (e.key === 'Escape') cerrar(null); };
      ov.querySelector('[data-x=si]').focus();
    };
    img.src = url;
  });
  return {logo, editorLogo, achicarLogo, urlPublica, candado, cfg, $, esc, conectar, toast, error, diasDesde, hace, verTel, telInternacional, codigo, iniciales, marca, visto, sinConfig, soloDigitos};
})();
