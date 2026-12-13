// =======================================================
// CONFIGURACIÓN GENERAL - TU ESTILO CRIS
// =======================================================
const TIENDA_CONFIG = {
  nombre: "Tu estilo Cris",
  subtitulo: "Indumentaria por Mayor",
  whatsapp: "5493755223117",
  minimoPrendas: 3,
  pinAdmin: "1234",
  direccionRetiro: "San Vicente, Misiones",

  // Configuración de Firebase Realtime Database
  firebase: {
    apiKey: "AIzaSyAI55LPPceCHliCHtH8GSSfp8pKD0KJ3MU",
    authDomain: "tu-estilo-criss.firebaseapp.com",
    databaseURL: "https://tu-estilo-criss-default-rtdb.firebaseio.com",
    projectId: "tu-estilo-criss",
    storageBucket: "tu-estilo-criss.firebasestorage.app",
    messagingSenderId: "228961254004",
    appId: "1:228961254004:web:aab5ca83aed545505eef21"
  },

  // Configuración de OneSignal (Notificaciones Push con app cerrada)
  oneSignal: {
    appId: "TU_ONESIGNAL_APP_ID",
    restApiKey: "TU_ONESIGNAL_REST_API_KEY"
  }
};

function formatearPrecio(valor) {
  return "$ " + Number(valor || 0).toLocaleString("es-AR");
}

function escapeHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function obtenerImagenesProducto(prod) {
  if (Array.isArray(prod.imagenes) && prod.imagenes.length > 0) {
    return prod.imagenes.filter(Boolean);
  }
  if (prod.imagen) return [prod.imagen];
  return [];
}

// =======================================================
// NOTIFICACIONES PUSH (ONESIGNAL)
// =======================================================
const PushNotify = {
  estaConfigurado() {
    const os = TIENDA_CONFIG.oneSignal;
    return os && os.appId && !os.appId.includes("TU_ONESIGNAL");
  },

  async enviarAAdmin(titulo, mensaje, urlDestino) {
    if (!this.estaConfigurado() || !TIENDA_CONFIG.oneSignal.restApiKey || TIENDA_CONFIG.oneSignal.restApiKey.includes("TU_ONESIGNAL")) {
      return;
    }
    try {
      await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Authorization": "Key " + TIENDA_CONFIG.oneSignal.restApiKey
        },
        body: JSON.stringify({
          app_id: TIENDA_CONFIG.oneSignal.appId,
          include_aliases: { external_id: ["admin_cris"] },
          target_channel: "push",
          headings: { es: titulo, en: titulo },
          contents: { es: mensaje, en: mensaje },
          url: urlDestino || window.location.href
        })
      });
    } catch (err) {
      console.error("Error enviando notificación push:", err);
    }
  }
};

