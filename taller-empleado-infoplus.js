/* 23-dic-2026 · Ficha del empleado: código de Info Plus elegido de la lista y «Cobra en caja».
   Dueño: «Cuando yo registre la cajera, tengo que elegir obligatoriamente el código del empleado, para que sepa en qué caja
   tiene que salir la factura». Opción A: obligatorio para todos menos los técnicos.
   · La lista sale de la función infoplus-empleados (código y nombre). Si falla, se puede escribir el código.
   · «Cobra en caja» es el permiso ventas_facturar de esa persona. No es un tipo aparte: Yosmeiry vende y cobra. */
(function () {
  'use strict';
  var RESERVADO = { '6': 'Esterlin' };   // el dueño entra con su propia cuenta, no con una ficha
  var lista = null, cuando = 0, estado = '', guardado = '', propio;   // propio = «Cobra en caja» puesto (true) o quitado (false) a la persona; sin valor, manda el rol
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var llano = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var titulo = function (s) { return String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, function (_m, a, b) { return a + b.toUpperCase(); }); };
  var cod = function () { return ($('mod_tec_infoplus').value || '').trim(); };

  function de(c, id) {   // quién más tiene ese código
    if (RESERVADO[c]) return RESERVADO[c];
    var t = (cache.tecnicos || []).find(function (x) { return x.id !== id && x.activo !== false && String(x.infoplus_codempleado || '').trim() === c; });
    return t ? titulo(t.nombre) : '';
  }
  function estilos() {
    if ($('empIpCss')) return; var s = document.createElement('style'); s.id = 'empIpCss';
    s.textContent = '#mod_tec_ip .b{width:100%;box-sizing:border-box;height:48px;font-size:16px}' +
      '#mod_tec_ip .l{border:1px solid #e2e8f0;border-radius:10px;margin-top:6px;overflow:hidden}' +
      '#mod_tec_ip .o{display:flex;align-items:center;gap:10px;width:100%;min-height:46px;padding:6px 12px;border:0;border-bottom:1px solid #eef2f7;background:#fff;font-size:14px;color:#0f172a;text-align:left;cursor:pointer}' +
      '#mod_tec_ip .o:last-child{border-bottom:0}#mod_tec_ip .o:hover:not(:disabled),#mod_tec_ip .o:focus-visible{background:#eff6ff}#mod_tec_ip .o:disabled{color:#64748b;cursor:default;background:#f8fafc}' +
      '#mod_tec_ip .n{min-width:44px;font-weight:700;font-variant-numeric:tabular-nums}#mod_tec_ip .t{flex:1;min-width:0}#mod_tec_ip .d{font-size:13px;color:#64748b}' +
      '#mod_tec_ip .e{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 4px 0 12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font-size:15px}' +
      '#mod_tec_ip .x{min-height:44px;min-width:44px;padding:0 12px;border:0;background:none;color:#1d4ed8;font-size:14px;font-weight:600;cursor:pointer}' +
      '#mod_tec_ip .a{display:flex;align-items:center;justify-content:space-between;min-height:44px;font-size:13px;color:#475569}' +
      '#mod_tec_caja_fila label{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;margin:0;font-size:15px}#mod_tec_caja{width:22px;height:22px;flex:none}';
    document.head.appendChild(s);
  }
  function pintar(foco) {
    var c = $('mod_tec_ip'); if (!c) return; var v = cod();
    if (v && estado !== 'manual') {
      var e = (lista || []).find(function (x) { return x.codigo === v; });
      var nom = e ? titulo(e.nombre) : (lista ? 'No está activo en Info Plus' : '');
      c.innerHTML = '<div class="e"><span class="n">' + esc(v) + '</span><span class="t">' + esc(nom) + '</span><button type="button" class="x">Cambiar</button></div>';
      c.querySelector('.x').onclick = function () { $('mod_tec_infoplus').value = ''; pintar(true); };
      return;
    }
    c.innerHTML = '<input class="b" id="mod_tec_ip_busca" autocomplete="off" aria-label="Buscar en Info Plus" placeholder="' + (estado === 'error' || estado === 'manual' ? 'Código' : 'Nombre o código') + '"' + (estado === 'error' || estado === 'manual' ? ' inputmode="numeric"' : '') + '><div id="mod_tec_ip_res" aria-live="polite"></div>';
    var b = $('mod_tec_ip_busca'); b.value = estado === 'manual' ? v : ''; b.oninput = resultados;
    if (foco) b.focus(); resultados();
  }
  function resultados() {
    var r = $('mod_tec_ip_res'), b = $('mod_tec_ip_busca'); if (!r || !b) return;
    if (!lista) {
      if (estado === 'error' || estado === 'manual') {   // sin lista: el código se escribe
        var d = b.value.replace(/\D/g, ''); if (b.value !== d) b.value = d;
        estado = d ? 'manual' : 'error'; $('mod_tec_infoplus').value = d;
        r.innerHTML = '<div class="a"><span>No se pudo cargar la lista</span><button type="button" class="x">Reintentar</button></div>';
        r.querySelector('.x').onclick = function () { $('mod_tec_infoplus').value = guardado; cargar(); };
      } else r.innerHTML = '<div class="a">Cargando…</div>';
      return;
    }
    var q = llano(b.value).trim(), id = $('mod_tec_id').value; if (!q) { r.innerHTML = ''; return; }
    var pal = q.split(/\s+/), f = lista.filter(function (e) { var t = llano(e.codigo + ' ' + e.nombre); return pal.every(function (p) { return t.indexOf(p) >= 0; }); });
    f.sort(function (a, z) { return (z.codigo === q) - (a.codigo === q); });
    r.innerHTML = f.length ? '<div class="l">' + f.slice(0, 6).map(function (e) { var o = de(e.codigo, id); return '<button type="button" class="o" data-c="' + esc(e.codigo) + '"' + (o ? ' disabled' : '') + '><span class="n">' + esc(e.codigo) + '</span><span class="t">' + esc(titulo(e.nombre)) + '</span>' + (o ? '<span class="d">Ya lo tiene ' + esc(o) + '</span>' : '') + '</button>'; }).join('') + '</div>' : '<div class="a">Sin resultados</div>';
    r.querySelectorAll('.o').forEach(function (x) { x.onclick = function () { $('mod_tec_infoplus').value = x.dataset.c; pintar(); }; });
  }
  async function cargar() {
    lista = null; estado = 'carga'; pintar();
    try {
      var x = await supabaseClient.functions.invoke('infoplus-empleados', { body: {} });
      if (x.error || !x.data || !x.data.ok || !(x.data.empleados || []).length) throw x.error || new Error('sin lista');
      lista = x.data.empleados; cuando = Date.now(); estado = 'ok';
    } catch (e) { lista = null; estado = 'error'; try { logError('Empleados de Info Plus', e); } catch (_e) {} }
    var b = $('mod_tec_ip_busca'), txt = b ? b.value : '', foco = b && document.activeElement === b;
    pintar(foco); b = $('mod_tec_ip_busca'); if (b && txt) { b.value = txt; resultados(); }
  }

  // ---- Cobra en caja (permiso ventas_facturar: lo de la persona pisa lo del rol) ----
  function delRol(rolId) { var r = (typeof _rolesCache !== 'undefined' ? _rolesCache : []).find(function (x) { return x.id === rolId; }); return !!(r && r.permisos && r.permisos.ventas_facturar === true); }
  function cobra(t) { var x = (t.permisos_extra || {}).ventas_facturar; return typeof x === 'boolean' ? x : delRol(t.rol_id); }
  function ajustar() {
    var tipo = $('mod_tec_tipo').value, caja = tipo === 'servicio' && $('mod_tec_caja').checked;
    $('mod_tec_ip_fila').style.display = tipo === 'tecnico' ? 'none' : '';
    $('mod_tec_caja_fila').style.display = tipo === 'servicio' ? '' : 'none';
    $('mod_tec_suc_label').textContent = caja ? 'Sucursal *' : 'Sucursal';
    if (tipo !== 'tecnico' && !lista && estado !== 'carga' && estado !== 'error' && estado !== 'manual') cargar();
  }

  window.EmpIP = {
    ajustar: ajustar,
    cobra: function (t) { return t.tipo_empleado === 'servicio' && cobra(t); },
    abrir: function (t) {
      estilos(); guardado = t ? String(t.infoplus_codempleado || '').trim() : ''; if (lista && Date.now() - cuando > 600000) lista = null; estado = lista ? 'ok' : '';
      $('mod_tec_infoplus').value = guardado; $('mod_tec_caja').checked = !!(t && t.tipo_empleado === 'servicio' && cobra(t));
      propio = t ? (t.permisos_extra || {}).ventas_facturar : undefined;
      $('mod_tec_caja').onchange = function () { propio = this.checked; if (window.PermisosPersona) PermisosPersona.poner('ventas_facturar', propio); ajustar(); };
      $('mod_tec_rol_id').onchange = function () { $('mod_tec_caja').checked = typeof propio === 'boolean' ? propio : delRol(this.value); ajustar(); };
      pintar();
    },
    // Lo movió en «Permisos de esta persona»: es el mismo dato.
    movido: function (ids, alta) { if (ids.indexOf('ventas_facturar') < 0) return; propio = alta; $('mod_tec_caja').checked = alta; ajustar(); },
    // Revisa antes de guardar. Devuelve el texto del problema, o ''. Un empleado que se desactiva no se frena.
    revisar: async function (d, id) {
      if (d.tipo_empleado === 'tecnico' || !d.activo) return '';
      var c = d.infoplus_codempleado; if (!c) return 'Elija el código de Info Plus';
      if (d.tipo_empleado === 'servicio' && $('mod_tec_caja').checked && !$('mod_tec_sucursal').value) return 'Elija la sucursal de la caja';
      var otro = de(c, id);
      if (!otro) {   // la lista en memoria puede estar atrasada: se pregunta a la base
        var r = await supabaseClient.from('tecnicos').select('id, nombre, activo').eq('infoplus_codempleado', c);
        if (r.error) throw r.error;
        var o = (r.data || []).find(function (x) { return x.id !== id && x.activo !== false; }); otro = o ? titulo(o.nombre) : '';
      }
      return otro ? 'El código ' + c + ' ya lo tiene ' + otro : '';
    },
    // Permisos propios de la persona con «Cobra en caja» puesto o quitado; null = no hay nada que cambiar.
    permisos: async function (d, id) {
      if (d.tipo_empleado === 'admin') return null;
      var lista2 = id && window.PermisosPersona ? PermisosPersona.cambiados(id) : null, extra = lista2 || {};
      if (id && !lista2) { var r = await supabaseClient.from('tecnicos').select('permisos_extra').eq('id', id).limit(1); if (r.error) throw r.error; extra = Object.assign({}, (r.data && r.data[0] && r.data[0].permisos_extra) || {}); }
      var antes = extra.ventas_facturar, quiere = d.tipo_empleado === 'servicio' && $('mod_tec_caja').checked, rol = delRol(d.rol_id);
      if (quiere === rol) delete extra.ventas_facturar; else extra.ventas_facturar = quiere;
      return !lista2 && extra.ventas_facturar === antes ? null : extra;
    }
  };
})();
