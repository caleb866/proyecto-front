// Peticiones de registro e inicio de sesión

const AuthService = {
  // datos: { nombre, email, password }
  registrar(datos) {
    return peticion('/auth/registro', { metodo: 'POST', body: datos });
  },

  // datos: { email, password }
  iniciarSesion(datos) {
    return peticion('/auth/login', { metodo: 'POST', body: datos });
  }
};