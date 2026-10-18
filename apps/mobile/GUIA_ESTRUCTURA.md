# Rafitas Games — frontend móvil

Este proyecto está preparado para colocarse en `RafitasGamesApp/apps/mobile`.
Se conservó el diseño de las pantallas, la navegación existente y los datos de demostración del prototipo original.

## Estructura

- `src/features/<modulo>/screens/`: pantallas particulares de cada módulo.
- `src/components/`: componentes visuales compartidos entre módulos.
- `src/navigation/`: rutas y navegación existentes.
- `src/store/` y `src/data/`: estado y datos de prueba (no son backend).
- `src/constants/`, `src/types/`, `src/utils/`: código compartido.

Cuando un módulo necesite componentes exclusivos o acceso a la API, agregar dentro de él `components/` o `services/`. No se crearon carpetas vacías.

## Instalación y verificación

Desde `apps/mobile`:

```sh
npm ci
npm run typecheck
npx expo start
```

Si TypeScript muestra un error, no integrar cambios a `main` hasta corregirlo. Comprobar las pantallas y la navegación en el dispositivo.

## Integración en Git

Si ya guardaste la versión inicial en `feature/mobile-setup`, reemplaza **solo el contenido** de `apps/mobile` por esta entrega (sin copiar `node_modules/`, `.expo/` ni `.git/`). Después:

```sh
git status
git add apps/mobile
git commit -m "refactor(mobile): organizar pantallas por funcionalidades"
```

Publica tu rama y crea un Pull Request. No hagas estos cambios directamente en `main`.

## Alcance de la reestructuración

- Se movieron 27 pantallas de `src/screens/` a `src/features/<modulo>/screens/`.
- Se actualizaron importaciones relativas en los archivos TypeScript.
- No se cambió la navegación, diseño, reglas de prueba ni lógica del prototipo.
- Se verificó `npm run typecheck` sin errores en el entorno de preparación.
- No se verificó el diseño visual en un dispositivo después de la reorganización; esa prueba queda pendiente.
