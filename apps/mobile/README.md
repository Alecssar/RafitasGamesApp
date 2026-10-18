# Rafitas Games Mobile Demo

## Qué es

Prototipo visual y navegable de la **aplicación móvil del Dueño / Administrador** de Rafitas Games, implementado en **React Native + TypeScript** a partir de los diseños de Figma.

## Estado

**Demo académica.** No contiene todavía backend, API, base de datos ni autenticación real. Todo funciona en memoria del teléfono y vuelve a su estado inicial al cerrar sesión o cerrar la app.

Es un proyecto **independiente**: no depende de `RafitasGamesApp` y no modifica nada de ese repositorio.

```
Documents/
    RafitasGamesApp/          ← proyecto real (no se toca)
    RafitasGamesMobileDemo/   ← esta demo
```

### Sobre Expo

Para esta demo se usa **Expo (SDK 57, React Native 0.86)** porque permite instalar, ejecutar y mostrar la app en Android con muy pocos pasos. Es una herramienta para el prototipo, **no una decisión definitiva** sobre la arquitectura de producción.

## Requisitos

- **Node.js 20.19 o superior** (recomendado Node 22 LTS) — incluye `npm`.
- **Visual Studio Code** (opcional, para abrir el proyecto).
- Para verla en el celular: la app **Expo Go** (Play Store) en un Android, conectado a la **misma red Wi‑Fi** que la computadora.
- Para verla en emulador: **Android Studio** con un emulador (AVD) creado.

## Instalación

Dentro de la carpeta `RafitasGamesMobileDemo`:

```bash
npm install
```

> El ZIP no incluye `node_modules` ni lockfile (ver "Notas técnicas"). `npm install` descarga todo y crea `package-lock.json`.
> Si al ejecutar Expo aparece un aviso de versiones, corre `npx expo install --fix` una sola vez.

## Ejecución

```bash
npm start
```

Se abre el servidor de Expo con un código QR en la terminal.

## Android

### Dispositivo físico (lo más rápido)

1. Instala **Expo Go** desde Play Store.
2. Conecta el celular a la **misma Wi‑Fi** que la computadora.
3. Ejecuta `npm start`.
4. En Expo Go toca **Scan QR code** y escanea el QR de la terminal.

Si la red de la escuela bloquea la conexión, usa: `npx expo start --tunnel`.

Si Expo Go dice que el proyecto usa otra versión del SDK, conecta el celular por USB con depuración activada y usa `npm run android` (Expo instala automáticamente la versión correcta de Expo Go), o actualiza el proyecto con `npx expo install expo@latest --fix`.

### Emulador

1. Abre Android Studio → **Device Manager** → inicia un emulador.
2. Ejecuta:

```bash
npm run android
```

(o `npm start` y presiona la tecla **a**).

### Respaldo en la laptop

Si no hay celular ni emulador disponibles: `npm run web` abre la misma app en el navegador. Para que se vea como teléfono, abre las herramientas de desarrollador (F12) y activa la vista de dispositivo móvil (390 px).

## Cómo presentarla (guion sugerido, ~3 min)

1. **Login**: deja el campo vacío y toca *Ingresar* → muestra la validación. Escribe cualquier código, toca el **ojo** para mostrar/ocultar, e *Ingresar*.
2. **Dashboard**: 13 consolas (dato real), ocupadas, apartados, desveladas, caja y transferencias.
3. **Ver consolas** → las 13 con su estado. Toca una **Disponible** → configura *Promoción · 3 horas* → *Continuar al resumen* → *Registrar pago* → *Efectivo* → **sesión activa** con cronómetro; prueba *Pausar / Reanudar*.
4. **Inicio** → el número de ocupadas subió.
5. **Caja** → *Preparar precorte* → cambia el conteo → *Generar precorte* → *Confirmar cierre oficial* → historial de cortes.
6. **Más** → Apartados, Desveladas (nueva desvelada con anticipo del 30 %), Pagos/Transferencias (verificar), Estadísticas y Configuración.
7. **Cerrar sesión** (al final de *Más*) → regresa al Login.

En Android también funciona el botón físico **Atrás**.

## Pantallas incluidas (código del Figma)

