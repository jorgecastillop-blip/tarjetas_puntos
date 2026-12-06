// Tu panel de administrador: /admin
{
  const {$, esc, toast, error} = TP;
  const sb = TP.conectar('tp-admin');
  const S = {user: null, admin: false, negocios: [], conteo: {}, err: '', qr: null, borrar: null, suspender: null};
  const aSlug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

  function vista() {
    const e = S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '';
    if (!S.user) return `<div class="wrap"><div class="pole"></div><h2 style="margin:8px 0 16px">Administrador</h2>
      <form id="f-login">${e}<label class="field" for="em">Correo<input id="em" type="email" required autocomplete="email" autocapitalize="none"></label>
      <label class="field" for="pw">Clave<input id="pw" type="password" required autocomplete="current-password"></label>
      <button class="btn main full" type="submit">Entrar</button></form></div>`;
    if (!S.admin) return `<div class="wrap"><h2 style="margin-top:20px">Esta cuenta no es administradora</h2><p class="muted">${esc(S.user.email)}. Revisa el paso de la guía donde te agregas a la tabla admins.</p><button class="btn" data-act="salir" type="button">Salir</button></div>`;
    const base = location.origin + '/n/';
    return `<div class="wrap wide"><div class="biz"><div class="sp"><b>Administrador</b><small>${esc(S.user.email)}</small></div><button class="btn small" data-act="salir" type="button">Salir</button></div>
      <div class="grid2" style="align-items:start">
      <div><h2 style="margin-bottom:12px">Nuevo negocio</h2>
        <div class="note">Antes, crea la cuenta del dueño en Supabase: Authentication › Users › Add user, con su correo y una clave temporal.</div>
        <form id="f-neg">${e}<label class="field" for="nn">Nombre del negocio<input id="nn" required maxlength="80" placeholder="Barbería El Parche"></label>
        <label class="field" for="ns">Dirección web<input id="ns" required pattern="[a-z0-9-]{3,60}" placeholder="barberia-el-parche"></label>
        <p class="muted" style="margin:-8px 0 14px">Quedará como ${esc(base)}<b id="vs">…</b></p>
        <label class="field" for="nd">Correo del dueño (opcional)<input id="nd" type="email" autocapitalize="none"></label>
        <label class="field" for="nc">Color<input id="nc" type="color" value="#d7263d" style="padding:4px;height:48px"></label>
        <button class="btn main" type="submit">Crear negocio</button></form></div>
      <div><h2 style="margin-bottom:12px">Negocios (${S.negocios.length})</h2>
        ${S.negocios.map(n => `<div class="card"><h3>${esc(n.nombre)} ${n.activo ? '' : '<span class="tag">suspendido</span>'}</h3>
          <p class="muted" style="word-break:break-all">${esc(base + n.slug)}</p><p class="muted">${S.conteo[n.id] || 0} ${(S.conteo[n.id] || 0) === 1 ? 'cliente' : 'clientes'}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn small" data-act="qr" data-id="${esc(n.id)}" type="button">Ver QR</button>
          <button class="btn small ${n.activo ? '' : 'main'}" data-act="activo" data-id="${esc(n.id)}" data-on="${n.activo ? 0 : 1}" type="button">${n.activo ? 'Suspender' : 'Reactivar'}</button>
          <button class="btn small" data-act="eliminar" data-id="${esc(n.id)}" type="button" style="color:var(--bad)">Eliminar</button></div>
          ${S.suspender === n.id ? `<div class="peligro"><b>¿Suspender ${esc(n.nombre)}?</b><p class="muted">El dueño y los empleados verán su panel bloqueado y los clientes verán el programa pausado. No se borra nada: puedes reactivarlo cuando quieras.</p><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn small rojo" data-act="suspender-si" data-id="${esc(n.id)}" type="button">Sí, suspender</button><button class="btn small" data-act="cancelar" type="button">Cancelar</button></div></div>` : ''}
          ${S.borrar === n.id ? `<form class="peligro f-borrar" data-id="${esc(n.id)}"><b>Eliminar ${esc(n.nombre)} para siempre</b><p class="muted">Se borran el negocio, ${(S.conteo[n.id] || 0) === 1 ? 'su cliente' : `sus ${S.conteo[n.id] || 0} clientes`} con sus sellos, las promociones, las opiniones y el equipo. <b>No se puede deshacer.</b></p>
            <label class="field" for="conf-${esc(n.id)}" style="margin:10px 0">Para confirmar, escribe <b>${esc(n.slug)}</b><input id="conf-${esc(n.id)}" name="conf" required autocomplete="off" autocapitalize="none"></label>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small rojo" type="submit">Eliminar para siempre</button><button class="btn small" data-act="cancelar" type="button">Cancelar</button></div></form>` : ''}
          <form class="f-dueno" data-id="${esc(n.id)}" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><input name="email" type="email" required placeholder="Correo de dueño" autocapitalize="none" style="flex:1 1 12em;min-height:40px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);font-size:16px"><button class="btn small" type="submit">Asignar dueño</button></form>
          ${S.qr === n.id ? `<div style="text-align:center;margin-top:12px"><div class="qrbox" id="qr"></div><br><a class="btn small" id="bajarqr" style="display:inline-grid;place-items:center;text-decoration:none" download="qr-${esc(n.slug)}.png" href="#">Descargar QR</a></div>` : ''}</div>`).join('') || '<p class="muted">Aún no hay negocios.</p>'}
      </div></div></div>`;
  }
  function pintar() {
    $('#root').innerHTML = vista();
    const n = S.negocios.find(x => x.id === S.qr);
    if (n && $('#qr') && window.QRCode) {
      new QRCode($('#qr'), {text: location.origin + '/n/' + n.slug, width: 240, height: 240, correctLevel: QRCode.CorrectLevel.M});
      setTimeout(() => { const c = $('#qr canvas'); if (c && $('#bajarqr')) $('#bajarqr').href = c.toDataURL('image/png'); }, 100);
    }
  }
  async function cargar() {
    const {data: es} = await sb.rpc('es_admin');
    S.admin = !!es;
    if (!S.admin) return pintar();
    const {data, error: e} = await sb.from('negocios').select('*').order('created_at', {ascending: false});
    if (e) toast(error(e));
    S.negocios = data || [];
    const {data: cl} = await sb.from('clientes').select('negocio_id').limit(25000);
    S.conteo = {}; (cl || []).forEach(c => { S.conteo[c.negocio_id] = (S.conteo[c.negocio_id] || 0) + 1; });
    pintar();
  }

  document.addEventListener('input', e => {
    if (e.target.id === 'nn' && $('#ns') && !$('#ns').dataset.tocado) { $('#ns').value = aSlug(e.target.value); }
    if (e.target.id === 'ns') { e.target.dataset.tocado = '1'; e.target.value = aSlug(e.target.value); }
    if ($('#vs') && $('#ns')) $('#vs').textContent = $('#ns').value || '…';
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    try {
      if (a === 'salir') { await sb.auth.signOut(); S.user = null; S.admin = false; }
      else if (a === 'qr') S.qr = S.qr === id ? null : id;
      else if (a === 'activo') {
        if (b.dataset.on === '0') { S.suspender = id; S.borrar = null; }
        else { const {error: x} = await sb.rpc('admin_set_activo', {p_negocio: id, p_activo: true}); if (x) throw x; toast('Negocio reactivado. Ya puede usar todo otra vez.'); await cargar(); return; }
      }
      else if (a === 'suspender-si') { const {error: x} = await sb.rpc('admin_set_activo', {p_negocio: id, p_activo: false}); if (x) throw x; S.suspender = null; toast('Negocio suspendido.'); await cargar(); return; }
      else if (a === 'eliminar') { S.borrar = id; S.suspender = null; }
      else if (a === 'cancelar') { S.borrar = null; S.suspender = null; }
    } catch (x) { toast(error(x)); }
    pintar();
  });
  document.addEventListener('submit', async e => {
    e.preventDefault(); S.err = '';
    const f = e.target;
    try {
      if (f.id === 'f-login') {
        const {data, error: x} = await sb.auth.signInWithPassword({email: $('#em').value.trim(), password: $('#pw').value});
        if (x) throw x;
        S.user = data.user; await cargar(); return;
      }
      if (f.id === 'f-neg') {
        const {error: x} = await sb.rpc('admin_crear_negocio', {p_slug: $('#ns').value, p_nombre: $('#nn').value.trim(), p_color: $('#nc').value, p_email_dueno: $('#nd').value.trim()});
        if (x) throw x;
        toast('Negocio creado.'); await cargar(); return;
      }
      if (f.classList.contains('f-borrar')) {
        const {error: x} = await sb.rpc('admin_eliminar_negocio', {p_negocio: f.dataset.id, p_confirmacion: f.conf.value});
        if (x) throw x;
        S.borrar = null; if (S.qr === f.dataset.id) S.qr = null;
        toast('Negocio eliminado.'); await cargar(); return;
      }
      if (f.classList.contains('f-dueno')) {
        const {error: x} = await sb.rpc('agregar_miembro', {p_negocio: f.dataset.id, p_email: f.email.value.trim(), p_rol: 'dueno', p_nombre: null});
        if (x) throw x;
        toast('Dueño asignado.'); f.reset(); return;
      }
    } catch (x) { S.err = error(x); if (S.user) toast(S.err); }
    pintar();
  });

  (async () => {
    if (!sb) { $('#root').innerHTML = TP.sinConfig; return; }
    const {data: {session}} = await sb.auth.getSession();
    if (session) { S.user = session.user; await cargar(); } else pintar();
  })();
}

