// Panel del dueño y de los empleados: /panel
{
  const {$, esc, toast, error, marca, iniciales, hace, diasDesde, verTel, codigo} = TP;
  const sb = TP.conectar('tp-panel');
  const S = {user: null, membresias: [], m: null, tab: 'sello', clientes: [], movs: [], opiniones: [], promos: [], equipo: [], solicitudes: [],
    filtro: 'todos', q: '', err: '', modo: 'login', canal: null, pendiente: false, ocupado: false};
  const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const esDueno = () => S.m && S.m.rol === 'dueno';
  const neg = () => S.m && S.m.negocios;
  const enlaceCliente = () => `${TP.urlPublica()}/n/${neg().slug}`;

  // ---------- Pantallas de acceso ----------
  function vistaAcceso() {
    const e = S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '';
    if (S.modo === 'recuperar') return `<div class="wrap"><h2 style="margin:20px 0 12px">Recuperar clave</h2>
      <form id="f-rec">${e}<label class="field" for="em">Tu correo<input id="em" type="email" required autocomplete="email"></label>
      <button class="btn main full" type="submit">Enviarme un enlace</button></form>
      <p style="text-align:center"><button class="btn link" data-act="modo" data-to="login" type="button">Volver</button></p></div>`;
    if (S.modo === 'nueva') return `<div class="wrap"><h2 style="margin:20px 0 12px">Crea tu nueva clave</h2>
      <form id="f-nueva">${e}<label class="field" for="pw1">Nueva clave (mínimo 8 caracteres)<input id="pw1" type="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn main full" type="submit">Guardar clave</button></form></div>`;
    return `<div class="wrap"><div class="pole"></div><h2 style="margin:8px 0 4px">Panel del negocio</h2><p class="muted" style="margin-bottom:16px">Para dueños y empleados.</p>
      <form id="f-login">${e}<label class="field" for="em">Correo<input id="em" type="email" required autocomplete="email" autocapitalize="none"></label>
      <label class="field" for="pw">Clave<input id="pw" type="password" required autocomplete="current-password"></label>
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Entrar</button></form>
      <p style="text-align:center"><button class="btn link" data-act="modo" data-to="recuperar" type="button">Olvidé mi clave</button></p></div>`;
  }

  // ---------- Pestañas del panel ----------
  const tabsDueno = [['inicio', 'Inicio'], ['sello', 'Dar sello'], ['clientes', 'Clientes'], ['promos', 'Promociones'], ['opiniones', 'Opiniones'], ['equipo', 'Equipo'], ['qr', 'Mi QR'], ['config', 'Configuración']];
  const tabsEmpleado = [['sello', 'Dar sello'], ['clientes', 'Clientes']];

  function fila(c) {
    const meta = neg().sellos_meta, listo = c.sellos >= meta;
    return `<div class="row"><div class="who"><b>${esc(c.nombre)}</b><span>${esc(verTel(c.telefono))} · ${esc(codigo(c.id))} · ${hace(c.ultima_visita)}</span></div>
      <div class="prog">${Math.min(c.sellos, meta)} de ${meta} sellos<i><s style="width:${Math.min(100, c.sellos / meta * 100)}%"></s></i></div>
      ${listo ? `<button class="btn main small" data-act="canjear" data-id="${esc(c.id)}" type="button">Canjear premio</button>` : `<button class="btn main small" data-act="sello" data-id="${esc(c.id)}" type="button">+1 sello</button><button class="btn small" data-act="reponer" data-id="${esc(c.id)}" type="button" title="Para un sello que se olvidó dar en una visita anterior">Reponer sello</button>`}</div>`;
  }
  function listaSello() {
    const k = S.q.trim().toLowerCase(), kd = k.replace(/\D/g, '');
    if (!S.clientes.length) return '<p class="muted">Aún no hay clientes. Cuando un cliente escanee el QR y cree su tarjeta, aparecerá aquí.</p>';
    let l = S.clientes.filter(c => !k || c.nombre.toLowerCase().includes(k) || (kd.length >= 3 && TP.soloDigitos(c.telefono).includes(kd)) || codigo(c.id).toLowerCase().includes(k));
    if (!k) l = [...l].sort((a, b) => new Date(b.ultima_visita || b.created_at) - new Date(a.ultima_visita || a.created_at)).slice(0, 8);
    return l.length ? l.map(fila).join('') : '<p class="muted">Ningún cliente coincide.</p>';
  }

  // Clientes que piden usar su tarjeta en un celular nuevo
  function bloqueSolicitudes() {
    if (!S.solicitudes.length) return '';
    return `<div class="card" style="border:2px solid var(--brand);margin-bottom:18px"><h3>${S.solicitudes.length === 1 ? '1 cliente necesita recuperar su tarjeta' : `${S.solicitudes.length} clientes necesitan recuperar su tarjeta`}</h3>
      <p class="muted">Pasa cuando un cliente olvidó su contraseña. Confirma solo si la persona está en el local y es quien dice ser. Al aprobar, su tarjeta pasa a su celular con todos sus sellos y el cliente crea una contraseña nueva.</p>
      ${S.solicitudes.map(v => { const c = S.clientes.find(x => x.id === v.cliente_id) || {}; return `<div class="row"><div class="who"><b>${esc(c.nombre || 'Cliente')}</b><span>${esc(verTel(c.telefono || ''))} · pidió ${hace(v.created_at)}</span></div>
        <button class="btn main small" data-act="aprobar" data-id="${esc(v.id)}" type="button">Aprobar</button><button class="btn small" data-act="rechazar" data-id="${esc(v.id)}" type="button">Rechazar</button></div>`; }).join('')}</div>`;
  }

  function vistaTab() {
    const n = neg(), cl = S.clientes;
    if (S.tab === 'inicio') {
      const hoy0 = new Date().setHours(0, 0, 0, 0), sem = Array(7).fill(0), dow = new Date().getDay();
      S.movs.filter(m => m.tipo === 'sello').forEach(m => { const i = 6 - Math.round((hoy0 - new Date(m.created_at).setHours(0, 0, 0, 0)) / 864e5); if (i >= 0 && i < 7) sem[i]++; });
      const max = Math.max(1, ...sem), volvieron = cl.filter(c => c.visitas >= 2).length, premios = cl.reduce((a, c) => a + c.premios, 0);
      const nombre = id => (cl.find(c => c.id === id) || {}).nombre || 'Cliente';
      const quien = uid => { if (!uid) return ''; if (uid === S.user.id) return ' · por ti'; const e = S.equipo.find(x => x.user_id === uid); return e ? ` · por ${e.nombre || e.email}` : ''; };
      const txt = m => m.tipo === 'registro' ? `${nombre(m.cliente_id)} creó su tarjeta` : m.tipo === 'sello' ? `${nombre(m.cliente_id)} recibió un sello` : m.tipo === 'reposicion' ? `${nombre(m.cliente_id)} recibió un sello repuesto (olvidado)${quien(m.user_id)}` : `${nombre(m.cliente_id)} canjeó su premio`;
      return `<h2>Así va tu negocio</h2>
        <div class="kpis"><div class="kpi"><b>${cl.length}</b><span>clientes registrados</span></div><div class="kpi"><b>${sem.reduce((a, b) => a + b, 0)}</b><span>sellos en 7 días</span></div>
        <div class="kpi"><b>${cl.length ? Math.round(volvieron / cl.length * 100) : 0}%</b><span>volvieron más de una vez</span></div><div class="kpi"><b>${premios}</b><span>premios canjeados</span></div></div>
        <div class="grid2"><div><h3 style="font-size:20px;margin-bottom:10px">Sellos por día</h3><div class="bars">${sem.map((v, i) => `<div class="bar ${i === 6 ? 'today' : ''}"><span>${i === 6 ? 'hoy' : DIAS[(dow - 6 + i + 7) % 7]}</span><i style="width:${v / max * 100}%"></i><em>${v}</em></div>`).join('')}</div></div>
        <div><h3 style="font-size:20px;margin-bottom:4px">Actividad reciente</h3><ul class="list">${S.movs.slice(0, 8).map(m => `<li><span>${esc(txt(m))}</span><span>${hace(m.created_at)}</span></li>`).join('') || '<li>Sin actividad todavía.</li>'}</ul></div></div>`;
    }
    if (S.tab === 'sello') return `${bloqueSolicitudes()}<h2>Dar sello</h2><p class="muted">Busca al cliente por nombre, celular o el código de su tarjeta. Cada cliente puede recibir un sello por día. Si a un cliente se le olvidó dar el sello en una visita anterior, usa <b>Reponer sello</b>.</p>
      <label class="field" for="q" style="margin-top:12px">Buscar cliente<input id="q" type="search" value="${esc(S.q)}" placeholder="Nombre, celular o código" autocomplete="off"></label><div id="lista">${listaSello()}</div>`;
    if (S.tab === 'clientes') {
      const inact = cl.filter(c => { const d = diasDesde(c.ultima_visita); return d == null || d >= 30; });
      const l = S.filtro === 'inactivos' ? inact : cl;
      return `<h2>Clientes</h2><div class="chips"><button class="chip" data-act="filtro" data-to="todos" aria-pressed="${S.filtro === 'todos'}" type="button">Todos (${cl.length})</button><button class="chip" data-act="filtro" data-to="inactivos" aria-pressed="${S.filtro === 'inactivos'}" type="button">No vienen hace 30 días o más (${inact.length})</button></div>
        ${S.filtro === 'inactivos' && inact.length && esDueno() ? `<div class="note">Mándales una promoción desde tu WhatsApp Business, solo a quienes aceptaron recibirlas. <button class="btn main small" style="margin-left:6px" data-act="copiar" type="button">Copiar mensaje sugerido</button></div>` : ''}
        <div class="scroll"><table class="stack"><thead><tr><th>Nombre</th><th>Celular</th><th class="n">Visitas</th><th class="n">Sellos</th><th>Última visita</th>${esDueno() ? '<th></th>' : ''}</tr></thead><tbody>
        ${[...l].sort((a, b) => new Date(b.ultima_visita || 0) - new Date(a.ultima_visita || 0)).map(c => `<tr><td data-l="Nombre">${esc(c.nombre)}</td><td data-l="Celular" style="white-space:nowrap">${esc(verTel(c.telefono))}</td><td class="n" data-l="Visitas">${c.visitas}</td><td class="n" data-l="Sellos">${Math.min(c.sellos, n.sellos_meta)}/${n.sellos_meta}</td><td data-l="Última visita">${hace(c.ultima_visita)}</td>${esDueno() ? `<td data-l=""><button class="btn small" data-act="borrar" data-id="${esc(c.id)}" type="button">Borrar</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="6">Sin clientes.</td></tr>`}</tbody></table></div>
        ${esDueno() ? '<p class="muted">Borra a un cliente solo si te pide eliminar sus datos. Se pierde su tarjeta.</p>' : ''}`;
    }
    if (S.tab === 'promos') return `<h2>Promociones</h2><p class="muted">Lo que publiques aparece al instante en la tarjeta de tus clientes.</p>
      <form id="f-promo" style="margin-top:14px"><label class="field" for="pt">Título<input id="pt" required maxlength="100" placeholder="Ej. 2x1 en cortes los lunes"></label><label class="field" for="pd">Detalle<input id="pd" maxlength="300" placeholder="Condiciones y horario"></label><button class="btn main" type="submit">Publicar promoción</button></form>
      <ul class="list" style="margin-top:16px">${S.promos.map(p => `<li><span><b>${esc(p.titulo)}</b> ${p.activa ? '' : '<span class="tag">pausada</span>'}<br>${esc(p.detalle || '')}</span><span style="display:flex;gap:6px"><button class="btn small" data-act="pausar" data-id="${esc(p.id)}" data-on="${p.activa ? 0 : 1}" type="button">${p.activa ? 'Pausar' : 'Activar'}</button><button class="btn small" data-act="quitarpromo" data-id="${esc(p.id)}" type="button">Borrar</button></span></li>`).join('')}</ul>`;
    if (S.tab === 'opiniones') return `<h2>Opiniones privadas</h2><p class="muted">Comentarios que tus clientes te dejaron solo a ti. Las reseñas públicas están en tu perfil de Google.</p>
      <ul class="list" style="margin-top:12px">${S.opiniones.map(o => `<li><span><b>${o.cliente_id ? esc((cl.find(c => c.id === o.cliente_id) || {}).nombre || 'Cliente') : 'Anónimo'}:</b> ${esc(o.texto)}</span><span>${hace(o.created_at)}</span></li>`).join('') || '<li>Aún no hay comentarios.</li>'}</ul>`;
    if (S.tab === 'equipo') return `<h2>Equipo</h2><p class="muted">Los empleados solo pueden dar sellos, canjear premios y ver la lista de clientes.</p>
      <ul class="list" style="margin:12px 0 20px">${S.equipo.map(m => `<li><span><b>${esc(m.nombre || m.email || 'Usuario')}</b> <span class="tag">${m.rol === 'dueno' ? 'Dueño' : 'Empleado'}</span><br>${esc(m.email || '')}</span>${m.rol === 'empleado' ? `<button class="btn small" data-act="quitarmiembro" data-id="${esc(m.user_id)}" type="button">Quitar</button>` : '<span></span>'}</li>`).join('')}</ul>
      <h3 style="font-size:20px;margin-bottom:8px">Agregar empleado</h3>
      <div class="note">Primero el administrador del sistema le crea la cuenta con su correo. Después lo agregas aquí.</div>
      <form id="f-emp"><label class="field" for="en">Nombre<input id="en" required></label><label class="field" for="ee">Correo de su cuenta<input id="ee" type="email" required autocapitalize="none"></label><button class="btn main" type="submit">Agregar al equipo</button></form>`;
    if (S.tab === 'qr') return `<h2>Tu código QR</h2><p class="muted">Este es el enlace de tu tarjeta de puntos. Imprímelo en las tarjetas y en el hablador de la caja, y compártelo en tus redes y en tu estado de WhatsApp.</p>
      <div class="card" style="margin-top:14px;text-align:center"><div class="qrbox" id="qr"></div><p style="word-break:break-all"><b>${esc(enlaceCliente())}</b></p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn main small" data-act="copiarenlace" type="button">Copiar enlace</button><a class="btn small" id="bajarqr" style="display:inline-grid;place-items:center;text-decoration:none" download="qr-${esc(n.slug)}.png" href="#">Descargar QR</a></div></div>`;
    const colores = [['Rojo', '#d7263d'], ['Azul', '#1f4fbf'], ['Negro', '#1c1c1e'], ['Verde', '#1d7a4a'], ['Cobre', '#b5651d'], ['Morado', '#6b3fa0']];
    return `<h2 style="margin-bottom:12px">Configuración</h2><form id="f-cfg">
      <label class="field" for="cn">Nombre del negocio<input id="cn" required maxlength="80" value="${esc(n.nombre)}"></label>
      <span class="field" style="margin-bottom:6px">Logo</span>
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;flex-wrap:wrap">${TP.logo(n)}
        <label class="btn small" for="logofile" style="display:inline-grid;place-items:center;cursor:pointer">${n.logo ? 'Cambiar logo' : 'Subir logo'}<input id="logofile" type="file" accept="image/*" style="position:absolute;width:1px;height:1px;opacity:0"></label>
        ${n.logo ? '<button class="btn small" data-act="quitarlogo" type="button">Quitar</button>' : ''}</div>
      <p class="muted" style="margin:-8px 0 14px">Al subirlo puedes acomodarlo y ajustar el tamaño. Tus clientes lo verán en su tarjeta.</p>
      <span class="field" style="margin-bottom:0">Color de la marca</span><div class="swatches">${colores.map(([t, v]) => `<button class="sw" type="button" data-act="color" data-to="${v}" aria-label="${t}" aria-pressed="${n.color === v}" style="background:${v}"></button>`).join('')}</div>
      <div class="grid2" style="gap:0 16px"><label class="field" for="cm">Sellos para el premio<select id="cm">${[5, 6, 7, 8, 9, 10, 12, 15].map(x => `<option ${x === n.sellos_meta ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field" for="cp">Premio<input id="cp" required maxlength="80" value="${esc(n.premio)}"></label></div>
      <label class="field" for="cg">Enlace para reseñas de Google<input id="cg" type="url" placeholder="https://g.page/r/..." value="${esc(n.google_url || '')}"></label>
      <p class="muted" style="margin:-6px 0 14px">Lo encuentras en tu perfil de Google Business, en "Pedir reseñas" o "Compartir perfil".</p>
      <button class="btn main" type="submit">Guardar cambios</button></form>`;
  }

  function vistaPanel() {
    if (!S.m) return `<div class="wrap"><h2 style="margin-top:20px">Tu cuenta no está asociada a ningún negocio</h2><p class="muted">Pídele al administrador que te agregue. Entraste como ${esc(S.user.email)}.</p><p><button class="btn" data-act="salir" type="button">Cerrar sesión</button></p></div>`;
    const tabs = esDueno() ? tabsDueno : tabsEmpleado;
    if (!tabs.some(t => t[0] === S.tab)) S.tab = 'sello';
    const n = neg();
    const selector = S.membresias.length > 1 ? `<label class="field" for="negsel" style="margin:0 0 10px">Negocio<select id="negsel">${S.membresias.map(m => `<option value="${esc(m.negocio_id)}" ${m.negocio_id === S.m.negocio_id ? 'selected' : ''}>${esc(m.negocios.nombre)}</option>`).join('')}</select></label>` : '';
    const bloqueo = n.activo ? '' : `<div class="bloqueo" role="alertdialog" aria-modal="true" aria-labelledby="bq-t"><div><div class="candado">${TP.candado}</div><h2 id="bq-t">Tu cuenta está en pausa</h2>
      <p style="font-size:16px;margin:0 0 10px">Por el momento, el panel de <b>${esc(n.nombre)}</b> está pausado temporalmente, así que no es posible dar sellos ni hacer cambios.</p>
      <p class="muted" style="font-size:15px">No te preocupes: tus clientes y sus sellos están guardados y seguros. Para volver a activar tu cuenta, comunícate con nosotros y con gusto te ayudamos.</p>
      ${TP.cfg.SOPORTE_WHATSAPP ? `<a class="btn main full" style="display:grid;place-items:center;text-decoration:none;margin-top:14px" href="https://wa.me/${esc(TP.soloDigitos(TP.cfg.SOPORTE_WHATSAPP))}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>` : ''}
      <button class="btn full" style="margin-top:14px" data-act="salir" type="button">Cerrar sesión</button></div></div>`;
    return `${bloqueo}<div class="wrap wide ${n.activo ? '' : 'bloqueado'}" ${n.activo ? '' : 'inert'}><div class="biz">${TP.logo(n)}<div class="sp"><b>${esc(n.nombre)}</b><small>${esDueno() ? 'Panel del dueño' : 'Panel del empleado'}${n.activo ? '' : ' · en pausa'}</small></div><button class="btn small" data-act="salir" type="button">Salir</button></div>
      ${selector}<nav class="pnav">${tabs.map(([k, l]) => `<button type="button" data-act="tab" data-to="${k}" aria-current="${S.tab === k}">${l}${k === 'sello' && S.solicitudes.length ? ` <span class="tag" style="background:var(--brand);color:#fff">${S.solicitudes.length}</span>` : ''}</button>`).join('')}</nav>${vistaTab()}</div>`;
  }

  function pintar(forzar) {
    const a = document.activeElement;
    if (!forzar && a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.id !== 'q') { S.pendiente = true; return; }
    S.pendiente = false;
    if (neg()) marca(neg().color);
    $('#root').innerHTML = S.user && S.modo !== 'nueva' ? vistaPanel() : vistaAcceso();
    if (S.tab === 'qr' && neg() && $('#qr') && window.QRCode) {
      new QRCode($('#qr'), {text: enlaceCliente(), width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M});
      setTimeout(() => { const c = $('#qr canvas'); if (c && $('#bajarqr')) $('#bajarqr').href = c.toDataURL('image/png'); }, 100);
    }
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (S.pendiente) pintar(); }, 0));

  // ---------- Datos ----------
  async function cargarMembresias() {
    const {data, error: e} = await sb.from('miembros').select('rol,negocio_id,negocios(id,slug,nombre,color,sellos_meta,premio,google_url,activo,logo)').eq('user_id', S.user.id);
    if (e) { toast(error(e)); return; }
    S.membresias = (data || []).filter(m => m.negocios);
    let guardado = null;
    try { guardado = localStorage.getItem('tp-negocio'); } catch (x) {}
    // Abrir de preferencia un negocio activo, para no quedar atrapado en uno suspendido
    const activos = S.membresias.filter(m => m.negocios.activo);
    S.m = activos.find(m => m.negocio_id === guardado) || activos[0] || S.membresias.find(m => m.negocio_id === guardado) || S.membresias[0] || null;
    if (S.m) { S.tab = esDueno() ? 'inicio' : 'sello'; await cargarTodo(); escuchar(); }
    if (!S.vigiaSol) S.vigiaSol = setInterval(async () => {
      if (document.hidden || !S.m || !S.user) return;
      const antes = S.solicitudes.map(v => v.id).join();
      await cargarSolicitudes();
      if (S.solicitudes.map(v => v.id).join() !== antes) {
        if (S.solicitudes.some(v => !antes.includes(v.id))) { await cargarClientes(); toast('Un cliente necesita recuperar su tarjeta. Míralo en Dar sello.'); }
        pintar();
      }
    }, 10000);
    if (!S.vigia) S.vigia = setInterval(async () => {
      if (document.hidden || !S.m || !S.user) return;
      const antes = neg().activo; await refrescarNegocio();
      if (neg().activo !== antes) pintar(true);
    }, 60000);
    pintar(true);
  }
  async function cargarClientes() {
    const {data} = await sb.from('clientes').select('*').eq('negocio_id', S.m.negocio_id).order('created_at', {ascending: false}).limit(2000);
    S.clientes = data || [];
  }
  async function cargarSolicitudes() {
    if (!S.m) return;
    const {data} = await sb.from('vinculaciones').select('id,cliente_id,created_at').eq('negocio_id', S.m.negocio_id).eq('estado', 'pendiente').order('created_at', {ascending: true});
    S.solicitudes = data || [];
  }
  async function cargarTodo() {
    const id = S.m.negocio_id, desde = new Date(Date.now() - 8 * 864e5).toISOString();
    await cargarClientes();
    const [m, o, p, eq] = await Promise.all([
      sb.from('movimientos').select('tipo,cliente_id,user_id,created_at').eq('negocio_id', id).gte('created_at', desde).order('created_at', {ascending: false}).limit(1000),
      esDueno() ? sb.from('opiniones').select('texto,cliente_id,created_at').eq('negocio_id', id).order('created_at', {ascending: false}).limit(100) : {data: []},
      esDueno() ? sb.from('promociones').select('*').eq('negocio_id', id).order('created_at', {ascending: false}) : {data: []},
      esDueno() ? sb.from('miembros').select('user_id,rol,nombre,email').eq('negocio_id', id) : {data: []}
    ]);
    S.movs = m.data || []; S.opiniones = o.data || []; S.promos = p.data || []; S.equipo = eq.data || [];
    await cargarSolicitudes();
  }
  function escuchar() {
    if (S.canal) sb.removeChannel(S.canal);
    S.canal = sb.channel('panel-' + S.m.negocio_id)
      .on('postgres_changes', {event: '*', schema: 'public', table: 'clientes', filter: 'negocio_id=eq.' + S.m.negocio_id}, async () => {
        await cargarClientes();
        if (S.tab === 'sello' && $('#lista')) $('#lista').innerHTML = listaSello(); else pintar();
      }).subscribe();
  }
  async function refrescarNegocio() {
    const {data} = await sb.from('negocios').select('id,slug,nombre,color,sellos_meta,premio,google_url,activo,logo').eq('id', S.m.negocio_id).single();
    if (data) { S.m = {...S.m, negocios: data}; S.membresias = S.membresias.map(m => m.negocio_id === S.m.negocio_id ? S.m : m); }
  }

  // ---------- Acciones ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, id = b.dataset.id;
    try {
      if (a === 'modo') { S.modo = b.dataset.to; S.err = ''; }
      else if (a === 'tab') S.tab = b.dataset.to;
      else if (a === 'filtro') S.filtro = b.dataset.to;
      else if (a === 'salir') { await sb.auth.signOut(); if (S.canal) sb.removeChannel(S.canal); Object.assign(S, {user: null, m: null, membresias: [], canal: null, modo: 'login'}); }
      else if (a === 'sello' || a === 'canjear') {
        b.disabled = true;
        const {data, error: x} = await sb.rpc(a === 'sello' ? 'dar_sello' : 'canjear_premio', {p_cliente: id});
        if (x) throw x;
        const i = S.clientes.findIndex(c => c.id === id); if (i >= 0) S.clientes[i] = data;
        S.movs.unshift({tipo: a === 'sello' ? 'sello' : 'canje', cliente_id: id, created_at: new Date().toISOString()});
        toast(a === 'sello' ? `Sello agregado a ${data.nombre}.` : `Premio canjeado a ${data.nombre}. Su tarjeta vuelve a empezar.`);
        if ($('#lista')) { $('#lista').innerHTML = listaSello(); return; }
      }
      else if (a === 'aprobar' || a === 'rechazar') {
        b.disabled = true;
        const {error: x} = await sb.rpc(a === 'aprobar' ? 'aprobar_vinculacion' : 'rechazar_vinculacion', {p_id: id});
        if (x) throw x;
        await cargarSolicitudes();
        toast(a === 'aprobar' ? 'Listo. La tarjeta ya está en el celular del cliente.' : 'Solicitud rechazada.');
      }
      else if (a === 'reponer') {
        if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Reponer? Toca otra vez'; return; }
        b.disabled = true;
        const {data, error: x} = await sb.rpc('reponer_sello', {p_cliente: id});
        if (x) throw x;
        const i = S.clientes.findIndex(c => c.id === id); if (i >= 0) S.clientes[i] = data;
        S.movs.unshift({tipo: 'reposicion', cliente_id: id, user_id: S.user.id, created_at: new Date().toISOString()});
        toast(`Sello repuesto a ${data.nombre}.`);
        if ($('#lista')) { $('#lista').innerHTML = listaSello(); return; }
      }
      else if (a === 'borrar') {
        if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; }
        const {error: x} = await sb.from('clientes').delete().eq('id', id); if (x) throw x;
        S.clientes = S.clientes.filter(c => c.id !== id); toast('Cliente borrado.');
      }
      else if (a === 'pausar') { const {error: x} = await sb.from('promociones').update({activa: b.dataset.on === '1'}).eq('id', id); if (x) throw x; const p = S.promos.find(z => z.id === id); if (p) p.activa = b.dataset.on === '1'; }
      else if (a === 'quitarpromo') { const {error: x} = await sb.from('promociones').delete().eq('id', id); if (x) throw x; S.promos = S.promos.filter(z => z.id !== id); }
      else if (a === 'quitarmiembro') { const {error: x} = await sb.rpc('quitar_miembro', {p_negocio: S.m.negocio_id, p_user: id}); if (x) throw x; S.equipo = S.equipo.filter(m => m.user_id !== id); toast('Empleado quitado.'); }
      else if (a === 'quitarlogo') { const {error: x} = await sb.from('negocios').update({logo: null}).eq('id', S.m.negocio_id); if (x) throw x; await refrescarNegocio(); toast('Logo quitado.'); }
      else if (a === 'color') { const {error: x} = await sb.from('negocios').update({color: b.dataset.to}).eq('id', S.m.negocio_id); if (x) throw x; await refrescarNegocio(); }
      else if (a === 'copiar') { await navigator.clipboard.writeText(`Hola, te extrañamos en ${neg().nombre}. Esta semana tu visita tiene 20% de descuento y te damos doble sello. ¡Te esperamos!`); toast('Mensaje copiado. Pégalo en tu WhatsApp Business.'); return; }
      else if (a === 'copiarenlace') { await navigator.clipboard.writeText(enlaceCliente()); toast('Enlace copiado.'); return; }
      else return;
    } catch (x) { toast(error(x)); if (b) b.disabled = false; if (/suspendido/i.test(x && x.message || '')) await refrescarNegocio(); }
    pintar(true);
  });

  document.addEventListener('change', async e => {
    if (e.target.id === 'logofile') {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      try {
        e.target.value = '';
        const d = await TP.editorLogo(file); if (!d) return;
        toast('Guardando logo…');
        const {error: x} = await sb.from('negocios').update({logo: d}).eq('id', S.m.negocio_id); if (x) throw x;
        await refrescarNegocio(); toast('Logo guardado.'); pintar(true);
      } catch (x) { toast(error(x)); }
      return;
    }
    if (e.target.id === 'negsel' || e.target.id === 'negsel2') {
      S.m = S.membresias.find(m => m.negocio_id === e.target.value) || S.m;
      try { localStorage.setItem('tp-negocio', S.m.negocio_id); } catch (x) {}
      S.tab = esDueno() ? 'inicio' : 'sello';
      await cargarTodo(); escuchar(); pintar(true);
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; $('#lista').innerHTML = listaSello(); } });

  document.addEventListener('submit', async e => {
    e.preventDefault();
    const v = Object.fromEntries([...e.target.elements].filter(x => x.id).map(x => [x.id, x.value]));
    const f = e.target.id; S.err = '';
    try {
      if (f === 'f-login') {
        S.ocupado = true;
        const {data, error: x} = await sb.auth.signInWithPassword({email: v.em.trim(), password: v.pw});
        S.ocupado = false;
        if (x) throw x;
        S.user = data.user; await cargarMembresias(); return;
      }
      if (f === 'f-rec') {
        const {error: x} = await sb.auth.resetPasswordForEmail(v.em.trim(), {redirectTo: TP.urlPublica() + '/panel'});
        if (x) throw x;
        S.modo = 'login'; toast('Si el correo existe, te llegará un enlace para crear una nueva clave.');
      }
      if (f === 'f-nueva') {
        const {error: x} = await sb.auth.updateUser({password: v.pw1});
        if (x) throw x;
        S.modo = 'login'; toast('Clave guardada.');
        const {data: {session}} = await sb.auth.getSession();
        if (session) { S.user = session.user; await cargarMembresias(); return; }
      }
      if (f === 'f-promo') {
        const {data, error: x} = await sb.from('promociones').insert({negocio_id: S.m.negocio_id, titulo: v.pt.trim(), detalle: v.pd.trim() || null}).select().single();
        if (x) throw x;
        S.promos.unshift(data); toast('Promoción publicada.');
      }
      if (f === 'f-emp') {
        const {error: x} = await sb.rpc('agregar_miembro', {p_negocio: S.m.negocio_id, p_email: v.ee.trim(), p_rol: 'empleado', p_nombre: v.en.trim()});
        if (x) throw x;
        const {data} = await sb.from('miembros').select('user_id,rol,nombre,email').eq('negocio_id', S.m.negocio_id);
        S.equipo = data || []; toast('Empleado agregado. Ya puede entrar al panel con su correo y clave.');
      }
      if (f === 'f-cfg') {
        const g = v.cg.trim();
        if (g && !g.startsWith('https://')) throw new Error('El enlace de Google debe empezar por https://');
        const {error: x} = await sb.from('negocios').update({nombre: v.cn.trim(), sellos_meta: Number(v.cm), premio: v.cp.trim(), google_url: g || null}).eq('id', S.m.negocio_id);
        if (x) throw x;
        await refrescarNegocio(); toast('Cambios guardados.');
      }
    } catch (x) { S.ocupado = false; S.err = error(x); if (S.user) toast(S.err); }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    pintar(true);
  });

  (async () => {
    if (!sb) { $('#root').innerHTML = TP.sinConfig; return; }
    if (/type=recovery/.test(location.hash)) S.modo = 'nueva';
    sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { S.modo = 'nueva'; pintar(true); } });
    const {data: {session}} = await sb.auth.getSession();
    if (session && S.modo !== 'nueva') { S.user = session.user; await cargarMembresias(); }
    else pintar(true);
  })();
}
