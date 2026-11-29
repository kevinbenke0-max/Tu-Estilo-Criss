// =======================================================
// CONFIGURACIÓN GENERAL - TU ESTILO CRIS
// =======================================================
const TIENDA_CONFIG = {
  nombre: "Tu estilo Cris",
  subtitulo: "Indumentaria por Mayor",
  whatsapp: "5493755223117", // Cambiar por el WhatsApp real (código de país + área + número, sin + ni espacios)
  minimoPrendas: 3,
  pinAdmin: "1234",
  direccionRetiro: "San Vicente, Misiones",

  // Pegá acá tu configuración de Firebase Realtime Database
  // (Consola de Firebase > Configuración del proyecto > Tus apps > Web)
  firebase: {
    apiKey: "TU_API_KEY",
    authDomain: "TU_PROYECTO.firebaseapp.com",
    databaseURL: "https://TU_PROYECTO-default-rtdb.firebaseio.com",
    projectId: "TU_PROYECTO",
    storageBucket: "TU_PROYECTO.appspot.com",
    messagingSenderId: "TU_SENDER_ID",
    appId: "TU_APP_ID"
  }
};

// Productos iniciales solo para Modo Demo Local (antes de conectar Firebase)
const PRODUCTOS_DEMO = [
  {
    id: "demo_1",
    nombre: "Remera Oversize Algodón Peinado",
    categoria: "Remeras",
    precioMayorista: 7500,
    precioSugerido: 14000,
    stock: 24,
    detalle: "Talles S al XL · Colores surtidos",
    imagen: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=75",
    creadoEn: Date.now() - 4000
  },
  {
    id: "demo_2",
    nombre: "Jean Mom Rígido Tiro Alto",
    categoria: "Jeans",
    precioMayorista: 16500,
    precioSugerido: 29500,
    stock: 15,
    detalle: "Talles 36 al 46 · Celeste y Azul",
    imagen: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=75",
    creadoEn: Date.now() - 3000
  },
  {
    id: "demo_3",
    nombre: "Buzo Friza Invisible Básico",
    categoria: "Abrigos",
    precioMayorista: 13800,
    precioSugerido: 25000,
    stock: 8,
    detalle: "Talles 1 al 5 · Negro, Gris, Crudo",
    imagen: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=75",
    creadoEn: Date.now() - 2000
  },
  {
    id: "demo_4",
    nombre: "Top Morley Rib Elastizado",
    categoria: "Tops",
    precioMayorista: 4900,
    precioSugerido: 9500,
    stock: 30,
    detalle: "Talle único adaptable · Varios tonos",
    imagen: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=75",
    creadoEn: Date.now() - 1000
  }
];

// Utilidades globales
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

