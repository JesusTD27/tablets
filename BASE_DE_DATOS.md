# Base de Datos — Prestamo de Tablets

## Tipo de base de datos

**PostgreSQL** (versión administrada por Replit, compatible con cualquier proveedor PostgreSQL estándar).

---

## Donde hostear

| Opcion | Precio | Recomendacion |
|---|---|---|
| **Replit** (actual) | Gratis con la app ya publicada | Mas simple, todo en un solo lugar |
| **Supabase** | Gratis hasta 500MB | Ideal si queres un panel visual para ver los datos |
| **Railway** | Gratis con limite mensual | Buena opcion si migrás el backend a otro servidor |
| **Neon** | Gratis hasta 3GB | PostgreSQL serverless, muy rapido |

Para migrar a cualquiera de estas opciones solo hay que cambiar el valor de `DATABASE_URL` en los secretos del proyecto.

---

## Tablas

### 1. `usuarios`

Almacena las personas que pueden pedir prestadas las tablets.

| Columna | Tipo | Nulo | Valor por defecto | Descripcion |
|---|---|---|---|---|
| `id` | `integer` | NO | auto-incremental | Clave primaria |
| `nombre` | `text` | NO | — | Nombre de la persona |
| `apellido` | `text` | NO | — | Apellido de la persona |
| `created_at` | `timestamp with time zone` | NO | `now()` | Fecha de registro |

---

### 2. `tablets`

Almacena los numeros de tablets disponibles para prestar (actualmente 1 al 10).

| Columna | Tipo | Nulo | Valor por defecto | Descripcion |
|---|---|---|---|---|
| `id` | `integer` | NO | auto-incremental | Clave primaria |
| `numero` | `integer` | NO | — | Numero de la tablet (unico) |
| `created_at` | `timestamp with time zone` | NO | `now()` | Fecha de registro |

---

### 3. `prestamos`

Registra cada prestamo de tablet con firma digital. Es la tabla principal del sistema.

| Columna | Tipo | Nulo | Valor por defecto | Descripcion |
|---|---|---|---|---|
| `id` | `integer` | NO | auto-incremental | Clave primaria |
| `usuario_id` | `integer` | NO | — | FK → `usuarios.id` |
| `tablet_id` | `integer` | NO | — | FK → `tablets.id` |
| `firma` | `text` | NO | — | Imagen de la firma en base64 (data:image/png;base64,...) |
| `estado` | `text` | NO | `'pendiente'` | Estado: `pendiente` o `entregado` |
| `fecha` | `timestamp with time zone` | NO | `now()` | Fecha y hora del prestamo |

---

## Relaciones

```
usuarios (1) ──────── (N) prestamos
tablets  (1) ──────── (N) prestamos
```

- Un usuario puede tener multiples prestamos a lo largo del tiempo.
- Una tablet puede aparecer en multiples prestamos (en distintos turnos).
- En el turno actual, una tablet solo puede estar en un prestamo con estado `pendiente` a la vez.

---

## Logica de turnos

Cada "turno" empieza a las **02:00 AM** (hora Argentina, UTC-3) y termina a las 02:00 AM del dia siguiente.

- Si el reloj marca menos de las 02:00 AM → el turno activo empezo ayer a las 02:00 AM.
- Si el reloj marca 02:00 AM o mas → el turno activo empezo hoy a las 02:00 AM.
- Los registros **no se borran**: el historial queda guardado y se puede consultar por fecha.

---

## SQL para recrear la base de datos desde cero

```sql
-- Tabla de usuarios
CREATE TABLE usuarios (
  id         SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL,
  apellido   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de tablets
CREATE TABLE tablets (
  id         SERIAL PRIMARY KEY,
  numero     INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de prestamos
CREATE TABLE prestamos (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tablet_id   INTEGER NOT NULL REFERENCES tablets(id) ON DELETE RESTRICT,
  firma       TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'pendiente',
  fecha       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Datos iniciales: tablets 1 al 10
INSERT INTO tablets (numero) VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10);

-- Datos iniciales: personas
INSERT INTO usuarios (nombre, apellido) VALUES
  ('Katerin',      'Murcia'),
  ('Laura Mayerly','Munar Gomez'),
  ('Alejandra',    'Albarracin'),
  ('Erika',        'Rocha'),
  ('Angie Paola',  'Arenas Villamil'),
  ('Angel',        'Pernia');
```

