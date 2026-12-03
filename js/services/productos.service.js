// Peticiones del recurso productos (los 6 endpoints de la API)
// GET y GET por id son públicos; POST, PUT, PATCH y DELETE envían el token (conToken: true)

const ProductosService = {
  // GET /productos
  listar() {
    return peticion('/productos');
  },

  // GET /productos/:id
  obtener(id) {
    return peticion(`/productos/${id}`);
  },

  // POST /productos
  crear(datos) {
    return peticion('/productos', { metodo: 'POST', body: datos, conToken: true });
  },

  // PUT /productos/:id (reemplaza el producto completo)
  reemplazar(id, datos) {
    return peticion(`/productos/${id}`, { metodo: 'PUT', body: datos, conToken: true });
  },

  // PATCH /productos/:id (cambia solo los campos enviados)
  actualizar(id, cambios) {
    return peticion(`/productos/${id}`, { metodo: 'PATCH', body: cambios, conToken: true });
  },

  // DELETE /productos/:id
  eliminar(id) {
    return peticion(`/productos/${id}`, { metodo: 'DELETE', conToken: true });
  }
};