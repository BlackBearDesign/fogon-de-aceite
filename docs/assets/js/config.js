/* ÚNICO archivo que se edita para conectar el frontend con el backend.
   Pega aquí la URL de la implementación de Apps Script (termina en /exec). */
window.TFT_CONFIG = {
  API_URL: "https://script.google.com/macros/s/AKfycbxq2e2FUv4bweluJaGhxxNLa20kkPcqOnfR-_RjcghD4W_0vMUHhRN-mQmXjIMJ_EmKDg/exec",
  /* Banner animado de la portada. Edita textos, fotos (assets/img/productos/...), color y a qué sección lleva (cat). */
  SLIDES: [
    { titulo: "Tortas", sub: "Desde $20. Rápidas, ricas y al mejor precio.", img: "assets/img/productos/torta-cubana.png", cat: "cat_tortas", color: "#8a0b07" },
    { titulo: "Chilaquiles", sub: "Verdes, rojos o mole. Con agua de sabor y pan por $65.", img: "assets/img/productos/chilaquiles-promo-verdes.png", cat: "cat_platillos", color: "#1d5a14" },
    { titulo: "Aguas frescas", sub: "Medio litro $15 · Un litro $25.", img: "assets/img/productos/agua-jamaica.png", cat: "cat_bebidas", color: "#6a0e36" },
    { titulo: "Entrega a domicilio", sub: "Sin costo. Aplican restricciones.", img: "assets/img/productos/hotdog-sencillo.png", cat: "", color: "#4a3500" }
  ],
  /* Datos del negocio que se muestran en el menú público.
     Tienen prioridad sobre lo que diga la hoja de Configuración. */
  NEGOCIO: {
    nombre_negocio: "Fogón de Aceite",
    eslogan: "",
    direccion: "Calle Puebla, a 60 metros de la gasolinera, sobre la Av. 15 de Mayo, principal a San Pedro Zacachimalpa."
  }
};