---

## Estado actual

| Tabla | Registros |
|---|---|
| `usuarios` | 7 |
| `tablets` | 10 |
| `prestamos` | 0 |

---

## Variable de entorno requerida

```
DATABASE_URL=postgresql://usuario:contrasena@host:5432/nombre_db
```

Esta variable se configura en los secretos del proyecto y no debe incluirse en el codigo fuente.

---

# Guia para mejoras futuras

Esta seccion explica paso a paso que hacer antes de tocar cualquier cosa del sistema, para evitar perder datos o romper la app.

---

## REGLA DE ORO — leer antes de cualquier cambio

> Nunca hacer clic en "Submit" en el dialogo de migraciones de la base de datos que aparece en el panel de Replit. Ese dialogo puede borrar tablas y perder todos los datos. Si aparece, cerrarlo sin hacer nada y pedir ayuda.

---

## Archivos clave del proyecto

Antes de modificar algo, conviene saber donde esta cada cosa:

| Archivo | Para que sirve |
|---|---|
| `lib/db/src/schema/prestamos.ts` | Estructura de la tabla `prestamos` |
| `lib/db/src/schema/usuarios.ts` | Estructura de la tabla `usuarios` |
| `lib/db/src/schema/tablets.ts` | Estructura de la tabla `tablets` |
| `lib/api-spec/openapi.yaml` | Contrato de la API (todos los endpoints) |
| `artifacts/api-server/src/routes/prestamos.ts` | Logica del servidor para prestamos |
| `artifacts/api-server/src/routes/usuarios.ts` | Logica del servidor para usuarios |
| `artifacts/api-server/src/routes/tablets.ts` | Logica del servidor para tablets |
| `artifacts/prestamos-tablets/src/App.tsx` | Pestanas y navegacion principal |
| `artifacts/prestamos-tablets/src/pages/FormularioPrestamo.tsx` | Formulario de nuevo prestamo |
| `artifacts/prestamos-tablets/src/pages/Historial.tsx` | Vista de historial por fecha |
| `artifacts/prestamos-tablets/src/pages/Usuarios.tsx` | Gestion de personas |
| `artifacts/prestamos-tablets/src/pages/Tablets.tsx` | Gestion de tablets |
| `artifacts/prestamos-tablets/src/components/TablaRegistros.tsx` | Tabla con estado, firma y descargas |
| `artifacts/prestamos-tablets/src/components/FirmaCanvas.tsx` | Canvas de firma digital |

---

## Paso 1 — Hacer una copia de seguridad antes de cualquier cambio

Antes de tocar codigo o la base de datos, descargar los datos actuales:

1. Abrir la app en el navegador
2. Ir a la pestana **Turno actual** o **Historial**
3. Hacer clic en **JSON** para descargar todos los registros
4. Guardar ese archivo en un lugar seguro

Esto permite recuperar los datos manualmente si algo sale mal.

---

## Paso 2 — Cambiar la hora de reinicio del turno

Actualmente el turno se reinicia a las **02:00 AM** hora Argentina.

Para cambiarlo, abrir el archivo:
```
artifacts/api-server/src/routes/prestamos.ts
```

Buscar la funcion `getTurnoRange` y cambiar el numero `2` por la hora deseada (en formato 24hs):

```typescript
// Cambiar el 2 por la hora que se quiera, por ejemplo 6 para las 6am:
if (arsHour >= 2) {   // <-- cambiar este numero
  turnoStartArs = new Date(
    Date.UTC(..., 2, 0, 0, 0)  // <-- y este tambien
  );
}
```

Despues de cambiar, reiniciar el servidor desde Replit.

---

## Paso 3 — Cambiar la zona horaria

