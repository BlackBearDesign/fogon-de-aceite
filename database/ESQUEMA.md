# Hojas de Google Sheets
Se crean automáticamente con `setupInicial()` (ver backend/Schema.gs). Toda fila usa una columna `id` única; nunca el número de fila.

| Hoja | Estado |
|---|---|
| Categorias, Productos, Disponibilidad, Usuarios, Sesiones, Configuracion, Auditoria | En uso (Fase 1) |
| Ventas, DetalleVentas | Fase 3 |
| Promociones, DetallePromociones | Fase 5 |
| Temporadas, CapasDiseno, RecursosGraficos | Fase 6 |
| CodigosQR | Fase 7 |
| Cajas | Opcional |

## Variantes (columna variantes_json)
`[{"nombre":"Tamaño","obligatorio":true,"opciones":[{"nombre":"Chico","extra":0},{"nombre":"Grande","extra":10}]}]`
El precio final = `precio` base + suma de los `extra` elegidos.
