// Lógica de app.html: vistas, lista de productos y CRUD completo (DOM y eventos)
// Todos los fetch viven en js/services/productos.service.js

// ---------- Elementos del DOM ----------
const tablaProductos = document.getElementById('tabla-productos');
const estadoLista = document.getElementById('estado-lista');
const aviso = document.getElementById('aviso');
const usuarioEmail = document.getElementById('usuario-email');
const buscador = document.getElementById('buscador');
const sidebar = document.getElementById('sidebar');

const modalProducto = document.getElementById('modal-producto');
const modalTitulo = document.getElementById('modal-titulo');
const formProducto = document.getElementById('form-producto');

const modalEliminar = document.getElementById('modal-eliminar');
const textoEliminar = document.getElementById('texto-eliminar');

const UMBRAL_STOCK_BAJO = 5; // con este stock o menos, el producto se marca como "poco stock"

// ---------- Permisos según el rol que viene en el token ----------
// El admin hace todo; el usuario solo ve y edita
const usuarioActual = Sesion.obtenerUsuario();
const esAdmin = !!usuarioActual && usuarioActual.rol === 'admin';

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

// Muestra un aviso arriba durante unos segundos (tipo: 'exito' o 'error')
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

// Si la API responde 403, el rol no tiene permiso para esa acción
function sinPermiso(respuesta) {
  if (respuesta.status === 403) {
    cerrarModal(modalProducto);
    cerrarModal(modalEliminar);
    mostrarAviso('No tienes permiso para realizar esta acción.', 'error');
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
function crearCelda(texto, clase) {
  const td = document.createElement('td');
  td.textContent = texto;
  if (clase) td.className = clase;
  return td;
}

// Crea una pastilla de color (<span class="pastilla ...">)
function crearPastilla(texto, clase = '') {
  const span = document.createElement('span');
  span.className = `pastilla ${clase}`.trim();
  span.textContent = texto;
  return span;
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

  fila.appendChild(crearCelda(producto.id, 'celda-id'));
  fila.appendChild(crearCelda(producto.nombre, 'celda-nombre'));

  const celdaCategoria = crearCelda(producto.categoria ? '' : '—');
  if (producto.categoria) celdaCategoria.appendChild(crearPastilla(producto.categoria));
  fila.appendChild(celdaCategoria);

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
  if (producto.stock <= UMBRAL_STOCK_BAJO) controlStock.append(crearPastilla('Poco stock', 'alerta'));
  celdaStock.appendChild(controlStock);
  fila.appendChild(celdaStock);

  // Botones de acciones
  const celdaAcciones = document.createElement('td');
  const acciones = document.createElement('div');
  acciones.className = 'acciones';
  acciones.append(
    crearBoton('Editar', 'boton-secundario', 'editar', producto.id, `Editar ${producto.nombre}`)
  );
  // Solo el admin ve el botón Eliminar
  if (esAdmin) {
    acciones.append(
      crearBoton('Eliminar', 'boton-peligro', 'eliminar', producto.id, `Eliminar ${producto.nombre}`)
    );
  }
  celdaAcciones.appendChild(acciones);
  fila.appendChild(celdaAcciones);

  return fila;
}

// Vuelve a dibujar la tabla con la lista actual (aplicando el buscador)
function dibujarTabla() {
  const texto = buscador.value.trim().toLowerCase();
  const visibles = productos.filter((p) =>
    `${p.nombre} ${p.categoria || ''}`.toLowerCase().includes(texto)
  );

  tablaProductos.replaceChildren(...visibles.map(crearFila));

  if (productos.length === 0) estadoLista.textContent = 'No hay productos registrados todavía.';
  else if (visibles.length === 0) estadoLista.textContent = 'Ningún producto coincide con tu búsqueda.';
  else estadoLista.textContent = '';
}

// ---------- Inicio (resumen calculado con los productos de la API) ----------
function dibujarInicio() {
  const bajos = productos.filter((p) => p.stock <= UMBRAL_STOCK_BAJO).length;
  const valor = productos.reduce((suma, p) => suma + Number(p.precio) * Number(p.stock), 0);
  const categorias = new Set(productos.map((p) => p.categoria).filter(Boolean)).size;

  document.getElementById('stat-total').textContent = productos.length;
  document.getElementById('stat-bajo').textContent = bajos;
  document.getElementById('stat-valor').textContent = formatoPrecio.format(valor);
  document.getElementById('stat-categorias').textContent = categorias;

  // Estado general de la tienda
  const estado = document.getElementById('estado-tienda');
  estado.classList.toggle('alerta', bajos > 0);
  estado.lastChild.textContent = bajos > 0 ? `${bajos} por reponer` : 'Todo en orden';

  // Los 5 productos más nuevos (mayor id)
  const recientes = [...productos].sort((a, b) => b.id - a.id).slice(0, 5);
  const lista = document.getElementById('lista-recientes');

  if (recientes.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'estado-lista';
    vacio.textContent = 'Aún no hay productos. Crea el primero en Inventario.';
    lista.replaceChildren(vacio);
    return;
  }

  lista.replaceChildren(...recientes.map((p) => {
    const item = document.createElement('div');
    item.className = 'item-reciente';

    const mini = document.createElement('span');
    mini.className = 'miniatura';
    mini.textContent = p.nombre.charAt(0).toUpperCase();

    const datos = document.createElement('div');
    datos.className = 'item-datos';
    const nombre = document.createElement('strong');
    nombre.textContent = p.nombre;
    const categoria = document.createElement('small');
    categoria.textContent = p.categoria || 'Sin categoría';
    datos.append(nombre, categoria);

    const precio = document.createElement('span');
    precio.className = 'item-precio';
    precio.textContent = formatoPrecio.format(p.precio);

    const unidades = crearPastilla(`${p.stock} uds.`, p.stock <= UMBRAL_STOCK_BAJO ? 'alerta' : '');

    item.append(mini, datos, precio, unidades);
    return item;
  }));
}

// ---------- Tienda (catálogo de solo lectura) ----------
function dibujarTienda() {
  const rejilla = document.getElementById('rejilla-tienda');

  if (productos.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'estado-lista';
    vacio.textContent = 'No hay productos para mostrar.';
    rejilla.replaceChildren(vacio);
    return;
  }

  rejilla.replaceChildren(...productos.map((p) => {
    const tarjeta = document.createElement('article');
    tarjeta.className = 'panel producto-tarjeta';

    const mini = document.createElement('span');
    mini.className = 'miniatura';
    mini.textContent = p.nombre.charAt(0).toUpperCase();

    const titulo = document.createElement('h3');
    titulo.textContent = p.nombre;
    const categoria = document.createElement('small');
    categoria.textContent = p.categoria || 'Sin categoría';

    const pie = document.createElement('div');
    pie.className = 'producto-pie';
    const precio = document.createElement('strong');
    precio.textContent = formatoPrecio.format(p.precio);
    const disponible = p.stock === 0
      ? crearPastilla('Agotado', 'peligro')
      : crearPastilla(`${p.stock} uds.`, p.stock <= UMBRAL_STOCK_BAJO ? 'alerta' : '');
    pie.append(precio, disponible);

    tarjeta.append(mini, titulo, categoria, pie);
    return tarjeta;
  }));
}

// Redibuja todas las vistas que dependen de la lista de productos
function dibujarTodo() {
  dibujarTabla();
  dibujarInicio();
  dibujarTienda();
}

buscador.addEventListener('input', dibujarTabla);

// ---------- Navegación entre vistas ----------
function mostrarVista(nombre) {
  document.querySelectorAll('.vista').forEach((v) => v.classList.toggle('oculto', v.id !== `vista-${nombre}`));
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('activo', b.dataset.vista === nombre));
  sidebar.classList.remove('abierta');
  window.scrollTo(0, 0);
}

// Cualquier elemento con data-vista (menú lateral o enlaces) cambia de vista
document.addEventListener('click', (evento) => {
  const destino = evento.target.closest('[data-vista]');
  if (destino) mostrarVista(destino.dataset.vista);
});

document.getElementById('btn-menu').addEventListener('click', () => sidebar.classList.toggle('abierta'));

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
    dibujarTodo();
    estadoLista.textContent = (respuesta.datos && respuesta.datos.mensaje) || 'No se pudieron cargar los productos.';
    return;
  }

  productos = respuesta.datos;
  dibujarTodo();
}

