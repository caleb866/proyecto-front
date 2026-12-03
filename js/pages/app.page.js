// Lógica de app.html: lista de productos y CRUD completo (DOM y eventos)
// Todos los fetch viven en js/services/productos.service.js

// ---------- Elementos del DOM ----------
const tablaProductos = document.getElementById('tabla-productos');
const estadoLista = document.getElementById('estado-lista');
const aviso = document.getElementById('aviso');
const usuarioEmail = document.getElementById('usuario-email');

const modalProducto = document.getElementById('modal-producto');
const modalTitulo = document.getElementById('modal-titulo');
const formProducto = document.getElementById('form-producto');

const modalEliminar = document.getElementById('modal-eliminar');
const textoEliminar = document.getElementById('texto-eliminar');

// ---------- Estado de la página ----------
let productos = [];           // lista que se muestra en la tabla
let idEditando = null;        // null = el formulario está creando; un número = está editando ese producto
let productoAEliminar = null; // producto que se va a eliminar (esperando confirmación)

const formatoPrecio = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

// ---------- Avisos y sesión ----------
let temporizadorAviso;

// Muestra un aviso arriba de la tabla durante unos segundos (tipo: 'exito' o 'error')
function mostrarAviso(texto, tipo = 'exito') {
  aviso.textContent = texto;
  aviso.className = `aviso ${tipo}`;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.add('oculto'), 4000);
}

// Si la API responde 401, el token venció o no es válido: cerramos sesión y volvemos al login
function sesionVencida(respuesta) {
  if (respuesta.status === 401) {
    Sesion.cerrarSesion();
    irA('index.html');
    return true;
  }
  return false;
}

// ---------- Ventanas (modales) ----------
function abrirModal(modal) {
  modal.classList.remove('oculto');
}

function cerrarModal(modal) {
  modal.classList.add('oculto');
}

// Escape cierra la ventana que esté abierta
document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') {
    cerrarModal(modalProducto);
    cerrarModal(modalEliminar);
  }
});

// Un clic en el fondo oscuro (fuera de la caja) también cierra
[modalProducto, modalEliminar].forEach((modal) => {
  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) cerrarModal(modal);
  });
});

// ---------- Tabla ----------

// Crea una celda <td> con texto (textContent evita que un nombre con HTML se ejecute)
function crearCelda(texto) {
  const td = document.createElement('td');
  td.textContent = texto;
  return td;
}

// Crea un botón de la tabla; data-accion y data-id le dicen al clic qué hacer
function crearBoton(texto, clases, accion, id, descripcion) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `boton boton-pequeno ${clases}`;
  boton.textContent = texto;
  boton.dataset.accion = accion;
  boton.dataset.id = id;
  boton.title = descripcion;
  boton.setAttribute('aria-label', descripcion);
  return boton;
}

// Crea la fila <tr> de un producto
function crearFila(producto) {
  const fila = document.createElement('tr');

  fila.appendChild(crearCelda(producto.id));
  fila.appendChild(crearCelda(producto.nombre));
  fila.appendChild(crearCelda(producto.categoria || '—'));
  fila.appendChild(crearCelda(formatoPrecio.format(producto.precio)));

  // Stock con botones − y + (usan PATCH)
  const celdaStock = document.createElement('td');
  const controlStock = document.createElement('div');
  controlStock.className = 'control-stock';

  const menos = crearBoton('−', 'boton-secundario', 'stock-menos', producto.id, 'Restar 1 al stock');
  menos.disabled = producto.stock <= 0;

  const cantidad = document.createElement('span');
  cantidad.textContent = producto.stock;

  const mas = crearBoton('+', 'boton-secundario', 'stock-mas', producto.id, 'Sumar 1 al stock');

  controlStock.append(menos, cantidad, mas);
  celdaStock.appendChild(controlStock);
  fila.appendChild(celdaStock);

  // Botones de acciones
  const celdaAcciones = document.createElement('td');
  const acciones = document.createElement('div');
  acciones.className = 'acciones';
  acciones.append(
    crearBoton('Editar', 'boton-secundario', 'editar', producto.id, `Editar ${producto.nombre}`),
    crearBoton('Eliminar', 'boton-peligro', 'eliminar', producto.id, `Eliminar ${producto.nombre}`)
  );
  celdaAcciones.appendChild(acciones);
  fila.appendChild(celdaAcciones);

  return fila;
}

// Vuelve a dibujar toda la tabla con la lista actual
function dibujarTabla() {
  tablaProductos.replaceChildren(...productos.map(crearFila));
  estadoLista.textContent = productos.length === 0 ? 'No hay productos registrados todavía.' : '';
}

// Un solo "oyente" en la tabla atiende todos los botones de todas las filas
tablaProductos.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;

  const id = Number(boton.dataset.id);
  const acciones = {
    editar: () => abrirEditar(id),
    eliminar: () => abrirEliminar(id),
    'stock-mas': () => cambiarStock(id, 1),
    'stock-menos': () => cambiarStock(id, -1)
  };

  acciones[boton.dataset.accion]();
});

// ---------- LEER: GET /productos ----------
async function cargarProductos() {
  estadoLista.textContent = 'Cargando productos...';

  const respuesta = await ProductosService.listar();

  if (!respuesta.ok) {
    productos = [];
    dibujarTabla();
    estadoLista.textContent = (respuesta.datos && respuesta.datos.mensaje) || 'No se pudieron cargar los productos.';
    return;
  }

  productos = respuesta.datos;
  dibujarTabla();
}