Actualmente el sistema usa **UTC-3 (Argentina)**. Si la organizacion esta en otra zona horaria, abrir:
```
artifacts/api-server/src/routes/prestamos.ts
```

Buscar la linea:
```typescript
const ARS_OFFSET_HOURS = -3;
```

Y cambiar el `-3` por el offset correspondiente:
- Colombia, Peru, Ecuador: `-5`
- Mexico (Ciudad de Mexico): `-6`
- Chile: `-4` (o `-3` en verano)
- Espana: `+1` (o `+2` en verano)

---

## Paso 4 — Agregar una nueva columna a una tabla existente

**Ejemplo: agregar un campo "observaciones" a prestamos**

Paso 4.1 — Editar el schema en:
```
lib/db/src/schema/prestamos.ts
```
Agregar la nueva columna (siempre con `.default()` para no romper registros existentes):
```typescript
observaciones: text("observaciones").default(""),
```

Paso 4.2 — Ejecutar en la terminal de Replit:
```
cd lib/db && pnpm drizzle-kit push
```
Esto agrega la columna sin borrar ningun dato existente.

Paso 4.3 — Actualizar el archivo `lib/api-spec/openapi.yaml` para incluir el nuevo campo en el schema `Prestamo` y `CreatePrestamoBody`.

Paso 4.4 — Ejecutar el generador de codigo:
```
cd lib/api-spec && pnpm run codegen
```

Paso 4.5 — Actualizar las rutas del servidor y las pantallas del frontend para usar el nuevo campo.

---

## Paso 5 — Agregar una nueva tabla

**Ejemplo: agregar una tabla de "turnos" o "categorias"**

Paso 5.1 — Crear un nuevo archivo en:
```
lib/db/src/schema/nombre_tabla.ts
```

Paso 5.2 — Exportarlo desde:
```
lib/db/src/schema/index.ts
```
Agregar: `export * from "./nombre_tabla";`

Paso 5.3 — Ejecutar:
```
cd lib/db && pnpm drizzle-kit push
```

Paso 5.4 — Agregar los endpoints en `lib/api-spec/openapi.yaml`.

Paso 5.5 — Ejecutar el generador de codigo:
```
cd lib/api-spec && pnpm run codegen
```

Paso 5.6 — Crear el archivo de rutas en `artifacts/api-server/src/routes/` y registrarlo en `artifacts/api-server/src/routes/index.ts`.

Paso 5.7 — Crear la pagina del frontend en `artifacts/prestamos-tablets/src/pages/` y agregarla como pestaña en `App.tsx`.

---

## Paso 6 — Agregar una nueva persona o tablet

La forma correcta es **desde la propia app**, usando las pestanas **Personas** y **Tablets**. Eso garantiza que los datos queden bien relacionados.

Si por alguna razon se necesita hacerlo directo en la base de datos:
```sql
-- Agregar persona
INSERT INTO usuarios (nombre, apellido) VALUES ('Nombre', 'Apellido');

-- Agregar tablet
INSERT INTO tablets (numero) VALUES (11);
```

---

## Paso 7 — Agregar un nuevo estado a los prestamos

Actualmente los estados son `pendiente` y `entregado`. Para agregar uno nuevo (por ejemplo `dañado`):

Paso 7.1 — Actualizar el boton de estado en:
```
artifacts/prestamos-tablets/src/components/TablaRegistros.tsx
```
Buscar la funcion `toggleEstado` y ajustar la logica de rotacion de estados.

Paso 7.2 — Actualizar los colores y etiquetas visuales en el mismo archivo.

Paso 7.3 — No hace falta cambiar la base de datos porque el campo `estado` ya es `text` libre.

---

## Paso 8 — Publicar cambios sin perder datos

1. Hacer los cambios en el codigo
2. Si hubo cambios en la base de datos, ejecutar `pnpm drizzle-kit push` desde la terminal (NO usar el dialogo visual)
3. Verificar que la app funciona correctamente en el entorno de desarrollo
4. Hacer clic en **Publish** en Replit
5. Los datos existentes no se tocan — solo se actualiza el codigo

