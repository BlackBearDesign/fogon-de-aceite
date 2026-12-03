# Fogón de Aceite — Sistema integral

Fase 1 (estructura, conexión, usuarios y permisos) + arranque de Fase 2 (menú público leyendo el catálogo real).

## Estructura
```
backend/   → código de Google Apps Script (API + validaciones). Se copia al editor de Apps Script.
docs/      → sitio web (GitHub Pages sirve esta carpeta)
  index.html          Menú público
  login.html          Acceso del personal
  admin/              Panel del propietario
  pos/                Interfaz del empleado (Fase 1: disponibilidad)
  assets/             CSS, JS, imágenes
database/  → documentación de las hojas de Google Sheets
```

## Instalación (resumen)
1. Apps Script: crear proyecto, pegar los .gs y appsscript.json, ejecutar `setupInicial`, implementar como Aplicación web.
2. Pegar la URL `/exec` en `docs/assets/js/config.js`.
3. Subir el repo a GitHub y activar Pages (rama main, carpeta /docs).

## Seguridad
- Las hojas de Google Sheets NO se comparten ni se publican: solo el backend las lee.
- Contraseñas con sal + hash; sesiones con token que vence a las 12 h; bloqueo tras 5 intentos fallidos.
- Permisos validados en el servidor (público / empleado / admin).
- Datos bancarios y Wi-Fi marcados como privados: no salen en `menu.publico`.

## Pendiente de definir por el negocio
Dirección, datos bancarios, Wi-Fi, URL de reseñas, costo extra de complementos, fotos de productos.
