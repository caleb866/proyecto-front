// Funciones de ayuda para los formularios: errores debajo de cada campo y mensajes.
// Las usan index.page.js (login y registro) y app.page.js (crear y editar productos).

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

// Bloquea el botón de enviar mientras se espera la respuesta, para evitar envíos dobles
function bloquearBoton(form, bloqueado) {
  form.querySelector('button[type="submit"]').disabled = bloqueado;
}