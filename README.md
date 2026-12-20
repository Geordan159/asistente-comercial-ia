# FríoGestor · Asistente comercial para empresas de aire acondicionado (Perú)

Prototipo funcional (v0.1) de una plataforma para gestionar **clientes, solicitudes, cotizaciones en soles (S/) y agenda técnica** de empresas de instalación, mantenimiento y reparación de aire acondicionado. Interfaz 100 % en español, pensada primero para pantallas móviles.

> ⚠️ **Es una demo.** Todos los datos (nombres, teléfonos `9000001xx`, precios) son **ficticios**. No hay conexión a WhatsApp, APIs externas, pagos ni credenciales. Todo se guarda solo en el `localStorage` de tu navegador.

## Funciones

| Pestaña | Qué hace |
|---|---|
| **Panel** | Indicadores (solicitudes del mes, cotizaciones pendientes y monto, aprobado del mes, tasa de cierre), gráfico de 7 días, cotizaciones por seguir y próximos servicios. |
| **WhatsApp** | Simulador de atención automática estilo WhatsApp: cotiza, muestra precios, agenda visita o deriva a un asesor. Crea cliente, solicitud, cotización y cita reales (en la demo). |
| **Clientes** | Registro de clientes (validación de celular peruano) y de solicitudes con estados; búsqueda; ficha con historial. |
| **Cotizar** | Generador de cotizaciones: servicios del catálogo, cantidades, precio editable, descuento %, IGV, validez; copiar texto para WhatsApp e imprimir/PDF. Seguimiento: pendientes, "por seguir" (3+ días sin respuesta), vencidas, aprobar/rechazar, recordatorio. |
| **Agenda** | Servicios técnicos por día, con técnico asignado y detección de choques de horario. |
| **Precios** | Catálogo de servicios y precios (S/ sin IGV), IGV, nombre comercial y técnicos. |

### Qué está simulado (marcado con la etiqueta **SIMULADO** en la app)
- El chat de WhatsApp (guion local, sin IA ni WhatsApp real).
- «Enviar cotización» y «Recordatorio»: solo cambian el estado y dejan registro; no se envía ningún mensaje.
- Asignación de técnico (regla simple por disponibilidad).

## Cómo ejecutarlo

No requiere instalar nada ni compilar. Son archivos estáticos (`index.html`, `css/`, `js/`).

```bash
python3 -m http.server 8080 --bind 0.0.0.0
```

## Cómo verlo desde un iPhone

**Opción A – misma red Wi‑Fi (recomendada, sin publicar nada):**
1. En la computadora donde descargaste el repositorio, ejecuta el comando de arriba dentro de la carpeta del proyecto.
2. Averigua la IP local de la computadora (Mac: `ipconfig getifaddr en0`; Windows: `ipconfig`; Linux: `hostname -I`), por ejemplo `192.168.1.20`.
3. Conecta el iPhone a la **misma Wi‑Fi**, abre **Safari** y entra a `http://192.168.1.20:8080`.
4. Opcional, para usarla como app: botón **Compartir → Añadir a pantalla de inicio**.

**Opción B – GitHub Pages (publica el sitio en internet; no está activado):** en *Settings → Pages* del repositorio, elige la rama y la carpeta raíz. Como el repositorio es público, cualquiera con el enlace verá la demo (solo datos ficticios). Actívalo solo si lo decides.

**Opción C – sin servidor:** copia la carpeta al iPhone y ábrela con una app de archivos con vista previa web; el funcionamiento puede variar, por eso se recomienda la opción A.

> Los datos viven en el navegador de cada dispositivo. «Precios → Restablecer datos de ejemplo» vuelve al estado inicial.

## Pruebas

```bash
node tests/unit.js                      # lógica pura: totales, IGV, teléfonos, fechas, bot (9 pruebas)
# E2E en un móvil emulado (requiere Playwright + Chromium) con el sitio servido en :8080:
BASE_URL=http://localhost:8080 node tests/e2e.js [carpeta_de_capturas]   # 24 pasos
```
Abre la app con `?fast` (`index.html?fast`) para quitar las pausas de "escribiendo…" del simulador.

## Estructura
```
index.html        Estructura y metadatos móviles (iOS)
css/styles.css    Estilos (azul oscuro, blanco y turquesa)
js/calc.js        Lógica pura sin DOM (cálculos, validaciones, utilidades del bot)
js/app.js         Interfaz, estado y persistencia
tests/            Pruebas unitarias y E2E
```

## Pendiente / siguientes pasos
- Integración real con WhatsApp Business (Cloud API) y un asistente con IA.
- Base de datos en la nube, cuentas de usuario/roles y sincronización entre dispositivos.
- Facturación electrónica (SUNAT), pagos y firma/aceptación de cotizaciones online.
- Recordatorios automáticos programados, notificaciones y exportación (PDF/Excel).
- Vista de calendario semanal/mensual y ruteo de técnicos.
- Pruebas en dispositivos iPhone reales (aquí solo se probó con Chromium móvil emulado).