---

## Paso 9 — Que NO hacer

| Accion peligrosa | Por que es peligrosa | Que hacer en cambio |
|---|---|---|
| Hacer clic en Submit en el dialogo de migraciones de Replit | Puede borrar tablas y datos | Cerrar el dialogo y ejecutar `drizzle-kit push` desde la terminal |
| Cambiar el tipo de la columna `id` de `serial` a otra cosa | Rompe todas las relaciones y datos existentes | No tocar jamas las columnas `id` |
| Borrar una tabla con `DROP TABLE` sin respaldar | Perdida permanente de datos | Exportar JSON primero, luego proceder |
| Editar `DATABASE_URL` mientras la app esta en uso | Desconecta la app de la base de datos | Solo cambiar si se esta migrando de proveedor con plan |
| Eliminar un usuario que tiene prestamos | El sistema lo bloquea por integridad referencial | Primero eliminar o reasignar sus prestamos |

---

---

# Guia de migracion — GitHub + Supabase + Render

Esta guia explica como mover el proyecto fuera de Replit para que quede funcionando de forma gratuita y permanente en internet.

**Resumen de la arquitectura final:**
- **GitHub** — guarda el codigo fuente
- **Supabase** — aloja la base de datos PostgreSQL
- **Render** — aloja el servidor (backend) y el sitio web (frontend)

**Tiempo estimado:** 1 a 2 horas la primera vez.

---

## PARTE 1 — Subir el codigo a GitHub

GitHub es donde se guarda el codigo. Render lo lee desde ahi para publicar la app automaticamente.

### Paso 1.1 — Crear cuenta en GitHub

