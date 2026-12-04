/* ÚNICO archivo que se edita para conectar el frontend con el backend.
   Pega aquí la URL de la implementación de Apps Script (termina en /exec). */
window.TFT_CONFIG = {
  API_URL: "https://script.google.com/macros/s/AKfycbxq2e2FUv4bweluJaGhxxNLa20kkPcqOnfR-_RjcghD4W_0vMUHhRN-mQmXjIMJ_EmKDg/exec",
  /* Banner animado de la portada. Edita textos, fotos (assets/img/productos/...), color y a qué sección lleva (cat). */
  SLIDES: [
    { titulo: "Tortas", sub: "Desde $20. Rápidas, ricas y al mejor precio.", cat: "cat_tortas", imgs: [
      { img: "assets/img/productos/torta-cubana.png", color: "#0d3b66" }, { img: "assets/img/productos/torta-milanesa-pollo.png", color: "#0b4f4a" }, { img: "assets/img/productos/torta-huevo-jamon.png", color: "#3b1d63" }, { img: "assets/img/productos/torta-chorizo-queso.png", color: "#12326b" } ] },
    { titulo: "Chilaquiles y enchiladas", sub: "Con agua de sabor y pan por $65.", cat: "cat_platillos", imgs: [
      { img: "assets/img/productos/chilaquiles-promo-verdes.png", color: "#5c1030" }, { img: "assets/img/productos/chilaquiles-promo-roja-chipotle.png", color: "#0f4d2e" }, { img: "assets/img/productos/enchiladas-mole.png", color: "#0b4a5a" }, { img: "assets/img/productos/enchiladas-verdes.png", color: "#5a1a4a" } ] },
    { titulo: "Aguas frescas", sub: "Medio litro $15 · Un litro $25.", cat: "cat_bebidas", imgs: [
      { img: "assets/img/productos/agua-jamaica.png", color: "#0a5560" }, { img: "assets/img/productos/agua-horchata-arroz.png", color: "#3b1d63" }, { img: "assets/img/productos/agua-tamarindo.png", color: "#0d3b66" }, { img: "assets/img/productos/agua-limon-pepino.png", color: "#5c1a4a" }, { img: "assets/img/productos/agua-horchata-coco.png", color: "#5a0f1c" } ] },
    { titulo: "Antojitos", sub: "Hot dogs desde $30 · Cemitas desde $55 · Nachos desde $45.", cat: "cat_hotdogs", imgs: [
      { img: "assets/img/productos/hotdog-sencillo.png", color: "#12326b" }, { img: "assets/img/productos/cemita-pechuga-pollo.png", color: "#3a1459" }, { img: "assets/img/productos/nachos.png", color: "#0a4d52" } ] }
  ],
  /* Ubicación del restaurante para el mapa de entrega. CENTRO APROXIMADO de San Pedro Zacachimalpa:
     pon aquí el punto exacto (en Google Maps, clic derecho sobre el local y copia las coordenadas).
     zonaKm = radio de la zona de entrega gratis en kilómetros (0 = sin círculo ni aviso). */
  RESTAURANTE: { lat: 18.9428, lng: -98.1561, zonaKm: 0 },
  /* Datos del negocio que se muestran en el menú público.
     Tienen prioridad sobre lo que diga la hoja de Configuración. */
  NEGOCIO: {
    nombre_negocio: "Fogón de Aceite",
    eslogan: "",
    direccion: "Calle Puebla, a 60 metros de la gasolinera, sobre la Av. 15 de Mayo, principal a San Pedro Zacachimalpa."
  }
};
