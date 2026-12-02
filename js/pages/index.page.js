// Lógica de index.html: pestañas, login y registro (DOM y eventos)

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

// ---------- Mensajes y errores en el DOM ----------

// Borra los errores y el mensaje de un formulario
function limpiarErrores(form) {
  form.querySelectorAll('[data-error]').forEach((el) => (el.textContent = ''));
  form.querySelectorAll('input').forEach((input) => input.classList.remove('invalido'));
  mostrarMensaje(form, '', '');
}

// Muestra un mensaje general del formulario (tipo: 'error' o 'exito')
function mostrarMensaje(form, texto, tipo) {
  const mensaje = form.querySelector('[data-mensaje]');
  mensaje.textContent = texto;
  mensaje.className = tipo ? `mensaje ${tipo}` : 'mensaje';
}

// Pone cada error de la API debajo de su campo.
// errores = { email: 'El correo es obligatorio', password: '...' }
function mostrarErrores(form, errores) {
  const sinCampo = [];

  Object.entries(errores).forEach(([campo, texto]) => {
    const small = form.querySelector(`[data-error="${campo}"]`);
    const input = form.querySelector(`[name="${campo}"]`);

    if (small) {
      small.textContent = texto;
      if (input) input.classList.add('invalido');
    } else {
      sinCampo.push(texto); // un error que no pertenece a ningún campo del formulario
    }
  });

  if (sinCampo.length > 0) {
    mostrarMensaje(form, sinCampo.join(' '), 'error');
  }
}

// Decide cómo mostrar una respuesta con error de la API
function mostrarErrorDeApi(form, respuesta) {
  const datos = respuesta.datos || {};

  if (datos.errores) {
    mostrarErrores(form, datos.errores); // 400: un mensaje por campo
  } else {
    mostrarMensaje(form, datos.mensaje || 'Ocurrió un error inesperado', 'error'); // 401, sin conexión, etc.
  }
}

// Bloquea el botón mientras se envía, para evitar envíos dobles
function bloquearBoton(form, bloqueado) {
  form.querySelector('button[type="submit"]').disabled = bloqueado;
}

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

  const datos = Object.fromEntries(new FormData(formRegistro)); // { nombre, email, password }
  const respuesta = await AuthService.registrar(datos);

  bloquearBoton(formRegistro, false);

  if (respuesta.ok) {
    // Pasamos a la pestaña de login con el correo ya escrito
    formRegistro.reset();
    limpiarErrores(formLogin);
    formLogin.querySelector('[name="email"]').value = datos.email;
    mostrarPestana('login');
    mostrarMensaje(formLogin, 'Cuenta creada. Ahora inicia sesión.', 'exito');
    return;
  }

  mostrarErrorDeApi(formRegistro, respuesta);
});