// App del cliente: /n/<direccion-del-negocio>
{
  const {$, esc, toast, error, marca, iniciales, visto, codigo, verTel} = TP;
  const sb = TP.conectar('tp-cliente');
  const slug = decodeURIComponent((location.pathname.match(/\/n\/([^/?#]+)/) || [])[1] || new URLSearchParams(location.search).get('n') || '');

  const S = {neg: null, user: null, cli: null, promos: [], paso: 'cargando', tel: '', nom: '', err: '', aviso: '', nuevo: -1, canal: null, ocupado: false, espera: null, sinClave: false, verClave: false};

  const cab = sub => `<div class="biz"><div class="logo">${esc(iniciales(S.neg.nombre))}</div><div class="sp"><b>${esc(S.neg.nombre)}</b><small>${sub}</small></div></div>`;
  const err = () => (S.aviso ? `<p class="note" role="status" style="color:var(--ink)">${esc(S.aviso)}</p>` : '') + (S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '');
  const campoClave = (id, auto) => `<label class="field" for="${id}">Contraseña<span style="display:flex;gap:8px;margin-top:6px"><input id="${id}" type="${S.verClave ? 'text' : 'password'}" required minlength="4" maxlength="50" autocomplete="${auto}" style="margin-top:0;flex:1"><button class="btn small" type="button" data-act="ver" style="min-height:48px">${S.verClave ? 'Ocultar' : 'Ver'}</button></span></label>`;

  function vista() {
    const n = S.neg;
    if (S.paso === 'cargando') return '<div class="wrap"><p class="center">Cargando…</p></div>';
    if (S.paso === 'pausado') return `<div class="wrap bloqueado" inert aria-hidden="true">${cab('Tarjeta de puntos')}<div class="pole"></div><div class="hero"><h1>Tarjeta de puntos</h1><p>Un sello por cada visita.</p></div><div class="stamps">${Array.from({length: 8}, (_, i) => `<div class="stamp ${i < 3 ? 'on' : ''}">${i < 3 ? visto : i + 1}</div>`).join('')}</div></div>
      <div class="bloqueo" role="alertdialog" aria-modal="true" aria-labelledby="bq-t"><div><div class="candado">${TP.candado}</div><h2 id="bq-t">Programa pausado</h2>
      <p class="muted" style="font-size:15px">La tarjeta de puntos de <b>${esc(S.neg.nombre)}</b> está pausada temporalmente.</p>
      <p class="muted">Si ya tienes sellos, siguen guardados. Vuelve a intentarlo más adelante.</p></div></div>`;
    if (S.paso === 'noexiste') return '<div class="wrap"><h2>Negocio no encontrado</h2><p class="muted">Revisa el código QR o pregunta en el negocio.</p></div>';
    if (S.paso === 'bienvenida') return `<div class="wrap">${cab('Tarjeta de puntos')}<div class="pole"></div>
      <div class="hero"><h1>Junta ${n.sellos_meta} sellos y llévate ${esc(n.premio.toLowerCase())}</h1><p>Un sello por cada visita, todo en tu celular.</p></div>
      <button class="btn main full" data-act="paso" data-to="registro" type="button">Crear mi tarjeta</button>
      <button class="btn full" style="margin-top:10px" data-act="paso" data-to="entrar" type="button">Ya tengo tarjeta</button></div>`;
    if (S.paso === 'registro') return `<div class="wrap">${cab('Crea tu tarjeta')}
      <form id="f-reg">${err()}<label class="field" for="nom">Tu nombre<input id="nom" required autocomplete="name" placeholder="Ej. Juan Pérez" value="${esc(S.nom)}"></label>
      <label class="field" for="tel">Tu celular<input id="tel" required inputmode="tel" autocomplete="tel" placeholder="300 123 4567" value="${esc(S.tel)}"></label>
      ${campoClave('clave', 'new-password')}
      <p class="muted" style="margin:-6px 0 14px">Usa una contraseña <b>sencilla que no se te olvide</b>, de mínimo 4 caracteres. La necesitarás solo si cambias de celular.</p>
      <label class="check" for="ok"><input type="checkbox" id="ok" required><span>Autorizo a ${esc(n.nombre)} a guardar mi nombre y celular para manejar mi tarjeta de puntos y enviarme promociones. Puedo pedir que borren mis datos cuando quiera. <a href="/politica?n=${encodeURIComponent(slug)}" target="_blank" rel="noopener">Ver política de tratamiento de datos</a>.</span></label>
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Crear mi tarjeta</button></form>
      <p style="text-align:center;margin-top:14px"><button class="btn link" data-act="paso" data-to="entrar" type="button">¿Ya tienes tarjeta? Entra con tu contraseña</button></p></div>`;
    if (S.paso === 'entrar') return `<div class="wrap">${cab('Entrar a mi tarjeta')}
      <form id="f-entrar">${err()}<label class="field" for="tel">Tu celular<input id="tel" required inputmode="tel" autocomplete="tel" placeholder="300 123 4567" value="${esc(S.tel)}"></label>
      ${campoClave('clave', 'current-password')}
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Entrar</button></form>
      <p style="text-align:center;margin-top:10px"><button class="btn link" data-act="olvide" type="button">Olvidé mi contraseña</button></p>
      <p style="text-align:center"><button class="btn link" data-act="paso" data-to="registro" type="button">No tengo tarjeta, quiero crearla</button></p></div>`;
    if (S.paso === 'pendiente') return `<div class="wrap">${cab('Confirma tu celular')}
      <div class="card" style="text-align:center;padding:22px 18px"><h3 style="font-size:24px">Pide que confirmen tu celular</h3>
      <p style="margin:10px 0 0">Para recuperar tu tarjeta, <b>pídele a alguien de ${esc(n.nombre)} que confirme tu celular</b> en su panel.</p>
      <p class="muted">Apenas lo confirmen, tu tarjeta aparece aquí sola, con todos tus sellos, y podrás crear una contraseña nueva.</p></div>
      <button class="btn main full" data-act="revisar" type="button">Ya me confirmaron</button>
      <p style="text-align:center"><button class="btn link" data-act="cancelar" type="button">Me equivoqué de número</button></p></div>`;
    if (S.paso === 'rechazada') return `<div class="wrap">${cab('Confirma tu celular')}
      <div class="card" style="text-align:center;padding:22px 18px"><h3 style="font-size:24px">No se confirmó tu celular</h3>
      <p class="muted">${esc(n.nombre)} no aprobó pasar la tarjeta a este celular. Habla con ellos en tu próxima visita para revisarlo.</p></div>
      <button class="btn full" data-act="paso" data-to="registro" type="button">Intentar de nuevo</button></div>`;
    const c = S.cli, meta = n.sellos_meta, llenos = Math.min(c.sellos, meta), faltan = meta - c.sellos, listo = faltan <= 0;
    let h = '';
    if (S.paso === 'resena') {
      h = `<h2 style="margin-bottom:12px">¿Cómo te fue en tu visita?</h2>
        <div class="card"><h3>Cuéntaselo a otros</h3><p class="muted">Tu reseña en Google ayuda a que más gente nos encuentre.</p>
        ${n.google_url && n.google_url.startsWith('https://') ? `<a class="btn main full" style="display:grid;place-items:center;margin-top:12px;text-decoration:none" href="${esc(n.google_url)}" target="_blank" rel="noopener" data-act="resenado">Dejar reseña en Google</a>` : '<p class="muted">Pronto podrás dejar tu reseña en Google.</p>'}</div>
        <div class="card"><h3>¿Algo que mejorar?</h3><p class="muted">Escríbenos en privado. Solo lo ve el negocio, y puedes enviarlo sin tu nombre.</p>
        <form id="f-op"><label class="field" for="op" style="margin-top:10px">Tu comentario<textarea id="op" required rows="3" maxlength="1000"></textarea></label>
        <label class="check" for="anon"><input type="checkbox" id="anon" checked><span>Enviar de forma anónima (el negocio no sabrá quién lo escribió)</span></label><button class="btn full" type="submit" ${S.ocupado ? 'disabled' : ''}>Enviar en privado</button></form></div>`;
    } else if (S.paso === 'promos') {
      h = `<h2 style="margin-bottom:12px">Promociones</h2>${S.promos.length ? S.promos.map(p => `<div class="card"><h3>${esc(p.titulo)}</h3>${p.detalle ? `<p class="muted">${esc(p.detalle)}</p>` : ''}</div>`).join('') : '<p class="muted">No hay promociones por ahora.</p>'}`;
    } else {
      h = `<h2 style="font-size:30px">Hola, ${esc(c.nombre.split(' ')[0])}</h2><p class="muted">${listo ? '¡Completaste tu tarjeta!' : `Te ${faltan === 1 ? 'falta 1 sello' : `faltan ${faltan} sellos`} para ${esc(n.premio.toLowerCase())}.`}</p>
        <div class="stamps">${Array.from({length: meta}, (_, i) => `<div class="stamp ${i < llenos ? 'on' : ''} ${i === S.nuevo ? 'new' : ''}">${i < llenos ? visto : i + 1}</div>`).join('')}</div>
        ${listo ? `<div class="coupon"><h3>${esc(n.premio)}</h3><p class="muted">Muestra esta pantalla en la caja para reclamar tu premio.</p></div>` : ''}
        ${S.sinClave ? `<form id="f-clave" class="card" style="border:2px solid var(--brand)"><h3>Crea tu contraseña</h3><p class="muted">Así podrás recuperar tu tarjeta si cambias de celular. Usa algo sencillo que no se te olvide, de mínimo 4 caracteres.</p>${err()}<div style="margin-top:10px">${campoClave('clave', 'new-password')}</div><button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Guardar contraseña</button></form>` : ''}
        ${c.invitar_resena ? `<div class="card"><h3>¿Cómo te fue en tu última visita?</h3><p class="muted">Tu opinión nos ayuda a mejorar.</p><button class="btn main small" style="margin-top:10px" data-act="paso" data-to="resena" type="button">Calificar mi visita</button></div>` : ''}
        <div class="card code"><span class="muted" style="margin:0">Tu código para la caja</span><br><b>${esc(codigo(c.id))}</b><p class="muted">Dile este código o tu número al cajero para sumar tu sello.</p></div>
        <p class="muted">Visitas: ${c.visitas} · Premios canjeados: ${c.premios}</p>
        <p class="muted">Tip: agrega esta página a la pantalla de inicio de tu celular para tener tu tarjeta siempre a mano.</p>
        <p><button class="btn link" data-act="salir" type="button">Salir de este celular</button></p>`;
      S.nuevo = -1;
    }
    return `<div class="wrap">${cab('Mi tarjeta de puntos')}${h}</div>`;
  }

  function pintar() {
    if (S.neg) marca(S.neg.color);
    $('#root').innerHTML = vista();
    const dentro = S.cli && ['tarjeta', 'resena', 'promos'].includes(S.paso);
    $('#tabbar').innerHTML = dentro ? `<nav class="tabbar"><div>${[['tarjeta', 'Mi tarjeta'], ['resena', 'Calificar'], ['promos', 'Promociones']].map(([k, l]) => `<button type="button" data-act="paso" data-to="${k}" aria-current="${S.paso === k}">${l}</button>`).join('')}</div></nav>` : '';
    if (S.neg) document.title = `${S.neg.nombre} · Mi tarjeta`;
  }

  async function cargarCliente() {
    const {data, error: e} = await sb.from('clientes').select('*').eq('negocio_id', S.neg.id).eq('user_id', S.user.id).maybeSingle();
    if (e) { toast(error(e)); return; }
    const antes = S.paso;
    S.cli = data;
    if (data) {
      S.paso = ['resena', 'promos'].includes(S.paso) ? S.paso : 'tarjeta';
      parar(); escuchar(); cargarPromos(); revisarClave();
      if (antes === 'pendiente') toast('¡Listo! Tu tarjeta ya está en este celular. Crea tu contraseña nueva.');
    } else {
      const {data: est} = await sb.rpc('mi_vinculacion', {p_slug: slug});
      S.paso = est === 'pendiente' ? 'pendiente' : (est === 'rechazada' && antes === 'pendiente') ? 'rechazada' : (antes === 'pendiente' ? 'pendiente' : (['registro', 'rechazada'].includes(antes) ? antes : 'bienvenida'));
      if (S.paso === 'pendiente') esperar(); else parar();
    }
    pintar();
  }
  async function revisarClave() {
    const {data} = await sb.rpc('tiene_clave', {p_slug: slug});
    const antes = S.sinClave; S.sinClave = data === false;
    if (S.sinClave !== antes) pintar();
  }
  async function asegurarSesion() {
    let {data: {session}} = await sb.auth.getSession();
    if (!session) {
      const {data: d, error: x} = await sb.auth.signInAnonymously();
      if (x) throw x;
      session = d.session;
    }
    S.user = session.user;
  }
  // Mientras espera la confirmación, revisa cada 5 segundos
  function esperar() { if (!S.espera) S.espera = setInterval(() => { if (!document.hidden) cargarCliente(); }, 5000); }
  function parar() { if (S.espera) { clearInterval(S.espera); S.espera = null; } }
  async function cargarPromos() {
    const {data} = await sb.from('promociones').select('titulo,detalle').eq('negocio_id', S.neg.id).eq('activa', true).order('created_at', {ascending: false});
    S.promos = data || [];
    if (S.paso === 'promos') pintar();
  }
  // Recibe el sello en vivo cuando el negocio lo da
  function aplicar(nuevo) {
    const antes = S.cli ? S.cli.sellos : 0;
    S.cli = nuevo;
    if (nuevo.sellos > antes) {
      S.nuevo = Math.min(nuevo.sellos, S.neg.sellos_meta) - 1;
      S.paso = 'tarjeta';
      toast(nuevo.sellos >= S.neg.sellos_meta ? '¡Completaste tu tarjeta! Reclama tu premio.' : '¡Sumaste un sello!');
    } else if (nuevo.sellos === 0 && antes > 0) toast('¡Disfruta tu premio! Tu tarjeta empieza de nuevo.');
    pintar();
  }
  function escuchar() {
    if (S.canal) return;
    S.canal = sb.channel('cliente-' + S.cli.id)
      .on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'clientes', filter: 'id=eq.' + S.cli.id}, p => aplicar(p.new))
      .subscribe();
    // Respaldo por si el tiempo real se corta: revisa cada 20 segundos
    setInterval(async () => {
      if (document.hidden || !S.cli) return;
      const {data} = await sb.from('clientes').select('*').eq('id', S.cli.id).maybeSingle();
      if (data && (data.sellos !== S.cli.sellos || data.invitar_resena !== S.cli.invitar_resena)) aplicar(data);
    }, 20000);
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'resenado') { sb.rpc('resena_vista', {p_slug: slug}).then(() => { if (S.cli) S.cli = {...S.cli, invitar_resena: false}; }); return; }
    if (a === 'paso') { S.paso = b.dataset.to; S.err = ''; S.aviso = ''; if (S.paso === 'promos') cargarPromos(); }
    if (a === 'ver') {
      const inp = b.parentElement.querySelector('input'); S.verClave = !S.verClave;
      if (inp) { inp.type = S.verClave ? 'text' : 'password'; b.textContent = S.verClave ? 'Ocultar' : 'Ver'; }
      return;
    }
    if (a === 'olvide') {
      const t = $('#tel') ? $('#tel').value.trim() : S.tel;
      if (TP.soloDigitos(t).length < 10) { S.err = 'Escribe primero tu número de celular.'; S.aviso = ''; pintar(); return; }
      S.tel = t;
      try {
        await asegurarSesion();
        const {error: x} = await sb.rpc('solicitar_vinculacion', {p_slug: slug, p_telefono: t});
        if (x) throw x;
        S.err = ''; S.aviso = ''; S.paso = 'pendiente'; esperar();
      } catch (x) { S.err = error(x); }
      pintar(); return;
    }
    if (a === 'revisar') { await cargarCliente(); if (S.paso === 'pendiente') toast('Todavía no lo han confirmado. Pídeselo en la barbería.'); return; }
    if (a === 'cancelar') { await sb.rpc('cancelar_vinculacion', {p_slug: slug}); parar(); S.paso = 'registro'; S.err = ''; }
    if (a === 'salir') {
      if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = 'Para volver a entrar necesitarás tu celular y tu contraseña. Toca otra vez para salir'; return; }
      parar();
      await sb.auth.signOut();
      if (S.canal) { sb.removeChannel(S.canal); S.canal = null; }
      S.user = null; S.cli = null; S.paso = 'bienvenida';
    }
    pintar();
  });

  document.addEventListener('submit', async e => {
    e.preventDefault();
    // Leer lo escrito antes de volver a pintar la pantalla
    const v = Object.fromEntries([...e.target.elements].filter(x => x.id).map(x => [x.id, x.type === 'checkbox' ? x.checked : x.value]));
    S.err = ''; S.ocupado = true; pintar();
    try {
      if (e.target.id === 'f-reg') {
        S.nom = String(v.nom || '').trim(); S.tel = String(v.tel || '').trim();
        if (TP.soloDigitos(S.tel).length < 10) throw new Error('Escribe un celular válido, por ejemplo 300 123 4567.');
        if (String(v.clave || '').length < 4) throw new Error('La contraseña debe tener mínimo 4 caracteres.');
        await asegurarSesion();
        const {data, error: x} = await sb.rpc('registrar_cliente_v3', {p_slug: slug, p_nombre: S.nom, p_telefono: S.tel, p_clave: String(v.clave || ''), p_acepto: !!v.ok});
        if (x) throw x;
        if (data && data.estado === 'ok') {
          S.cli = data.cliente; S.paso = 'tarjeta'; S.sinClave = false; escuchar(); cargarPromos();
          toast('Listo, ya tienes tu tarjeta.');
        } else { S.paso = 'entrar'; S.aviso = 'Ese número ya tiene una tarjeta. Escribe tu contraseña para entrar.'; }
      } else if (e.target.id === 'f-entrar') {
        S.tel = String(v.tel || '').trim();
        if (TP.soloDigitos(S.tel).length < 10) throw new Error('Escribe un celular válido, por ejemplo 300 123 4567.');
        await asegurarSesion();
        const {data, error: x} = await sb.rpc('entrar_cliente', {p_slug: slug, p_telefono: S.tel, p_clave: String(v.clave || '')});
        if (x) throw x;
        if (data.estado === 'ok') {
          S.cli = data.cliente; S.paso = 'tarjeta'; S.aviso = ''; S.sinClave = false; escuchar(); cargarPromos();
          toast('Bienvenido de nuevo.');
        } else if (data.estado === 'sin_clave') { S.aviso = ''; S.paso = 'pendiente'; esperar(); }
        else throw new Error(data.mensaje || 'No se pudo entrar.');
      } else if (e.target.id === 'f-clave') {
        if (String(v.clave || '').length < 4) throw new Error('La contraseña debe tener mínimo 4 caracteres.');
        const {error: x} = await sb.rpc('cambiar_clave', {p_slug: slug, p_clave: String(v.clave || '')});
        if (x) throw x;
        S.sinClave = false; toast('Contraseña guardada. Recuérdala por si cambias de celular.');
      } else if (e.target.id === 'f-op') {
        const {error: x} = await sb.rpc('opinar', {p_slug: slug, p_texto: String(v.op || '').trim(), p_anonimo: !!v.anon});
        if (x) throw x;
        S.cli = {...S.cli, invitar_resena: false}; S.paso = 'tarjeta';
        toast('Gracias. El negocio recibió tu comentario.');
      }
    } catch (x) { S.err = error(x); }
    S.ocupado = false; pintar();
  });

  (async () => {
    if (!sb) { $('#root').innerHTML = TP.sinConfig; return; }
    if (!slug) { S.paso = 'noexiste'; pintar(); return; }
    const {data: neg, error: e} = await sb.from('negocios').select('id,slug,nombre,color,sellos_meta,premio,google_url').eq('slug', slug).maybeSingle();
    if (e) { $('#root').innerHTML = `<div class="wrap"><p class="err">${esc(error(e))}</p></div>`; return; }
    if (!neg) {
      // ¿Existe pero está suspendido?
      const {data: est} = await sb.rpc('estado_negocio', {p_slug: slug});
      const e1 = Array.isArray(est) ? est[0] : est;
      if (e1 && e1.activo === false) { S.neg = {nombre: e1.nombre, color: e1.color}; S.paso = 'pausado'; }
      else S.paso = 'noexiste';
      pintar(); return;
    }
    S.neg = neg;
    const {data: {session}} = await sb.auth.getSession();
    if (session && session.user) { S.user = session.user; await cargarCliente(); }
    else { S.paso = 'bienvenida'; pintar(); }
  })();
}