1. Ir a [https://github.com](https://github.com)
2. Hacer clic en **Sign up**
3. Completar el formulario con email, contrasena y nombre de usuario
4. Verificar el email

### Paso 1.2 — Crear un repositorio nuevo

1. Una vez adentro de GitHub, hacer clic en el boton verde **New** (arriba a la izquierda)
2. En **Repository name** escribir: `prestamos-tablets`
3. En visibilidad elegir **Private** (para que nadie mas vea el codigo)
4. NO tildar ninguna opcion de inicializacion (no README, no .gitignore)
5. Hacer clic en **Create repository**
6. GitHub va a mostrar una pagina con instrucciones — dejar esa pagina abierta

### Paso 1.3 — Conectar Replit con GitHub

1. En Replit, abrir la terminal (pestana **Shell** en la parte inferior)
2. Ejecutar estos comandos uno por uno, esperando que cada uno termine:

```bash
git init
```
```bash
git add .
```
```bash
git commit -m "primer commit"
```

3. Copiar la URL del repositorio que aparece en la pagina de GitHub (empieza con `https://github.com/...`)
4. Ejecutar (reemplazando la URL por la tuya):
```bash
git remote add origin https://github.com/TU_USUARIO/prestamos-tablets.git
```
```bash
git branch -M main
```
```bash
git push -u origin main
```

5. GitHub va a pedir el usuario y contrasena. Para la contrasena NO funciona la contrasena normal — hay que usar un **token de acceso personal**.

### Paso 1.4 — Crear token de acceso en GitHub (para la contrasena)

1. En GitHub ir a la foto de perfil (arriba a la derecha) → **Settings**
2. Bajar hasta el final del menu izquierdo → **Developer settings**
3. Ir a **Personal access tokens** → **Tokens (classic)**
4. Hacer clic en **Generate new token (classic)**
5. En **Note** escribir `replit-push`
6. En **Expiration** elegir **No expiration**
7. Tildar la casilla **repo** (la primera de la lista)
8. Hacer clic en **Generate token**
9. Copiar el token que aparece (empieza con `ghp_...`) — solo se muestra una vez, guardarlo en un lugar seguro
10. Usar ese token como contrasena cuando Git lo pida

Una vez que el `git push` termine sin errores, el codigo ya esta en GitHub. Verificar entrando al repositorio en [https://github.com](https://github.com) y ver que aparecen los archivos.

### Paso 1.5 — Actualizar GitHub cuando se hagan cambios en Replit

Cada vez que se modifique algo en Replit y se quiera que Render lo actualice tambien, ejecutar en la terminal:

```bash
git add .
git commit -m "descripcion del cambio"
git push
```

---

## PARTE 2 — Crear la base de datos en Supabase

### Paso 2.1 — Crear cuenta en Supabase

1. Ir a [https://supabase.com](https://supabase.com)
2. Hacer clic en **Start your project**
3. Registrarse con GitHub (mas rapido) o con email
4. Verificar el email si se registro con email

### Paso 2.2 — Crear un proyecto nuevo

1. Hacer clic en **New project**
2. Elegir la organizacion (la que crea Supabase por defecto)
3. Completar:
   - **Name:** `prestamos-tablets`
   - **Database Password:** elegir una contrasena fuerte y guardarla en un lugar seguro
   - **Region:** elegir `South America (São Paulo)` (es el mas cercano a Argentina)
4. Hacer clic en **Create new project**
5. Esperar 1-2 minutos mientras Supabase prepara la base de datos

### Paso 2.3 — Crear las tablas

1. En el panel de Supabase ir a **SQL Editor** (icono de terminal en el menu izquierdo)
2. Hacer clic en **New query**
3. Copiar y pegar el siguiente SQL completo:

```sql
-- Tabla de usuarios
CREATE TABLE usuarios (
  id         SERIAL PRIMARY KEY,
  nombre     TEXT NOT NULL,
  apellido   TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de tablets
CREATE TABLE tablets (
  id         SERIAL PRIMARY KEY,
  numero     INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de prestamos
CREATE TABLE prestamos (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tablet_id   INTEGER NOT NULL REFERENCES tablets(id) ON DELETE RESTRICT,
  firma       TEXT NOT NULL,
  estado      TEXT NOT NULL DEFAULT 'pendiente',
  fecha       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tablets del 1 al 10
INSERT INTO tablets (numero) VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10);

-- Personas iniciales
INSERT INTO usuarios (nombre, apellido) VALUES
  ('Katerin',      'Murcia'),
  ('Laura Mayerly','Munar Gomez'),
  ('Alejandra',    'Albarracin'),
  ('Erika',        'Rocha'),
  ('Angie Paola',  'Arenas Villamil'),
  ('Angel',        'Pernia'),
  ('David',        'Diaz');
```

4. Hacer clic en **Run** (boton verde con triangulo)
5. Verificar que diga `Success` sin errores

### Paso 2.4 — Obtener la URL de conexion

1. En el menu izquierdo ir a **Project Settings** (icono de engranaje)
2. Ir a **Database**
3. Bajar hasta la seccion **Connection string**
4. Elegir la pestana **URI**
5. Copiar la cadena completa (empieza con `postgresql://postgres...`)
6. Al final de esa cadena agregar `?sslmode=require` si no lo tiene ya
7. Reemplazar `[YOUR-PASSWORD]` por la contrasena que se eligio en el Paso 2.2
8. Guardar esa URL — se va a usar en Render

La URL final tiene que verse algo asi:
```
postgresql://postgres.xxxxxxxxxxxx:TU_CONTRASENA@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?sslmode=require
```

---

## PARTE 3 — Publicar en Render

Render va a alojar tanto el servidor (backend) como el sitio web (frontend).

### Paso 3.1 — Crear cuenta en Render

1. Ir a [https://render.com](https://render.com)
2. Hacer clic en **Get Started**
3. Registrarse con GitHub (recomendado — conecta directamente el repositorio)
4. Autorizar a Render para acceder a GitHub

### Paso 3.2 — Publicar el servidor (backend)

El servidor es el que procesa los prestamos y habla con la base de datos.

1. En el panel de Render hacer clic en **New +** → **Web Service**
2. Conectar el repositorio `prestamos-tablets` de GitHub
3. Completar la configuracion:

| Campo | Valor |
|---|---|
| **Name** | `prestamos-tablets-api` |
| **Region** | `Oregon (US West)` o cualquiera |
| **Branch** | `main` |
| **Root Directory** | *(dejar vacio)* |
| **Runtime** | `Node` |
| **Build Command** | `npm install -g pnpm && pnpm install && pnpm --filter @workspace/api-server run build` |
| **Start Command** | `node artifacts/api-server/dist/index.mjs` |
| **Instance Type** | `Free` |

4. Bajar hasta la seccion **Environment Variables** y agregar:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | La URL de Supabase del Paso 2.4 |
| `SESSION_SECRET` | Una palabra o frase larga cualquiera (ej: `mi-app-secreta-2024`) |
| `NODE_ENV` | `production` |

5. Hacer clic en **Create Web Service**
6. Render va a tardar 3-5 minutos en hacer el primer deploy
7. Cuando aparezca `Live` en verde, copiar la URL del servicio (algo como `https://prestamos-tablets-api.onrender.com`) — se necesita en el siguiente paso

### Paso 3.3 — Publicar el sitio web (frontend)

El frontend es la pantalla que ven los usuarios.

Antes de hacer esto, hay que modificar una linea en el codigo para que el frontend sepa donde esta el servidor. En Replit, abrir el archivo:
```
artifacts/prestamos-tablets/src/lib/api.ts
```
o el archivo donde este configurada la URL base de la API, y cambiar la URL para que apunte al servidor de Render.

> Si no se sabe cual archivo editar, pedir ayuda antes de continuar.

Una vez hecho ese cambio y subido a GitHub con `git push`:

1. En Render hacer clic en **New +** → **Static Site**
2. Conectar el mismo repositorio `prestamos-tablets`
3. Completar la configuracion:

| Campo | Valor |
|---|---|
| **Name** | `prestamos-tablets-web` |
| **Branch** | `main` |
| **Root Directory** | *(dejar vacio)* |
| **Build Command** | `npm install -g pnpm && pnpm install && pnpm --filter @workspace/prestamos-tablets run build` |
| **Publish Directory** | `artifacts/prestamos-tablets/dist` |

4. Agregar variable de entorno:

| Variable | Valor |
|---|---|
| `VITE_API_URL` | La URL del servidor del Paso 3.2 (ej: `https://prestamos-tablets-api.onrender.com`) |

5. Hacer clic en **Create Static Site**
6. Esperar el deploy (2-3 minutos)
7. Render va a dar una URL publica tipo `https://prestamos-tablets-web.onrender.com` — esa es la direccion final de la app

---

## PARTE 4 — Verificacion final

Una vez que ambos servicios en Render digan `Live`:

1. Abrir la URL del frontend en el navegador
2. Verificar que carga la pantalla principal
3. Intentar registrar un prestamo de prueba
4. Verificar que aparece en el historial
5. Ir a Supabase → **Table Editor** → tabla `prestamos` y confirmar que el registro aparece ahi

Si algo no funciona, el primer lugar donde buscar el error es en Render → el servicio con problema → pestana **Logs**.

---

## Advertencias importantes sobre el plan gratuito de Render

| Situacion | Que pasa |
|---|---|
| El servidor no recibe visitas en 15 minutos | Se "duerme" automaticamente |
| Alguien abre la app despues de que se durmio | Tarda hasta 30 segundos en responder la primera vez |
| El frontend (Static Site) | Nunca se duerme, siempre disponible |
| La base de datos en Supabase | Nunca se duerme, siempre disponible |

Para evitar que el servidor se duerma se puede usar un servicio gratuito como [https://uptimerobot.com](https://uptimerobot.com) que hace un ping al servidor cada 10 minutos para mantenerlo activo.

---

## Actualizaciones futuras — como subir cambios a produccion

Cada vez que se modifique el codigo en Replit y se quiera actualizar la app en produccion:

1. Abrir la terminal en Replit
2. Ejecutar:
```bash
git add .
git commit -m "descripcion del cambio"
git push
```
3. Render detecta el cambio automaticamente y hace el deploy solo (tarda 2-5 minutos)
4. No hace falta hacer nada mas en Render ni en Supabase
