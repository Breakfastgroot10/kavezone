/*
 * KávéZone – helyi "szerver" a telefonon.
 * Az eredeti webes app ugyanazt a window.claude felületet kapja (db, user, downloads),
 * csak az adatok a telefonon tárolódnak (a natív héj fájlba menti őket).
 */
(function () {
  "use strict";
  function post(msg) {
    try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg)); } catch (e) {}
  }
  function clone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }

  var SEED = /*__KZ_SEED__*/ {};
  var store = window.__KZ_STORE__;
  if (!store || typeof store !== "object") store = clone(SEED);

  // saját felhasználói azonosító – telepítésenként egy
  if (!store.__me) {
    var abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", id = "u_";
    for (var i = 0; i < 22; i++) id += abc[Math.floor(Math.random() * abc.length)];
    store.__me = { id: id };
  }
  var ME = { id: store.__me.id, name: "", avatarUrl: "", color: "#1F5E4A", email: null, isOwner: true, canEdit: true };

  var saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { post({ type: "save", data: JSON.stringify(store) }); }, 300);
  }
  persist();

  // ---------- adatbázis (a webes db-capability felületével) ----------
  var listeners = [];
  function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function splitPath(p) { var i = p.lastIndexOf("/"); return { col: p.slice(0, i), id: p.slice(i + 1) }; }
  function get(obj, field) { return field.split(".").reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); }

  function snapDoc(col, id, data) {
    return {
      id: id, exists: data !== undefined && data !== null, ref: docRef(col + "/" + id),
      data: function () { return clone(data); },
      get: function (f) { return clone(get(data || {}, f)); },
      metadata: { fromCache: false, hasPendingWrites: false }
    };
  }
  function test(op, a, b) {
    switch (op) {
      case "==": case "eq": return a === b;
      case "!=": case "ne": return a !== b;
      case "<": case "lt": return a < b;
      case "<=": case "lte": return a <= b;
      case ">": case "gt": return a > b;
      case ">=": case "gte": return a >= b;
      case "in": return Array.isArray(b) && b.indexOf(a) >= 0;
      case "not-in": return Array.isArray(b) && b.indexOf(a) < 0;
      case "array-contains": return Array.isArray(a) && a.indexOf(b) >= 0;
      default: return true;
    }
  }
  function run(q) {
    var col = store[q.path] || {};
    var docs = Object.keys(col).map(function (k) { return snapDoc(q.path, k, col[k]); });
    docs = docs.filter(function (s) { var d = col[s.id] || {}; return q.filters.every(function (f) { return test(f[1], get(d, f[0]), f[2]); }); });
    if (q.order.length) {
      docs.sort(function (A, B) {
        for (var i = 0; i < q.order.length; i++) {
          var f = q.order[i][0], dir = q.order[i][1] === "desc" ? -1 : 1;
          var x = get(col[A.id] || {}, f), y = get(col[B.id] || {}, f);
          if (x === y) continue;
          if (x === undefined || x === null) return -1 * dir;
          if (y === undefined || y === null) return 1 * dir;
          return (x < y ? -1 : 1) * dir;
        }
        return 0;
      });
    }
    if (q.lim) docs = docs.slice(0, q.lim);
    return {
      docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false },
      forEach: function (fn) { docs.forEach(fn); },
      docChanges: function () { return docs.map(function (d, i) { return { type: "added", doc: d, oldIndex: -1, newIndex: i }; }); }
    };
  }
  function query(path, filters, order, lim) {
    var q = { path: path, filters: filters, order: order, lim: lim };
    return {
      path: path,
      where: function (f, op, v) { return query(path, filters.concat([[f, op, v]]), order, lim); },
      orderBy: function (f, dir) { return query(path, filters, order.concat([[f, dir || "asc"]]), lim); },
      limit: function (n) { return query(path, filters, order, n); },
      get: function () { return Promise.resolve(run(q)); },
      onSnapshot: function (next, err) {
        var l = { kind: "q", path: path, fire: function () { try { next(run(q)); } catch (e) { if (err) err(e); else setTimeout(function () { throw e; }); } } };
        listeners.push(l);
        setTimeout(l.fire, 0);
        return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
      },
      doc: function (id) { return docRef(path + "/" + (id || genId())); },
      add: function (data) { var r = docRef(path + "/" + genId()); return r.set(data).then(function () { return r; }); }
    };
  }
  function notify(col, id) {
    persist();
    listeners.slice().forEach(function (l) {
      if (l.kind === "q" && l.path === col) setTimeout(l.fire, 0);
      if (l.kind === "d" && l.col === col && l.id === id) setTimeout(l.fire, 0);
    });
  }
  function merge(target, patch) {
    var out = Object.assign({}, target || {});
    Object.keys(patch || {}).forEach(function (k) {
      var v = patch[k];
      if (v && typeof v === "object" && v.__delete__ === true) delete out[k];
      else out[k] = clone(v);
    });
    return out;
  }
  function docRef(p) {
    var s = splitPath(p), col = s.col, id = s.id;
    return {
      id: id, path: p,
      get: function () { return Promise.resolve(snapDoc(col, id, (store[col] || {})[id])); },
      set: function (data, opts) {
        var c = store[col] = store[col] || {};
        c[id] = opts && opts.merge ? merge(c[id], data) : clone(data);
        notify(col, id); return Promise.resolve();
      },
      update: function (data) {
        var c = store[col] = store[col] || {};
        if (c[id] === undefined) { var e = new Error("not_found"); e.code = "not_found"; return Promise.reject(e); }
        c[id] = merge(c[id], data);
        notify(col, id); return Promise.resolve();
      },
      delete: function () { if (store[col]) delete store[col][id]; notify(col, id); return Promise.resolve(); },
      onSnapshot: function (next, err) {
        var l = { kind: "d", col: col, id: id, fire: function () { try { next(snapDoc(col, id, (store[col] || {})[id])); } catch (e) { if (err) err(e); } } };
        listeners.push(l);
        setTimeout(l.fire, 0);
        return function () { listeners = listeners.filter(function (x) { return x !== l; }); };
      },
      collection: function (c) { return query(p + "/" + c, [], [], 0); }
    };
  }
  var db = {
    collection: function (p) { return query(p, [], [], 0); },
    doc: function (p) { return docRef(p); },
    acquire: function () { return Promise.resolve({ release: function () { return Promise.resolve(); } }); }
  };

  // ---------- felhasználó ----------
  function profileOf(id) {
    var p = (store.profiles || {})[id] || {};
    return { id: id, name: p.nickname || (id === ME.id ? ME.name : ""), avatarUrl: "", color: p.color || "#78716C", email: null, isMe: id === ME.id };
  }
  var user = {
    me: function () { return Promise.resolve(Object.assign({}, ME, { name: profileOf(ME.id).name })); },
    id: function () { return Promise.resolve(ME.id); },
    isOwner: function () { return true; },
    canEdit: function () { return true; },
    profiles: function (ids) { var o = {}; [].concat(ids || []).forEach(function (x) { o[x] = profileOf(x); }); return Promise.resolve(o); },
    search: function () { return Promise.resolve([]); }
  };

  // ---------- letöltés (QR-plakát) → megosztás a telefonon ----------
  var downloads = {
    save: function (o) {
      if (!o || typeof o.data !== "string") return Promise.reject({ code: "unsupported" });
      post({ type: "download", filename: o.filename || "kavezone.svg", data: o.data });
      return Promise.resolve({ ok: true });
    }
  };

  window.claude = {
    use: function (name) {
      return Promise.resolve(name === "db" ? db : name === "user" ? user : name === "downloads" ? downloads : null);
    }
  };

  // ---------- a natív héjnak: melyik oldalon vagyunk (kameraengedélyhez) ----------
  function route() { post({ type: "route", hash: location.hash || "" }); }
  window.addEventListener("hashchange", route);
  document.addEventListener("DOMContentLoaded", route);
  // külső linkek a rendszerböngészőben
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (/^(https?:|mailto:|tel:|geo:|maps:)/i.test(href)) { e.preventDefault(); post({ type: "open", url: href }); }
  }, true);
})();
