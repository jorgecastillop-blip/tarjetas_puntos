// App del cliente: /n/<direccion-del-negocio>
{
  const {$, esc, toast, error, marca, iniciales, visto, codigo, verTel, telInternacional} = TP;
  const sb = TP.conectar('tp-cliente');
  const slug = decodeURIComponent((location.pathname.match(/\/n\/([^/?#]+)/) || [])[1] || new URLSearchParams(location.search).get('n') || '');

  const S = {neg: null, user: null, cli: null, promos: [], paso: 'cargando', tel: '', err: '', nuevo: -1, canal: null, ocupado: false};

  const cab = sub => `<div class="biz"><div class="logo">${esc(iniciales(S.neg.nombre))}</div><div class="sp"><b>${esc(S.neg.nombre)}</b><small>${sub}</small></div></div>`;
  const err = () => S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '';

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
      <button class="btn main full" data-act="paso" data-to="telefono" type="button">Entrar con mi celular</button>
      <p class="muted" style="text-align:center">Si es tu primera vez, creamos tu tarjeta en un minuto.</p></div>`;
    if (S.paso === 'telefono') return `<div class="wrap">${cab('Entrar')}
      <form id="f-tel">${err()}<label class="field" for="tel">Tu celular<input id="tel" required inputmode="tel" autocomplete="tel" placeholder="300 123 4567" value="${esc(S.tel)}"></label>
      <p class="muted" style="margin:-6px 0 14px">Te enviaremos un código por mensaje de texto.</p>
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Enviarme el código</button></form>
      <p style="text-align:center"><button class="btn link" data-act="paso" data-to="bienvenida" type="button">Volver</button></p></div>`;
    if (S.paso === 'codigo') return `<div class="wrap">${cab('Verificación')}
      <form id="f-otp">${err()}<p>Escribe el código que te llegó al ${esc(verTel(S.tel))}.</p>
      <label class="field" for="otp">Código<input id="otp" required inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label>
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Entrar</button></form>
      <p style="text-align:center"><button class="btn link" data-act="paso" data-to="telefono" type="button">Cambiar número o pedir otro código</button></p></div>`;
    if (S.paso === 'registro') return `<div class="wrap">${cab('Crea tu tarjeta')}
      <form id="f-reg">${err()}<label class="field" for="nom">Tu nombre<input id="nom" required autocomplete="name" placeholder="Ej. Juan Pérez"></label>
      <label class="check" for="ok"><input type="checkbox" id="ok" required><span>Autorizo a ${esc(n.nombre)} a guardar mi nombre y celular para manejar mi tarjeta de puntos y enviarme promociones. Puedo pedir que borren mis datos cuando quiera. <a href="/politica?n=${encodeURIComponent(slug)}" target="_blank" rel="noopener">Ver política de tratamiento de datos</a>.</span></label>
      <button class="btn main full" type="submit" ${S.ocupado ? 'disabled' : ''}>Crear mi tarjeta</button></form>
      <p style="text-align:center"><button class="btn link" data-act="salir" type="button">Usar otro número</button></p></div>`;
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
        ${c.invitar_resena ? `<div class="card"><h3>¿Cómo te fue en tu última visita?</h3><p class="muted">Tu opinión nos ayuda a mejorar.</p><button class="btn main small" style="margin-top:10px" data-act="paso" data-to="resena" type="button">Calificar mi visita</button></div>` : ''}
        <div class="card code"><span class="muted" style="margin:0">Tu código para la caja</span><br><b>${esc(codigo(c.id))}</b><p class="muted">Dile este código o tu número al cajero para sumar tu sello.</p></div>
        <p class="muted">Visitas: ${c.visitas} · Premios canjeados: ${c.premios}</p>
        <p class="muted">Tip: agrega esta página a la pantalla de inicio de tu celular para tener tu tarjeta siempre a mano.</p>
        <p><button class="btn link" data-act="salir" type="button">Cerrar sesión</button></p>`;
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
    S.cli = data;
    S.paso = data ? (['resena', 'promos'].includes(S.paso) ? S.paso : 'tarjeta') : 'registro';
    if (data) { escuchar(); cargarPromos(); }
    pintar();
  }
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
    if (a === 'paso') { S.paso = b.dataset.to; S.err = ''; if (S.paso === 'promos') cargarPromos(); }
    if (a === 'salir') {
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
      if (e.target.id === 'f-tel') {
        S.tel = telInternacional(v.tel);
        if (TP.soloDigitos(S.tel).length < 11) throw new Error('Escribe un celular válido, por ejemplo 300 123 4567.');
        const {error: x} = await sb.auth.signInWithOtp({phone: S.tel});
        if (x) throw x;
        S.paso = 'codigo';
      } else if (e.target.id === 'f-otp') {
        const token = TP.soloDigitos(v.otp);
        const {data, error: x} = await sb.auth.verifyOtp({phone: S.tel, token, type: 'sms'});
        if (x) throw x;
        S.user = data.user;
        await cargarCliente();
      } else if (e.target.id === 'f-reg') {
        const {data, error: x} = await sb.rpc('registrar_cliente', {p_slug: slug, p_nombre: String(v.nom || '').trim(), p_acepto: !!v.ok});
        if (x) throw x;
        S.cli = data; S.paso = 'tarjeta'; escuchar(); cargarPromos();
        toast('Listo, ya tienes tu tarjeta.');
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
    if (session && session.user && session.user.phone) { S.user = session.user; await cargarCliente(); }
    else { S.paso = 'bienvenida'; pintar(); }
  })();
}