| Figma | Pantalla | Archivo |
|---|---|---|
| M-01 | Iniciar sesión | `src/screens/LoginScreen.tsx` |
| Frame 11 | Dashboard | `src/screens/DashboardScreen.tsx` |
| M-03 | Consolas | `src/screens/ConsolesScreen.tsx` |
| M-04 / 05 / 06 | Configurar sesión, Resumen, Sesión activa | `src/screens/sessions/` |
| M-07A / B / C | Registrar pago (total, anticipo, restante) | `src/screens/payments/RegisterPaymentScreen.tsx` |
| M-08 | Pagos / Transferencias | `src/screens/payments/TransfersScreen.tsx` |
| M-09 / 10 / 11 | Apartados | `src/screens/reservations/` |
| M-12 / 13 / 14A / 14B | Desveladas | `src/screens/overnights/` |
| M-15 | Jornada / Caja | `src/screens/CashDayScreen.tsx` |
| M-16 a M-20 | Abrir jornada, Precorte, Cierre, Historial y Detalle de corte | `src/screens/cash/` |
| M-21 | Estadísticas | `src/screens/StatsScreen.tsx` |
| M-22 a M-26 | Configuración, Tarifas, Promociones, Catálogo, Seguridad | `src/screens/settings/` |
| M-00 | Más opciones + Cerrar sesión | `src/screens/MoreScreen.tsx` |

## Datos de demostración

**Datos confirmados del negocio** → `src/constants/business.ts`
13 consolas físicas · Series S $16/h · Series X $19/h · Promoción Series S 3 h = $40 y 5 h = $60 · Desvelada S $120 y X $150 por persona · control extra $5 (2 incluidos, máx. 5) · máx. 4 personas por consola en desvelada · anticipo mínimo 30 % · tolerancia 10 min.

**Datos MOCK (ficticios)** → `src/data/mockData.ts`
5 ocupadas, 2 apartadas, distribución Series S/X entre las 13 consolas, sesiones en curso, montos de caja ($500 fondo, $980 cobros, $150 retiros, $350 transferencias), nombres de clientes, transferencias, desveladas, cortes, conteos de artículos y estadísticas.

Todo lo mock está marcado con `// DEMO DATA` y centralizado en ese archivo.

## Figma

La interfaz se implementó a partir de las exportaciones de los frames del Figma (colores, medidas, radios, tipografías Montserrat y Lato y barra inferior con el color de cada pestaña). La imagen del control del Login es la del frame M-01 (`assets/images/login-hero.png`); para mayor nitidez se puede reemplazar por una exportación 3x del mismo frame con el mismo nombre.

Ajustes respecto al Figma, por indicación del proyecto:

- El nombre en el Login es **"Rafitas Games"** (en el Figma decía "Rafita Games").
- Se agregó **Cerrar sesión** al final de *Más opciones*.
- *Promociones*: Series X aparece "Sin vigente" porque no hay una promoción X confirmada.
- *Estadísticas* muestra los indicadores confirmados (ingresos, sesiones, desveladas y estado de consolas) en lugar de "sesiones por consola".
- *Seguridad*: cambiar la clave del Dueño pide clave actual, nueva y confirmación.

## Estructura

```
App.tsx                 carga fuentes y monta la app
src/
  components/           AppHeader, BottomNavigation, StatCard, StatusBadge, Buttons, Card, Fields, ConsoleCard…
  screens/              pantallas (ver tabla)
  navigation/           rutas y navegación local (sin librerías extra)
  store/DemoStore.tsx   estado en memoria de la demo
  constants/            tema (colores del Figma) y reglas del negocio
  data/mockData.ts      datos de demostración
  utils/                formatos, precios, alertas
assets/images/          imagen del Login
```

## Futuro

En el proyecto real se integrarán:

- autenticación con la clave administrativa (vía API);
- API ASP.NET;
- base de datos SQL Server;
- datos en tiempo real (consolas, caja, transferencias).

Los puntos a reemplazar están marcados con `// DEMO ONLY` y `// DEMO DATA`.

## Notas técnicas

- El paquete se generó en un entorno sin acceso al registro de npm, por eso no trae lockfile; las versiones del `package.json` son las de la plantilla oficial de Expo SDK 57 y `npm install` genera el `package-lock.json`.
- Comprobación de tipos: `npm run typecheck`.