// ---------- CREAR: abrir el formulario vacío (solo admin) ----------
function abrirNuevo() {
  if (!esAdmin) return;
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
  if (sinPermiso(respuesta)) return;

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
  dibujarTodo();
}

// ---------- ELIMINAR: confirmar y DELETE (solo admin) ----------
function abrirEliminar(id) {
  if (!esAdmin) return;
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
  if (sinPermiso(respuesta)) return;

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

// Saludo según la hora, fecha de hoy y datos de la vista Configuración
function prepararEncabezado(usuario) {
  const hora = new Date().getHours();
  const momento = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  const nombre = usuario.email.split('@')[0];
  const nombreBonito = nombre.charAt(0).toUpperCase() + nombre.slice(1);

  const hoy = new Date();
  const fechaLarga = hoy.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fechaCapitalizada = fechaLarga.charAt(0).toUpperCase() + fechaLarga.slice(1);

  document.getElementById('saludo').textContent = `¡${momento}, ${nombreBonito}!`;
  document.getElementById('saludo-fecha').textContent = 'Aquí tienes el resumen de tu tienda para hoy.';
  document.getElementById('fecha-actual').textContent = fechaCapitalizada;

  document.getElementById('config-email').textContent = usuario.email;
  document.getElementById('config-rol').textContent = usuario.rol || 'usuario';
  document.getElementById('config-exp').textContent = usuario.exp
    ? new Date(usuario.exp * 1000).toLocaleString('es-CO')
    : '—';
}

// ---------- Inicio ----------
// Esta página es privada: sin sesión válida volvemos al login
if (Sesion.estaLogueado()) {
  const usuario = Sesion.obtenerUsuario();
  usuarioEmail.textContent = usuario.email;
  prepararEncabezado(usuario);
  // El usuario normal no puede crear productos
  if (!esAdmin) document.getElementById('btn-nuevo').classList.add('oculto');
  cargarProductos();
} else {
  irA('index.html');
}