/* Logica compartida por las 3 propuestas: datos, busqueda, VIN, intercambio y mensajes.
   Cada propuesta solo cambia el diseno; esto es igual en las tres. */
(function () {
  var AYD = window.AYD = {};
  AYD.TEL = '+14146431189';
  AYD.TEL_TXT = '(414) 643-1189';
  AYD.WHATSAPP = '14146431189';        // CONFIRMAR: numero que tiene WhatsApp
  AYD.MESSENGER = '61597367429633';    // pagina de Facebook del yonke
  AYD.DIR = '450 S 11th St, Milwaukee, WI 53204';

  // ---------------- idioma ----------------
  var T = {
    es: {
      buscar: 'Buscar', ph: 'Ej. espejo derecho Civic 2016', anio: 'Año', marca: 'Marca', modelo: 'Modelo', pieza: 'Pieza',
      todas: 'Todas', todos: 'Todos', vin: 'VIN', vinPh: '17 letras y números', inter: 'Número de intercambio', interPh: 'Ej. 81009A',
      res: 'piezas', sin: 'No encontramos esa pieza. Escríbenos y la buscamos en el yonke.', mas: 'Ver más',
      wa: 'WhatsApp', ms: 'Messenger', tel: 'Llamar', le: 'También le queda a', fotoCarro: 'Foto del carro donante',
      izq: 'Izquierdo', der: 'Derecho', decod: 'Leyendo VIN…', vinMal: 'Ese VIN no es válido. Revisa que tenga 17 caracteres.',
      vinOk: 'Tu vehículo', limpiar: 'Quitar filtros', copiado: 'Mensaje copiado. Pégalo en Messenger.', parte: 'Núm. de parte',
      hola: 'Hola, me interesa esta pieza:', precio: 'Precio', cargando: 'Cargando inventario…', millas: 'Nota del yonke',
      horario: 'Lun a Vie 8:30 a 5:00', compatibles: 'vehículos compatibles', verPieza: 'Ver pieza', cerrar: 'Cerrar'
    },
    en: {
      buscar: 'Search', ph: 'E.g. right mirror Civic 2016', anio: 'Year', marca: 'Make', modelo: 'Model', pieza: 'Part',
      todas: 'All', todos: 'All', vin: 'VIN', vinPh: '17 letters and numbers', inter: 'Interchange number', interPh: 'E.g. 81009A',
      res: 'parts', sin: "We didn't find that part. Message us and we'll check the yard.", mas: 'Show more',
      wa: 'WhatsApp', ms: 'Messenger', tel: 'Call', le: 'Also fits', fotoCarro: 'Photo of donor car',
      izq: 'Left', der: 'Right', decod: 'Reading VIN…', vinMal: "That VIN isn't valid. Check it has 17 characters.",
      vinOk: 'Your vehicle', limpiar: 'Clear filters', copiado: 'Message copied. Paste it in Messenger.', parte: 'Part #',
      hola: "Hi, I'm interested in this part:", precio: 'Price', cargando: 'Loading inventory…', millas: 'Yard note',
      horario: 'Mon to Fri 8:30 to 5:00', compatibles: 'compatible vehicles', verPieza: 'View part', cerrar: 'Close'
    }
  };
  AYD.lang = 'es';
  try { AYD.lang = localStorage.getItem('ayd_lang') || 'es'; } catch (e) {}
  AYD.t = function (k) { return (T[AYD.lang] || T.es)[k] || k; };
  AYD.setLang = function (l) { AYD.lang = l; try { localStorage.setItem('ayd_lang', l); } catch (e) {} };

  // ---------------- utilidades ----------------
  AYD.norm = function (s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  };
  AYD.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  AYD.money = function (p) { return '$' + Math.round(p).toLocaleString('en-US'); };

  // ---------------- datos ----------------
  AYD.items = [];
  AYD.load = function () {
    return fetch('inventario.json?v=2').then(function (r) { return r.json(); }).then(function (d) {
      AYD.makes = d.makes; AYD.kinds = d.kinds; AYD.vins = d.vins || {}; AYD.wmi = d.wmi || {}; AYD.foto = d.foto; AYD.fecha = d.fecha;
      AYD.fitsRaw = d.fits;
      // compatibilidad por intercambio: "2014-2016 Honda Civic" -> {a,b,mk,md}
      AYD.fits = {};
      Object.keys(d.fits).forEach(function (k) {
        AYD.fits[k] = d.fits[k].map(function (s) {
          var m = s.match(/^(\d{4})(?:-(\d{4}))? (.+)$/), rest = m[3], mk = '';
          d.makes.forEach(function (x) { if (rest.indexOf(x + ' ') === 0 && x.length > mk.length) mk = x; });
          return { a: +m[1], b: +(m[2] || m[1]), mk: mk, md: rest.slice(mk.length + 1), txt: s };
        });
      });
      AYD.items = d.rows.map(function (r) {
        var it = { i: r[0], t: r[1], p: r[2], y: r[3], mk: d.makes[r[4]], md: r[5], k: r[6], s: r[7], mi: r[8], fb: r[9], fp: r[10][0], fn: r[10][1], rc: r[11] };
        var kn = d.kinds[it.k] || ['', ''];
        if (!it.s) { if (/ (L|LF|LR|Left)( |$)/.test(it.t)) it.s = 'L'; else if (/ (R|RF|RR|Right)( |$)/.test(it.t)) it.s = 'R'; }
        var lado = it.s === 'L' ? 'izquierdo izq left driver piloto' : it.s === 'R' ? 'derecho der right passenger pasajero copiloto' : '';
        it.h = AYD.norm([it.t, kn[0], kn[1], lado, it.mi, it.i, it.y].join(' '));
        return it;
      });
      AYD.models = {};
      AYD.items.forEach(function (it) { (AYD.models[it.mk] = AYD.models[it.mk] || {})[it.md] = 1; });
      return AYD.items;
    });
  };
  AYD.kindName = function (k) { var x = AYD.kinds[k]; return x ? (AYD.lang === 'en' ? x[1] : x[0]) : k; };
  AYD.kindList = function () {
    var c = {}; AYD.items.forEach(function (it) { c[it.k] = (c[it.k] || 0) + 1; });
    return Object.keys(c).map(function (k) { return { k: k, n: c[k], name: AYD.kindName(k) }; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  };
  AYD.years = function () { var s = {}; AYD.items.forEach(function (it) { s[it.y] = 1; }); return Object.keys(s).map(Number).sort(function (a, b) { return b - a; }); };
  AYD.modelsOf = function (mk) { return Object.keys(AYD.models[mk] || {}).sort(); };
  AYD.img = function (it, n) { return it.fn ? AYD.foto + it.fb + '/' + it.fp + ('0' + (n || 1)).slice(-2) + '.jpg' : ''; };
  AYD.imgs = function (it) { var a = []; for (var n = 1; n <= it.fn; n++) a.push(AYD.img(it, n)); return a; };
  AYD.esFotoCarro = function (it) { return it.fp === 'carro_'; };
  AYD.fitsOf = function (it) { return (AYD.fits[it.k + '|' + it.mi] || []); };

  // ---------------- busqueda ----------------
  // f = {q, year, make, model, kind, inter}
  function sameModel(a, b) { a = AYD.norm(a); b = AYD.norm(b); return a === b || a.indexOf(b + ' ') === 0 || b.indexOf(a + ' ') === 0; }
  AYD.leQueda = function (it, y, mk, md) {
    var own = (!y || it.y === y) && (!mk || it.mk === mk) && (!md || sameModel(it.md, md));
    if (own) return true;
    return AYD.fitsOf(it).some(function (f) {
      return (!y || (y >= f.a && y <= f.b)) && (!mk || f.mk === mk) && (!md || sameModel(f.md, md));
    });
  };
  AYD.icBase = function (x) { return String(x || '').toUpperCase().replace(/\s/g, '').replace(/[A-Z]+$/, ''); };
  AYD.buscar = function (f) {
    var toks = AYD.norm(f.q).split(' ').filter(Boolean);
    var ic = (f.inter || '').toUpperCase().replace(/\s/g, '');
    var out = AYD.items.filter(function (it) {
      if (ic && it.mi.toUpperCase() !== ic && AYD.icBase(it.mi) !== AYD.icBase(ic)) return false;
      if (f.kind && it.k !== f.kind) return false;
      if ((f.year || f.make || f.model) && !AYD.leQueda(it, f.year, f.make, f.model)) return false;
      for (var j = 0; j < toks.length; j++) if (it.h.indexOf(toks[j]) < 0) return false;
      return true;
    });
    out.sort(function (a, b) {
      var ea = (f.year && a.y === f.year ? 0 : 1) + (ic && a.mi.toUpperCase() === ic ? 0 : 1);
      var eb = (f.year && b.y === f.year ? 0 : 1) + (ic && b.mi.toUpperCase() === ic ? 0 : 1);
      return ea - eb || (b.fn > 0) - (a.fn > 0) || b.p - a.p;
    });
    return out;
  };
  // texto libre: reconoce VIN o numero de intercambio escrito en la misma caja
  AYD.tipoTexto = function (q) {
    var s = String(q || '').trim().toUpperCase();
    if (/^[A-HJ-NPR-Z0-9]{17}$/.test(s)) return 'vin';
    if (/^\d{3,6}[A-Z]{0,2}$/.test(s) && AYD.items.some(function (it) { return AYD.icBase(it.mi) === AYD.icBase(s); })) return 'inter';
    return 'texto';
  };

  // ---------------- VIN ----------------
  var VINY = 'ABCDEFGHJKLMNPRSTVWXY123456789';
  AYD.anioDeVin = function (v) {
    var i = VINY.indexOf(v.charAt(9).toUpperCase()); if (i < 0) return 0;
    var y = 1980 + i; // ciclo 1980-2009; si la posicion 7 es letra, es 2010+
    if (/[A-Z]/.test(v.charAt(6).toUpperCase())) y += 30;
    return y;
  };
  AYD.vin = function (vin) {
    vin = String(vin || '').trim().toUpperCase();
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return Promise.reject(new Error('vin'));
    var y = AYD.anioDeVin(vin);
    return fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/' + vin + '?format=json')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var r = (d.Results || [])[0] || {};
        var mk = '', md = '';
        AYD.makes.forEach(function (m) { if (AYD.norm(m) === AYD.norm(r.Make)) mk = m; });
        if (mk) AYD.modelsOf(mk).forEach(function (m) { if (!md && sameModel(m, r.Model)) md = m; });
        return { year: +r.ModelYear || y, make: mk, model: md, txt: [r.ModelYear || y, r.Make, r.Model, r.Trim].filter(Boolean).join(' ') };
      })
      .then(function (r) { return r.make ? r : local(); }, local);
    // Respaldo sin internet externo: carros que han pasado por el yonke (mismo VIN sin el digito 9) y fabricante por las 3 primeras letras.
    function local() {
      var k = vin.slice(0, 8) + vin.charAt(9), v = AYD.vins[k];
      if (v) { var mk0 = AYD.makes[v[1]]; return { year: v[0], make: mk0, model: v[2], txt: v[0] + ' ' + mk0 + ' ' + v[2] }; }
      var w = AYD.wmi[vin.slice(0, 3)], mk1 = w != null ? AYD.makes[w] : '';
      return { year: y, make: mk1, model: '', txt: (y + ' ' + mk1).trim() };
    }
  };

  // ---------------- mensajes ----------------
  AYD.mensaje = function (it) {
    return [AYD.t('hola'), it.t, AYD.t('parte') + ': ' + it.i, it.mi ? 'Interchange: ' + it.mi : '', AYD.t('precio') + ': ' + AYD.money(it.p)].filter(Boolean).join('\n');
  };
  AYD.linkWA = function (it) { return 'https://wa.me/' + AYD.WHATSAPP + '?text=' + encodeURIComponent(AYD.mensaje(it)); };
  AYD.linkMS = function () { return 'https://m.me/' + AYD.MESSENGER; };
  // Messenger no deja prellenar el texto de forma confiable: se copia y se abre el chat.
  AYD.abrirMessenger = function (it, avisar) {
    var txt = AYD.mensaje(it);
    var ok = function () { if (avisar) avisar(AYD.t('copiado')); };
    try { navigator.clipboard.writeText(txt).then(ok, ok); } catch (e) { ok(); }
    window.open(AYD.linkMS(), '_blank', 'noopener');
  };
})();
