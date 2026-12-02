// Maneja el token JWT en el localStorage.
// El token es lo ÚNICO que se guarda ahí.

const CLAVE_TOKEN = 'token';

// Lee el contenido (payload) del token: correo, rol y fecha de vencimiento (exp)
function leerPayload(token) {
  try {
    const parteCentral = token.split('.')[1];
    const base64 = parteCentral.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch (error) {
    return null;
  }
}

const Sesion = {
  guardarToken(token) {
    localStorage.setItem(CLAVE_TOKEN, token);
  },

  obtenerToken() {
    return localStorage.getItem(CLAVE_TOKEN);
  },

  // Datos del usuario que vienen dentro del token (id, email, rol, exp)
  obtenerUsuario() {
    const token = this.obtenerToken();
    return token ? leerPayload(token) : null;
  },

  // true si hay un token válido y que no ha vencido
  estaLogueado() {
    const usuario = this.obtenerUsuario();
    if (!usuario) return false;

    // exp viene en segundos; si ya venció, cerramos la sesión
    if (usuario.exp && usuario.exp * 1000 < Date.now()) {
      this.cerrarSesion();
      return false;
    }
    return true;
  },

  cerrarSesion() {
    localStorage.removeItem(CLAVE_TOKEN);
  }
};

// Cambia de página
function irA(pagina) {
  window.location.href = pagina;
}