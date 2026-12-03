# Gestor de Productos (Front-end)

Página web que consume la API de productos del proyecto final. Permite registrarse, iniciar y cerrar sesión, y administrar el inventario con un CRUD completo (crear, leer, actualizar y borrar productos).

Está hecha con HTML, CSS y JavaScript puro, sin frameworks. Los datos vienen de la API con `fetch`, y el `localStorage` se usa únicamente para guardar el token.

## Repositorios del proyecto

- Back-end (API): https://github.com/caleb866/proyecto_back-end
- Front-end (este repositorio): https://github.com/caleb866/proyecto_front-end

## Funcionalidades

- Registro de usuarios e inicio de sesión (`index.html`)
- Cierre de sesión
- Lista de productos en una tabla
- Crear un producto (`POST`)
- Editar un producto completo (`PUT`)
- Ajustar el stock con los botones − y + (`PATCH`)
- Eliminar un producto con ventana de confirmación (`DELETE`)
- Errores de validación de la API mostrados debajo de cada campo del formulario
- Página privada: sin sesión, o con el token vencido, vuelve al login

## Requisitos

- El back-end funcionando (sigue las instrucciones de su README)
- Un navegador web
- Visual Studio Code con la extensión **Live Server** (o cualquier servidor de archivos estáticos)

## Cómo ejecutarlo

1. Enciende la API. Desde la carpeta del back-end:

```bash
npm install
npm run dev
```

La API queda en `http://localhost:3000`. Recuerda crear la base de datos y el archivo `.env` como explica el README del back-end.

2. Clona este repositorio:

```bash
git clone https://github.com/caleb866/proyecto_front-end.git
cd proyecto_front-end
```

3. Abre la carpeta en VS Code, haz clic derecho sobre `index.html` y elige **Open with Live Server**. Se abre en `http://127.0.0.1:5500/index.html`.

Si no usas VS Code, también sirve cualquier servidor estático, por ejemplo:

```bash
npx serve
```

## Configuración

La URL de la API está en `js/config.js`. Si tu API corre en otro puerto o en otro servidor, cámbiala ahí:

```javascript
const API_URL = 'http://localhost:3000';
```

## Endpoints que usa la página

| Acción en la página | Método y ruta | Requiere token |
|---|---|---|
| Registrarse | `POST /auth/registro` | No |
| Iniciar sesión | `POST /auth/login` | No |
| Cargar la tabla | `GET /productos` | No |
| Abrir el formulario de edición | `GET /productos/:id` | No |
| Crear producto | `POST /productos` | Sí |
| Guardar un producto editado | `PUT /productos/:id` | Sí |
| Botones − y + del stock | `PATCH /productos/:id` | Sí |
| Eliminar producto | `DELETE /productos/:id` | Sí |

## Cómo funciona la sesión

1. Al iniciar sesión, la API devuelve un token JWT y la página lo guarda en el `localStorage` con la clave `token`. Es lo único que se guarda ahí.
2. En las peticiones protegidas, el token se envía en el encabezado `Authorization: Bearer <token>`.
3. `app.html` es una página privada: si no hay un token válido, redirige a `index.html`.
4. Si la API responde `401` (token vencido o inválido), la página borra el token y vuelve al login.
5. Al cerrar sesión se borra el token.

## Errores de validación

Cuando los datos llegan mal, la API responde `400` con un mensaje por cada campo:

```json
{
  "mensaje": "Datos inválidos",
  "errores": {
    "nombre": "El nombre es obligatorio",
    "precio": "El precio no puede ser negativo"
  }
}
```

La página toma ese objeto y escribe cada mensaje debajo del campo que corresponde, manipulando el DOM (`js/formularios.js`).

## Estructura del proyecto

```
proyecto_front-end/
├── index.html                  login y registro
├── app.html                    inventario (CRUD)
├── css/
│   ├── base.css                estilos generales, formularios y botones
│   └── app.css                 estilos de la tabla y las ventanas
└── js/
    ├── config.js               la URL de la API
    ├── sesion.js               guarda, lee y borra el token
    ├── formularios.js          errores debajo de cada campo y mensajes
    ├── pages/                  DOM y eventos de cada página
    │   ├── index.page.js
    │   └── app.page.js
    └── services/               aquí van todos los fetch
        ├── api.js              la función base que hace el fetch
        ├── auth.service.js     registro y login
        └── productos.service.js  los 6 endpoints de productos
```

El orden de los `<script>` en cada HTML importa: primero `config.js` y `sesion.js`, luego los services, después `formularios.js` y al final el archivo de la página.

## Cómo probarlo

1. Regístrate con un correo y una contraseña de 8 o más caracteres, e inicia sesión.
2. Crea un producto con datos válidos y comprueba que aparece en la tabla.
3. Intenta crear otro con el nombre vacío y el precio negativo: cada error debe salir debajo de su campo.
4. Edita el producto, cambia su stock con los botones − y + y luego elimínalo.
5. Cierra sesión e intenta abrir `app.html` directamente: debe llevarte al login.

## Autor

Caleb Ochoa Ramírez