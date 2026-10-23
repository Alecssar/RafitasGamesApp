# Rafitas Games — Configuración local del backend

Este documento es para los integrantes del equipo que usarán la API ASP.NET Core 8 y PostgreSQL 17 en su propia computadora. **No se comparte una sola base de datos local**: cada integrante tiene sus propios registros de prueba.

## 1. Requisitos

- Visual Studio Community 2022 con SDK de .NET 8.
- PostgreSQL 17. pgAdmin 4 es opcional.
- Acceso al repositorio GitHub del equipo.

## 2. Descargar los cambios

1. Cambiar a la rama `main` **después** de que se haya fusionado el PR de `feature/database-model`.
2. Hacer **Pull**.
3. Abrir la solución ubicada en `apps/api/`.
4. En Visual Studio, establecer `RafitasGames.Api` como proyecto de inicio.

## 3. Crear base local y contraseña privada

En pgAdmin, crear la base `rafitas_games` (o confirmar que existe). Cada integrante utiliza su propio servidor PostgreSQL local.

En Visual Studio: clic derecho en `RafitasGames.Api` → **Administrar secretos de usuario**. Guardar en el archivo de secretos (que permanece fuera de GitHub):

```json
{
  "ConnectionStrings:DefaultConnection": "Host=localhost;Port=5432;Database=rafitas_games;Username=postgres;Password=TU_CONTRASEÑA_LOCAL"
}
```

No compartir contraseñas ni colocarlas en `appsettings.json`.

## 4. Aplicar migraciones

En Visual Studio: **Herramientas → Administrador de paquetes NuGet → Consola del Administrador de paquetes**.

```powershell
Update-Database -Project RafitasGames.Infrastructure -StartupProject RafitasGames.Api
```

Si falta `Update-Database`, verificar que `Microsoft.EntityFrameworkCore.Tools` (8.0.x) esté restaurado en el proyecto. **No utilizar `EnsureCreated()` ni crear las tablas manualmente**. Se esperan 20 tablas del negocio y `__EFMigrationsHistory` (21 en total).

## 5. Cargar catálogos y registros de prueba una sola vez

En una **terminal ubicada en `apps/api`**, ejecutar:

```powershell
dotnet run --project src/RafitasGames.Api -- --SeedDevelopmentData=true
```

Se requiere el entorno `Development` (normalmente configurado en el perfil local `Properties/launchSettings.json`). La aplicación muestra `Datos iniciales de desarrollo cargados correctamente.` y queda ejecutándose como API hasta que se detenga con Ctrl+C.

**En un inicio normal no se vuelve a ejecutar el seeder**:

```powershell
dotnet run --project src/RafitasGames.Api
```

También es posible ejecutar normalmente desde Visual Studio con Ctrl+F5.

### Registros que se preparan

| Tabla | Datos |
| --- | --- |
| `TipoConsola` | Xbox Series S, Xbox Series X |
| `EstadoConsola` | Disponible, Ocupada, Apartada, Pausada |
| `TipoServicio` | Juego por hora, Desvelada (etiquetas técnicas del modelo) |
| `Tarifa` | Series S $16/h; Series X $19/h; desveladas S $120/persona y X $150/persona |
| `Promocion` | Series S 3h/$40 y 5h/$60 |
| `PrecioControlExtra` | $5 por control extra por sesión |
| `TipoArticulo` | Controles, Headsets Astro A10, Cables, Pilas, Cargadores |
| `Consola` | 13 consolas de PRUEBA Series S, numeradas 1–13 y disponibles |

La distribución real de Series S y Series X aún no está confirmada. **Las 13 Series S son exclusivamente datos ficticios de desarrollo**. El seeder no sustituye datos ya existentes ni cambia tarifas previamente registradas, pero debe usarse solo en bases de prueba, no en producción.

`Rol` **no se precarga**: su campo `ContraseniaHash` requiere un mecanismo seguro de generación de hashes y claves privadas que se implementará junto con la autenticación. Tampoco se inventan valores de estados de apartados ni parámetros de configuración no especificados. Esto no impide que el equipo desarrolle los demás módulos.

## 6. Verificación

- En pgAdmin: `Databases → rafitas_games → Schemas → public → Tables` → Refresh.
- Deben existir 21 tablas, incluida `__EFMigrationsHistory`.
- Revisar `Consola`, `Tarifa`, `Promocion`, `EstadoConsola` y `TipoConsola`.
- Compilar la solución en Visual Studio; se esperan 0 errores.

## 7. Reglas del equipo

- No subir contraseñas, `secrets.json`, `bin/`, `obj/` ni `.vs/` al repositorio.
- Compartir **código y migraciones**, no una copia de la base de datos de otro integrante.
- Si hay cambios posteriores en el esquema, coordinarlos mediante EF Core Migrations y Pull Requests.
- No modificar tablas directamente en pgAdmin para cambiar el esquema del proyecto.
- Base de datos y API son distintas: por el momento la API no está alojada en un servidor público. Para probar desde un teléfono será necesario que ese dispositivo alcance la API del equipo desarrollador por red, y nunca conectarlo directamente a PostgreSQL.