// =======================================================
// MOTOR DE DATOS (FIREBASE REALTIME DB)
// =======================================================
const StoreDB = (() => {
  let db = null;
  let esFirebase = false;

  function init() {
    const cfg = TIENDA_CONFIG.firebase;
    if (cfg && cfg.databaseURL && typeof firebase !== "undefined") {
      try {
        if (!firebase.apps.length) firebase.initializeApp(cfg);
        db = firebase.database();
        esFirebase = true;
      } catch (err) {
        console.error("Error conectando Firebase:", err);
      }
    }
    return esFirebase;
  }

  function escucharProductos(callback) {
    if (!esFirebase) return;
    db.ref("productos").on("value", (snap) => {
      const val = snap.val() || {};
      const lista = Object.keys(val)
        .map((key) => ({ ...val[key], id: key }))
        .sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
      callback(lista);
    });
  }

  function escucharVentas(callback) {
    if (!esFirebase) return;
    db.ref("ventas").on("value", (snap) => {
      const val = snap.val() || {};
      const lista = Object.keys(val)
        .map((key) => ({ ...val[key], id: key }))
        .sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
      callback(lista);
    });
  }

  function escucharVentaIndividual(ventaId, callback) {
    if (!esFirebase || !ventaId) return () => {};
    const ref = db.ref(`ventas/${ventaId}`);
    const handler = (snap) => {
      const val = snap.val();
      callback(val ? { ...val, id: ventaId } : null);
    };
    ref.on("value", handler);
    return () => ref.off("value", handler);
  }

  async function guardarProducto(producto) {
    const imgs = Array.isArray(producto.imagenes)
      ? producto.imagenes.filter(Boolean)
      : producto.imagen ? [producto.imagen] : [];

    const limpio = {
      nombre: producto.nombre.trim(),
      categoria: producto.categoria.trim() || "General",
      precioMayorista: Math.max(0, Number(producto.precioMayorista) || 0),
      precioSugerido: Math.max(0, Number(producto.precioSugerido) || 0),
      stock: Math.max(0, Math.floor(Number(producto.stock) || 0)),
      detalle: (producto.detalle || "").trim(),
      imagen: imgs[0] || "",
      imagenes: imgs,
      creadoEn: producto.creadoEn || Date.now()
    };

    if (producto.id) {
      await db.ref(`productos/${producto.id}`).update(limpio);
      return producto.id;
    } else {
      const nuevaRef = db.ref("productos").push();
      limpio.id = nuevaRef.key;
      await nuevaRef.set(limpio);
      return nuevaRef.key;
    }
  }

  async function actualizarStock(id, nuevoStock) {
    await db.ref(`productos/${id}/stock`).set(Math.max(0, Math.floor(Number(nuevoStock) || 0)));
  }

  async function eliminarProducto(id) {
    await db.ref(`productos/${id}`).remove();
  }

  async function registrarVenta(datosVenta) {
    const codigo = "TEC-" + Math.floor(1000 + Math.random() * 9000);
    const ventaRef = db.ref("ventas").push();
    const venta = {
      id: ventaRef.key,
      codigo,
      fecha: new Date().toLocaleString("es-AR"),
      creadoEn: Date.now(),
      cliente: datosVenta.cliente.trim(),
      entrega: datosVenta.entrega,
      direccion: (datosVenta.direccion || "").trim(),
      notas: (datosVenta.notas || "").trim(),
      items: datosVenta.items,
      totalPrendas: datosVenta.totalPrendas,
      total: datosVenta.total,
      estado: "Pendiente"
    };
    await ventaRef.set(venta);

    // Mensaje inicial automático en el chat interno
    const resumen = venta.items.map((i) => `${i.cantidad}x ${i.nombre}`).join(", ");
    await enviarMensajeChat(
      venta.id,
      "cliente",
      `Hola! Armé el pedido ${codigo} (${venta.totalPrendas} prendas: ${resumen}). Total estimado: ${formatearPrecio(venta.total)}.`
    );

    return venta;
  }

  async function enviarMensajeChat(ventaId, emisor, texto) {
    const limpio = String(texto || "").trim();
    if (!limpio) return;
    await db.ref(`ventas/${ventaId}/mensajes`).push({
      emisor, // "cliente" o "admin"
      texto: limpio,
      hora: new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
      creadoEn: Date.now()
    });
  }

  async function cambiarEstadoVenta(venta, nuevoEstado) {
    const estadoRef = db.ref(`ventas/${venta.id}/estado`);
    const snapActual = await estadoRef.once("value");
    const estadoActual = snapActual.val();
    if (estadoActual === nuevoEstado) return;

    if (estadoActual === "Pendiente" && nuevoEstado === "Confirmada") {
      const descontados = [];
      for (const item of venta.items || []) {
        const refStock = db.ref(`productos/${item.id}/stock`);
        const res = await refStock.transaction((actual) => {
          const disp = Number(actual || 0);
          if (disp < item.cantidad) return;
          return disp - item.cantidad;
        });

        if (!res.committed) {
          for (const prev of descontados) {
            await db.ref(`productos/${prev.id}/stock`).transaction((c) => Number(c || 0) + prev.cantidad);
          }
          throw new Error(`No hay stock suficiente de "${item.nombre}" para confirmar esta venta.`);
        }
        descontados.push(item);
      }
      await estadoRef.set("Confirmada");
      await enviarMensajeChat(venta.id, "admin", "✅ ¡Venta confirmada! Tus prendas ya quedaron reservadas y descontadas del stock.");
      return;
    }

    if ((estadoActual === "Confirmada" || estadoActual === "Completada") && nuevoEstado === "Anulada") {
      const res = await estadoRef.transaction((actual) => (actual === "Anulada" ? undefined : "Anulada"));
      if (res.committed) {
        for (const item of venta.items || []) {
          const snap = await db.ref(`productos/${item.id}`).once("value");
          if (snap.exists()) {
            await db.ref(`productos/${item.id}/stock`).transaction((c) => Number(c || 0) + Number(item.cantidad || 0));
          }
        }
        await enviarMensajeChat(venta.id, "admin", "❌ Pedido anulado. Las prendas volvieron al stock.");
      }
      return;
    }

    await estadoRef.set(nuevoEstado);
  }

  return {
    init,
    get esFirebase() { return esFirebase; },
    escucharProductos,
    escucharVentas,
    escucharVentaIndividual,
    guardarProducto,
    actualizarStock,
    eliminarProducto,
    registrarVenta,
    enviarMensajeChat,
    cambiarEstadoVenta
  };
})();
