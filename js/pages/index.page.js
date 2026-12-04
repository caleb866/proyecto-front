// Lógica de index.html: pestañas, login y registro (DOM y eventos)
// Los errores por campo se pintan con las funciones de js/formularios.js

// Si ya hay una sesión válida, vamos directo a la aplicación
if (Sesion.estaLogueado()) {
  irA('app.html');
}

const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const pestanas = document.querySelectorAll('[data-pestana]');

// ---------- Pestañas ----------
function mostrarPestana(nombre) {
  pestanas.forEach((p) => p.classList.toggle('activa', p.dataset.pestana === nombre));
  formLogin.classList.toggle('oculto', nombre !== 'login');
  formRegistro.classList.toggle('oculto', nombre !== 'registro');
}

pestanas.forEach((pestana) => {
  pestana.addEventListener('click', () => mostrarPestana(pestana.dataset.pestana));
});

// ---------- Tipo de cuenta (solo en el registro) ----------
// El código de administrador solo aparece si eliges "Administrador"
const selectorRol = document.getElementById('registro-rol');
const campoCodigo = document.getElementById('campo-codigo');

selectorRol.addEventListener('change', () => {
  const quiereAdmin = selectorRol.value === 'admin';
  campoCodigo.classList.toggle('oculto', !quiereAdmin);
  if (!quiereAdmin) formRegistro.querySelector('[name="codigoAdmin"]').value = '';
});

// ---------- Login ----------
formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErrores(formLogin);
  bloquearBoton(formLogin, true);

  const datos = Object.fromEntries(new FormData(formLogin)); // { email, password }
  const respuesta = await AuthService.iniciarSesion(datos);

  if (respuesta.ok) {
    Sesion.guardarToken(respuesta.datos.token);
    irA('app.html');
    return;
  }

  mostrarErrorDeApi(formLogin, respuesta);
  bloquearBoton(formLogin, false);
});

// ---------- Registro ----------
formRegistro.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErrores(formRegistro);
  bloquearBoton(formRegistro, true);

  const datos = Object.fromEntries(new FormData(formRegistro)); // { nombre, email, password, rol, codigoAdmin }
  const respuesta = await AuthService.registrar(datos);

  bloquearBoton(formRegistro, false);

  if (respuesta.ok) {
    // Pasamos a la pestaña de login con el correo ya escrito
    formRegistro.reset();
    campoCodigo.classList.add('oculto');
    limpiarErrores(formLogin);
    formLogin.querySelector('[name="email"]').value = datos.email;
    mostrarPestana('login');
    mostrarMensaje(formLogin, 'Cuenta creada. Ahora inicia sesión.', 'exito');
    return;
  }

  mostrarErrorDeApi(formRegistro, respuesta);
});