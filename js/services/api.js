// Única función que hace fetch en todo el proyecto.
// Los demás services (auth, productos) la usan.

// Devuelve siempre un objeto: { ok, status, datos }

async function peticion(ruta, { metodo = 'GET', body, conToken = false } = {}) {
  const headers = {};

  // Si enviamos datos, avisamos que son JSON
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  // En las rutas protegidas enviamos el token en el encabezado Authorization
  if (conToken) {
    const token = Sesion.obtenerToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (error) {
    // La API está apagada o la URL está mal
    return {
      ok: false,
      status: 0,
      datos: { mensaje: 'No se pudo conectar con el servidor. ¿Está encendida la API?' }
    };
  }

  // El 204 (DELETE) no trae cuerpo
  let datos = null;
  if (respuesta.status !== 204) {
    try {
      datos = await respuesta.json();
    } catch (error) {
      datos = null;
    }
  }

  return { ok: respuesta.ok, status: respuesta.status, datos };
}