// =======================================================
// MOTOR DE DATOS (FIREBASE REALTIME DB + RESPALDO LOCAL)
// =======================================================
const StoreDB = (() => {
  const LS_PROD = "tec_productos_v1";
  const LS_VENTAS = "tec_ventas_v1";
  let db = null;
  let esFirebase = false;

  function init() {
    const cfg = TIENDA_CONFIG.firebase;
    const configurado =
      cfg &&
      cfg.databaseURL &&
      cfg.databaseURL.startsWith("https://") &&
      !cfg.databaseURL.includes("TU_PROYECTO") &&
      typeof firebase !== "undefined";

    if (configurado) {
      try {
        if (!firebase.apps.length) {
          firebase.initializeApp(cfg);
        }
        db = firebase.database();
        esFirebase = true;
      } catch (err) {
        console.error("Error conectando Firebase, pasando a modo local:", err);
        esFirebase = false;
      }
    }

    if (!esFirebase) {
      if (!localStorage.getItem(LS_PROD)) {
        localStorage.setItem(LS_PROD, JSON.stringify(PRODUCTOS_DEMO));
      }
      if (!localStorage.getItem(LS_VENTAS)) {
        localStorage.setItem(LS_VENTAS, JSON.stringify([]));
      }
    }
    return esFirebase;
  }

  function leerLocal(clave) {
    try {
      return JSON.parse(localStorage.getItem(clave) || "[]");
    } catch {
      return [];
    }
  }

  function guardarLocal(clave, datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
    window.dispatchEvent(new CustomEvent("tec_local_update", { detail: { clave } }));
  }

  function escucharProductos(callback) {
    if (esFirebase) {
      db.ref("productos").on("value", (snap) => {
        const val = snap.val() || {};
        const lista = Object.keys(val)
          .map((key) => ({ ...val[key], id: key }))
          .sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
        callback(lista);
      });
    } else {
      const emitir = () => {
        const lista = leerLocal(LS_PROD).sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
        callback(lista);
      };
      emitir();
      window.addEventListener("storage", (e) => {
        if (e.key === LS_PROD) emitir();
      });
      window.addEventListener("tec_local_update", (e) => {
        if (e.detail.clave === LS_PROD) emitir();
      });
    }
  }

  function escucharVentas(callback) {
    if (esFirebase) {
      db.ref("ventas").on("value", (snap) => {
        const val = snap.val() || {};
        const lista = Object.keys(val)
          .map((key) => ({ ...val[key], id: key }))
          .sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
        callback(lista);
      });
    } else {
      const emitir = () => {
        const lista = leerLocal(LS_VENTAS).sort((a, b) => (b.creadoEn || 0) - (a.creadoEn || 0));
        callback(lista);
      };
      emitir();
      window.addEventListener("storage", (e) => {
        if (e.key === LS_VENTAS) emitir();
      });
      window.addEventListener("tec_local_update", (e) => {
        if (e.detail.clave === LS_VENTAS) emitir();
      });
    }
  }

  async function guardarProducto(producto) {
    const limpio = {
      nombre: producto.nombre.trim(),
      categoria: producto.categoria.trim() || "General",
      precioMayorista: Math.max(0, Number(producto.precioMayorista) || 0),
      precioSugerido: Math.max(0, Number(producto.precioSugerido) || 0),
      stock: Math.max(0, Math.floor(Number(producto.stock) || 0)),
      detalle: (producto.detalle || "").trim(),
      imagen: producto.imagen || "",
      creadoEn: producto.creadoEn || Date.now()
    };

    if (esFirebase) {
      if (producto.id) {
        await db.ref(`productos/${producto.id}`).update(limpio);
        return producto.id;
      } else {
        const nuevaRef = db.ref("productos").push();
        limpio.id = nuevaRef.key;
        await nuevaRef.set(limpio);
        return nuevaRef.key;
      }
    } else {
      const lista = leerLocal(LS_PROD);
      if (producto.id) {
        const idx = lista.findIndex((p) => p.id === producto.id);
        if (idx !== -1) {
          lista[idx] = { ...lista[idx], ...limpio, id: producto.id };
        }
      } else {
        limpio.id = "prod_" + Date.now();
        lista.unshift(limpio);
      }
      guardarLocal(LS_PROD, lista);
      return limpio.id;
    }
  }

  async function actualizarStock(id, nuevoStock) {
    const stockFinal = Math.max(0, Math.floor(Number(nuevoStock) || 0));
    if (esFirebase) {
      await db.ref(`productos/${id}/stock`).set(stockFinal);
    } else {
      const lista = leerLocal(LS_PROD);
      const item = lista.find((p) => p.id === id);
      if (item) {
        item.stock = stockFinal;
        guardarLocal(LS_PROD, lista);
      }
    }
  }

  async function eliminarProducto(id) {
    if (esFirebase) {
      await db.ref(`productos/${id}`).remove();
    } else {
      const lista = leerLocal(LS_PROD).filter((p) => p.id !== id);
      guardarLocal(LS_PROD, lista);
    }
  }

  async function registrarVenta(datosVenta) {
    const codigo = "TEC-" + Math.floor(1000 + Math.random() * 9000);
    const venta = {
      codigo,
      fecha: new Date().toLocaleString("es-AR"),
      creadoEn: Date.now(),
      cliente: datosVenta.cliente.trim(),
      telefono: (datosVenta.telefono || "").trim(),
      entrega: datosVenta.entrega,
      direccion: (datosVenta.direccion || "").trim(),
      notas: (datosVenta.notas || "").trim(),
      items: datosVenta.items,
      totalPrendas: datosVenta.totalPrendas,
      total: datosVenta.total,
      estado: "Confirmada"
    };

    if (esFirebase) {
      const descontados = [];
      for (const item of venta.items) {
        const refStock = db.ref(`productos/${item.id}/stock`);
        const res = await refStock.transaction((actual) => {
          const disp = Number(actual || 0);
          if (disp < item.cantidad) return; // Aborta si no alcanza el stock
          return disp - item.cantidad;
        });

        if (!res.committed) {
          // Revertir los descuentos previos si un artículo falló
          for (const prev of descontados) {
            await db.ref(`productos/${prev.id}/stock`).transaction((c) => Number(c || 0) + prev.cantidad);
          }
          throw new Error(`No hay stock suficiente de "${item.nombre}". Revisá las cantidades.`);
        }
        descontados.push(item);
      }

      const ventaRef = db.ref("ventas").push();
      venta.id = ventaRef.key;
      await ventaRef.set(venta);
      return venta;
    } else {
      const lista = leerLocal(LS_PROD);
      for (const item of venta.items) {
        const prod = lista.find((p) => p.id === item.id);
        if (!prod || prod.stock < item.cantidad) {
          throw new Error(`No hay stock suficiente de "${item.nombre}".`);
        }
      }
      for (const item of venta.items) {
        const prod = lista.find((p) => p.id === item.id);
        prod.stock -= item.cantidad;
      }
      guardarLocal(LS_PROD, lista);

      const ventas = leerLocal(LS_VENTAS);
      venta.id = "venta_" + Date.now();
      ventas.unshift(venta);
      guardarLocal(LS_VENTAS, ventas);
      return venta;
    }
  }

  async function cambiarEstadoVenta(venta, nuevoEstado) {
    if (esFirebase) {
      if (nuevoEstado === "Anulada") {
        const res = await db.ref(`ventas/${venta.id}/estado`).transaction((actual) => {
          if (actual === "Anulada") return; // Evita devolver stock dos veces
          return "Anulada";
        });
        if (res.committed) {
          for (const item of venta.items || []) {
            const snap = await db.ref(`productos/${item.id}`).once("value");
            if (snap.exists()) {
              await db.ref(`productos/${item.id}/stock`).transaction((c) => Number(c || 0) + Number(item.cantidad || 0));
            }
          }
        }
      } else {
        await db.ref(`ventas/${venta.id}/estado`).set(nuevoEstado);
      }
    } else {
      const ventas = leerLocal(LS_VENTAS);
      const target = ventas.find((v) => v.id === venta.id);
      if (!target) return;

      if (nuevoEstado === "Anulada" && target.estado !== "Anulada") {
        target.estado = "Anulada";
        const lista = leerLocal(LS_PROD);
        for (const item of target.items || []) {
          const prod = lista.find((p) => p.id === item.id);
          if (prod) prod.stock += Number(item.cantidad || 0);
        }
        guardarLocal(LS_PROD, lista);
      } else {
        target.estado = nuevoEstado;
      }
      guardarLocal(LS_VENTAS, ventas);
    }
  }

  return {
    init,
    get esFirebase() {
      return esFirebase;
    },
    escucharProductos,
    escucharVentas,
    guardarProducto,
    actualizarStock,
    eliminarProducto,
    registrarVenta,
    cambiarEstadoVenta
  };
})();