// ---------- CREAR: abrir el formulario vacío ----------
function abrirNuevo() {
  idEditando = null;
  formProducto.reset();
  limpiarErrores(formProducto);
  modalTitulo.textContent = 'Nuevo producto';
  abrirModal(modalProducto);
  formProducto.querySelector('[name="nombre"]').focus();
}

// ---------- EDITAR: GET /productos/:id y abrir el formulario con sus datos ----------
async function abrirEditar(id) {
  const respuesta = await ProductosService.obtener(id);

  if (respuesta.status === 404) {
    mostrarAviso('Ese producto ya no existe.', 'error');
    await cargarProductos();
    return;
  }
  if (!respuesta.ok) {
    mostrarAviso((respuesta.datos && respuesta.datos.mensaje) || 'No se pudo cargar el producto.', 'error');
    return;
  }

  const producto = respuesta.datos;
  idEditando = producto.id;
  limpiarErrores(formProducto);
  formProducto.querySelector('[name="nombre"]').value = producto.nombre;
  formProducto.querySelector('[name="precio"]').value = producto.precio;
  formProducto.querySelector('[name="stock"]').value = producto.stock;
  formProducto.querySelector('[name="categoria"]').value = producto.categoria || '';

  modalTitulo.textContent = 'Editar producto';
  abrirModal(modalProducto);
  formProducto.querySelector('[name="nombre"]').focus();
}

// ---------- GUARDAR: POST (crear) o PUT (editar) ----------
formProducto.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErrores(formProducto);
  bloquearBoton(formProducto, true);

  const datos = Object.fromEntries(new FormData(formProducto)); // { nombre, precio, stock, categoria }
  const editando = idEditando; // lo guardamos por si cambia mientras esperamos la respuesta

  const respuesta =
    editando === null
      ? await ProductosService.crear(datos)
      : await ProductosService.reemplazar(editando, datos);

  bloquearBoton(formProducto, false);

  if (sesionVencida(respuesta)) return;

  if (respuesta.status === 404) {
    cerrarModal(modalProducto);
    mostrarAviso('Ese producto ya no existe.', 'error');
    await cargarProductos();
    return;
  }

  if (!respuesta.ok) {
    mostrarErrorDeApi(formProducto, respuesta); // cada error debajo de su campo
    return;
  }

  cerrarModal(modalProducto);
  mostrarAviso(editando === null ? 'Producto creado correctamente.' : 'Producto actualizado correctamente.');
  await cargarProductos();
});

// ---------- STOCK: PATCH (cambia solo el stock) ----------
async function cambiarStock(id, cambio) {
  const producto = productos.find((p) => p.id === id);
  if (!producto) return;

  const nuevoStock = producto.stock + cambio;
  if (nuevoStock < 0) return;

  const respuesta = await ProductosService.actualizar(id, { stock: nuevoStock });

  if (sesionVencida(respuesta)) return;

  if (respuesta.status === 404) {
    mostrarAviso('Ese producto ya no existe.', 'error');
    await cargarProductos();
    return;
  }
  if (!respuesta.ok) {
    const errores = respuesta.datos && respuesta.datos.errores;
    mostrarAviso(errores ? Object.values(errores).join(' ') : 'No se pudo cambiar el stock.', 'error');
    return;
  }

  producto.stock = respuesta.datos.stock; // actualizamos solo esa fila en la lista
  dibujarTabla();
}

// ---------- ELIMINAR: confirmar y DELETE ----------
function abrirEliminar(id) {
  const producto = productos.find((p) => p.id === id);
  if (!producto) return;

  productoAEliminar = producto;
  textoEliminar.textContent = `¿Seguro que quieres eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`;
  abrirModal(modalEliminar);
}

document.getElementById('btn-confirmar-eliminar').addEventListener('click', async () => {
  if (!productoAEliminar) return;

  const boton = document.getElementById('btn-confirmar-eliminar');
  boton.disabled = true;
  const respuesta = await ProductosService.eliminar(productoAEliminar.id);
  boton.disabled = false;

  if (sesionVencida(respuesta)) return;

  cerrarModal(modalEliminar);

  if (respuesta.ok) {
    mostrarAviso(`Producto "${productoAEliminar.nombre}" eliminado.`);
  } else if (respuesta.status === 404) {
    mostrarAviso('Ese producto ya no existe.', 'error');
  } else {
    mostrarAviso((respuesta.datos && respuesta.datos.mensaje) || 'No se pudo eliminar el producto.', 'error');
  }

  productoAEliminar = null;
  await cargarProductos();
});

// ---------- Botones fijos ----------
document.getElementById('btn-nuevo').addEventListener('click', abrirNuevo);
document.getElementById('btn-cancelar').addEventListener('click', () => cerrarModal(modalProducto));
document.getElementById('btn-cancelar-eliminar').addEventListener('click', () => cerrarModal(modalEliminar));

document.getElementById('btn-salir').addEventListener('click', () => {
  Sesion.cerrarSesion();
  irA('index.html');
});

// ---------- Inicio ----------
// Esta página es privada: sin sesión válida volvemos al login
if (Sesion.estaLogueado()) {
  usuarioEmail.textContent = Sesion.obtenerUsuario().email;
  cargarProductos();
} else {
  irA('index.html');
}