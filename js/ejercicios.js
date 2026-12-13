import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { auth } from "./main.js";

const API_URL = "http://localhost:8080";
const TAMANO_MAXIMO_VIDEO = 15 * 1024 * 1024;
const NOMBRE_VALIDO = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]{1,35}$/;
const ejerciciosCargados = [];

const dialog = document.querySelector("#dialog-ejercicio");
const form = document.querySelector("#form-ejercicio");
const titulo = document.querySelector("#titulo-dialog");
const lista = document.querySelector("#lista-ejercicios");
const vacio = document.querySelector("#sin-ejercicios");
const mensaje = form.querySelector("[data-mensaje]");
const video = form.elements.video;
const vistaPrevia = document.querySelector("#vista-previa");
const seccionVideo = document.querySelector("#seccion-video");

document.querySelector("#crear-ejercicio").addEventListener("click", () => {
  abrirFormulario();
});

document.querySelector("#cancelar-ejercicio").addEventListener("click", () => {
  cerrarFormulario();
});






const dialogCuenta = document.querySelector("#dialog-cuenta");
const mensajeCuenta = dialogCuenta.querySelector("[data-mensaje-cuenta]");

document.querySelector("#eliminar-cuenta").addEventListener("click", () => {
  mostrarCuenta("");
  dialogCuenta.showModal();
});

document.querySelector("#cancelar-eliminar-cuenta").addEventListener("click", () => {
  dialogCuenta.close();
});

document.querySelector("#confirmar-eliminar-cuenta").addEventListener("click", () => {
  eliminarCuenta();
});

const mensajeParalelo = document.querySelector("[data-mensaje-paralelo]");
const usarGoRoutines = document.querySelector("#usar-goroutines");

document.querySelector("#probar-goroutines").addEventListener("click", () => {
  probarGoRoutines();
});

document.querySelector("#cerrar-sesion").addEventListener("click", async () => {
  const boton = document.querySelector("#cerrar-sesion");
  boton.disabled = true;
  try {
    await signOut(auth);
  } catch (error) {
    boton.disabled = false;
    vacio.hidden = false;
    vacio.textContent = error.message || "No se pudo cerrar la sesión.";
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  guardarEjercicio();
});

video.addEventListener("change", () => {
  const archivo = video.files[0];
  if (!archivo) {
    limpiarVistaPrevia();
    mostrar("");
    return;
  }
  if (!esMp4(archivo)) {
    video.value = "";
    limpiarVistaPrevia();
    mostrar("Solo se permiten archivos MP4.");
    return;
  }
  if (archivo.size > TAMANO_MAXIMO_VIDEO) {
    video.value = "";
    limpiarVistaPrevia();
    mostrar("El video debe pesar como máximo 15 MB.");
    return;
  }
  mostrarVistaPrevia(archivo);
  mostrar("");
});

const dialogEnlace = document.querySelector("#dialog-enlace");
const enlaceCompartido = document.querySelector("#enlace-compartido");
const dialogCompartido = document.querySelector("#dialog-compartido");
const tituloCompartido = document.querySelector("#titulo-compartido");
const videoCompartido = document.querySelector("#video-compartido");
const mensajeCompartido = dialogCompartido.querySelector("[data-mensaje-compartido]");
const botonClonar = document.querySelector("#clonar-ejercicio");

document.querySelector("#cerrar-enlace").addEventListener("click", () => {
  dialogEnlace.close();
});

document.querySelector("#cerrar-compartido").addEventListener("click", () => {
  dialogCompartido.close();
});

dialogCompartido.addEventListener("close", () => {
  limpiarCompartido();
});

botonClonar.addEventListener("click", () => {
  clonarEjercicioCompartido();
});

onAuthStateChanged(auth, (usuario) => {
  if (!usuario) {
    const id = idEnlaceCompartido();
    location.href = id
      ? `login.html?compartido=${encodeURIComponent(id)}`
      : "login.html";
    return;
  }
  cargarEjercicios(usuario);
  const id = idEnlaceCompartido();
  if (id) {
    olvidarEnlaceCompartido();
    abrirEjercicioCompartido(id);
  }
});

function abrirFormulario(ejercicio) {
  form.reset();
  limpiarVistaPrevia();
  mostrar("");

  if (ejercicio) {
    form.dataset.modo = "editar";
    form.dataset.id = ejercicio.id ?? "";
    form.elements.nombre.value = ejercicio.nombre ?? "";
    form.elements.compartir.checked = Number(ejercicio.compartir) === 1;
    seccionVideo.hidden = true;
    titulo.textContent = "Editar ejercicio";
  } else {
    form.dataset.modo = "crear";
    delete form.dataset.id;
    seccionVideo.hidden = false;
    titulo.textContent = "Crear ejercicio";
  }

  dialog.showModal();
}

function cerrarFormulario() {
  dialog.close();
  form.reset();
  limpiarVistaPrevia();
  mostrar("");
}

function esMp4(archivo) {
  const extension = archivo.name.toLowerCase().endsWith(".mp4");
  return extension && (archivo.type === "" || archivo.type === "video/mp4");
}

function mostrarVistaPrevia(archivo) {
  limpiarVistaPrevia();
  const url = URL.createObjectURL(archivo);
  vistaPrevia.dataset.url = url;
  vistaPrevia.src = url;
  vistaPrevia.hidden = false;
}

function limpiarVistaPrevia() {
  if (vistaPrevia.dataset.url) {
    URL.revokeObjectURL(vistaPrevia.dataset.url);
    delete vistaPrevia.dataset.url;
  }
  vistaPrevia.removeAttribute("src");
  vistaPrevia.hidden = true;
}

function mostrarEjercicios(ejercicios) {
  lista.replaceChildren();
  vacio.textContent = "No hay ejercicios.";
  vacio.hidden = ejercicios.length > 0;

  for (const ejercicio of ejercicios) {
    lista.append(crearElemento(ejercicio));
  }
}

function crearElemento(ejercicio) {
  const item = document.createElement("li");
  item.className = "ejercicio";

  const nombre = document.createElement("h2");
  nombre.textContent = ejercicio.nombre ?? "";

  const acciones = document.createElement("div");
  acciones.className = "acciones";

  const editar = document.createElement("button");
  editar.type = "button";
  editar.textContent = "Editar";
  editar.addEventListener("click", () => abrirFormulario(ejercicio));

  const eliminar = document.createElement("button");
  eliminar.type = "button";
  eliminar.textContent = "Eliminar";
  eliminar.addEventListener("click", () => eliminarEjercicio(ejercicio, eliminar));

  acciones.append(editar, eliminar);
  if (Number(ejercicio.compartir) === 1 && ejercicio.id) {
    const compartir = document.createElement("button");
    compartir.type = "button";
    compartir.textContent = "Compartir";
    compartir.addEventListener("click", () => mostrarEnlace(ejercicio));
    acciones.append(compartir);
  }
  item.append(nombre);

  const reproductor = crearReproductor(ejercicio);
  if (reproductor) {
    item.append(reproductor);
  }
  item.append(acciones);

  return item;
}

function crearReproductor(ejercicio) {
  if (!ejercicio.videoId) {
    return null;
  }

  const reproductor = document.createElement("iframe");
  reproductor.src = `https://iframe.videodelivery.net/${ejercicio.videoId}`;
  reproductor.title = ejercicio.nombre || "Video del ejercicio";
  reproductor.allow = "accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture";
  reproductor.allowFullscreen = true;
  return reproductor;
}

function mostrar(texto) {
  mensaje.hidden = !texto;
  mensaje.textContent = texto;
}





















// Buscar ejercicios
async function cargarEjercicios(usuario) {
  try {
    const ejercicios = await obtenerEjercicios(usuario);
    ejerciciosCargados.splice(0, ejerciciosCargados.length, ...ejercicios);
    mostrarEjercicios(ejerciciosCargados);
  } catch (error) {
    vacio.hidden = false;
    vacio.textContent = error.message || "No se pudieron obtener los ejercicios.";
  }
}

async function obtenerEjercicios(usuario) {
  if (!usuario) {
    return [];
  }

  const jwt = await usuario.getIdToken();
  const respuesta = await fetch(`${API_URL}/ejercicios`, {
    headers: {
      Authorization: `Bearer ${jwt}`,
    },
  });
  if (!respuesta.ok) {
    throw new Error("No se pudieron obtener los ejercicios.");
  }

  const datos = await respuesta.json();
  return Array.isArray(datos) ? datos : [];
}










// Crear ejercicios
async function guardarEjercicio() {
  if (form.dataset.modo === "editar") {
    await actualizarEjercicio();
    return;
  }

  const nombre = form.elements.nombre.value.trim();
  const archivo = video.files[0];
  const compartir = form.elements.compartir.checked ? 1 : 0;

  if (!NOMBRE_VALIDO.test(nombre)) {
    mostrar("El nombre debe tener hasta 35 caracteres, solo letras, números y espacios.");
    return;
  }
  if (!archivo) {
    mostrar("Selecciona un video.");
    return;
  }
  if (!esMp4(archivo)) {
    mostrar("Solo se permiten archivos MP4.");
    return;
  }
  if (archivo.size > TAMANO_MAXIMO_VIDEO) {
    mostrar("El video debe pesar como máximo 15 MB.");
    return;
  }

  const usuario = auth.currentUser;
  if (!usuario) {
    mostrar("Inicia sesión para crear un ejercicio.");
    return;
  }

  const boton = form.querySelector("[type=submit]");
  boton.disabled = true;
  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/ejercicios`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nombre, compartir }),
    });

    if (respuesta.status !== 201) {
      throw new Error("No se pudo crear el ejercicio.");
    }

    const datos = await respuesta.json();
    const uploadURL = datos.uploadURL;
    if (!datos.id || !uploadURL) {
      throw new Error("La respuesta no incluyó el ejercicio o la URL de subida.");
    }

    await subirVideo(uploadURL, archivo);
    ejerciciosCargados.push({
      id: datos.id,
      nombre: datos.nombre,
      videoId: datos.videoId,
      ownerId: datos.ownerId,
      compartir: datos.compartir,
    });
    mostrarEjercicios(ejerciciosCargados);
    cerrarFormulario();
  } catch (error) {
    mostrar(error.message || "No se pudo crear el ejercicio.");
  } finally {
    boton.disabled = false;
  }
}
async function subirVideo(uploadURL, archivo) {
  const cuerpo = new FormData();
  cuerpo.append("file", archivo);
  const respuesta = await fetch(uploadURL, {
    method: "POST",
    body: cuerpo,
  });
  if (!respuesta.ok) {
    throw new Error("El ejercicio se creó, pero no se pudo subir el video.");
  }
}




















// Actualizar ejercicios
async function actualizarEjercicio() {
  const nombre = form.elements.nombre.value.trim();
  const compartir = form.elements.compartir.checked ? 1 : 0;
  const id = form.dataset.id;

  if (!NOMBRE_VALIDO.test(nombre)) {
    mostrar("El nombre debe tener hasta 35 caracteres, solo letras, números y espacios.");
    return;
  }

  const usuario = auth.currentUser;
  if (!usuario) {
    mostrar("Inicia sesión para editar un ejercicio.");
    return;
  }

  const anterior = ejerciciosCargados.find((item) => item.id === id);
  const boton = form.querySelector("[type=submit]");
  boton.disabled = true;
  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/ejercicios/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ nombre, compartir }),
    });
    if (respuesta.status !== 200) {
      throw new Error("No se pudo actualizar el ejercicio.");
    }

    const datos = await respuesta.json();
    const actualizado = {
      id: datos.id ?? id,
      nombre: datos.nombre,
      videoId: datos.videoId ?? anterior?.videoId,
      ownerId: datos.ownerId ?? anterior?.ownerId,
      compartir: datos.compartir,
    };
    const indice = ejerciciosCargados.findIndex((item) => item.id === id);
    if (indice !== -1) {
      ejerciciosCargados[indice] = actualizado;
    }
    mostrarEjercicios(ejerciciosCargados);
    cerrarFormulario();
  } catch (error) {
    mostrar(error.message || "No se pudo actualizar el ejercicio.");
  } finally {
    boton.disabled = false;
  }
}
















async function eliminarCuenta() {
  const usuario = auth.currentUser;
  const boton = document.querySelector("#confirmar-eliminar-cuenta");
  if (!usuario) {
    mostrarCuenta("Inicia sesión para eliminar la cuenta.");
    return;
  }

  // Desactiva botón luego de pulsarlo
  boton.disabled = true;

  try {
    const jwt = await usuario.getIdToken();
    // Request para eliminar la cuenta
    const respuesta = await fetch(`${API_URL}/cuenta`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });

    if (respuesta.status === 204) {
      try {
        await signOut(auth);
      } catch {
        location.href = "login.html";
      }
      return;
    }

    if (respuesta.status === 500) {
      mostrarCuenta("No se pudo cerrar el acceso. Los ejercicios ya se eliminaron. Puedes reintentar.");
      return;
    }

    if (respuesta.status === 502) {
      mostrarCuenta("No se pudo borrar un video. La cuenta y los ejercicios siguen intactos.");
      return;
    }

    mostrarCuenta("No se pudo eliminar la cuenta. Tu acceso no se modificó.");
  } catch (error) {
    mostrarCuenta(error.message || "No se pudo eliminar la cuenta.");
  } finally {
    boton.disabled = false;
  }
}

function mostrarCuenta(texto) {
  mensajeCuenta.hidden = !texto;
  mensajeCuenta.textContent = texto;
}

// Eliminar ejercicios
async function eliminarEjercicio(ejercicio, boton) {
  const usuario = auth.currentUser;
  if (!usuario) {
    vacio.hidden = false;
    vacio.textContent = "Inicia sesión para eliminar un ejercicio.";
    return;
  }

  boton.disabled = true;
  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/ejercicios/${encodeURIComponent(ejercicio.id)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (respuesta.status !== 204) {
      throw new Error("No se pudo eliminar el ejercicio.");
    }

    const indice = ejerciciosCargados.findIndex((item) => item.id === ejercicio.id);
    if (indice !== -1) {
      ejerciciosCargados.splice(indice, 1);
    }
    mostrarEjercicios(ejerciciosCargados);
  } catch (error) {
    boton.disabled = false;
    vacio.hidden = false;
    vacio.textContent = error.message || "No se pudo eliminar el ejercicio.";
  }
}






















function idEnlaceCompartido() {
  return new URLSearchParams(location.search).get("compartido")?.trim() || "";
}

function olvidarEnlaceCompartido() {
  const url = new URL(location.href);
  if (!url.searchParams.has("compartido")) {
    return;
  }
  url.searchParams.delete("compartido");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
}

function mostrarEnlace(ejercicio) {
  const url = new URL("ejercicios.html", location.href);
  url.search = "";
  url.searchParams.set("compartido", ejercicio.id);
  enlaceCompartido.value = url.href;
  dialogEnlace.showModal();
  enlaceCompartido.focus();
  enlaceCompartido.select();
}

function limpiarCompartido() {
  tituloCompartido.textContent = "Ejercicio compartido";
  videoCompartido.hidden = true;
  videoCompartido.removeAttribute("src");
  botonClonar.hidden = true;
  mostrarMensajeCompartido("");
}

function mostrarMensajeCompartido(texto) {
  mensajeCompartido.hidden = !texto;
  mensajeCompartido.textContent = texto;
}

function mensajeEstadoCompartido(status, accion) {
  if (status === 401) {
    return "No autorizado.";
  }
  if (status === 404) {
    return "Ejercicio no encontrado.";
  }
  if (accion === "clonar") {
    return "No se pudo clonar el ejercicio.";
  }
  return "No se pudo leer el ejercicio.";
}
















async function abrirEjercicioCompartido(id) {
  limpiarCompartido();
  dialogCompartido.dataset.id = id;
  dialogCompartido.showModal();

  const usuario = auth.currentUser;
  if (!usuario) {
    mostrarMensajeCompartido("No autorizado.");
    return;
  }

  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/ejercicios/compartidos/${encodeURIComponent(id)}`, {
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (!dialogCompartido.open) {
      return;
    }
    if (respuesta.status !== 200) {
      mostrarMensajeCompartido(mensajeEstadoCompartido(respuesta.status, "leer"));
      return;
    }

    const datos = await respuesta.json();
    tituloCompartido.textContent = datos.nombre || "Ejercicio compartido";
    if (datos.videoId) {
      videoCompartido.src = `https://iframe.videodelivery.net/${datos.videoId}`;
      videoCompartido.title = datos.nombre || "Video del ejercicio";
      videoCompartido.hidden = false;
    }
    botonClonar.hidden = false;
  } catch (error) {
    mostrarMensajeCompartido(error.message || "No se pudo leer el ejercicio.");
  }
}


async function clonarEjercicioCompartido() {
  const id = dialogCompartido.dataset.id;
  const usuario = auth.currentUser;
  if (!usuario) {
    mostrarMensajeCompartido("No autorizado.");
    return;
  }

  botonClonar.disabled = true;
  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/ejercicios/compartidos/${encodeURIComponent(id)}/clonar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    });
    if (respuesta.status !== 201) {
      if (dialogCompartido.open) {
        mostrarMensajeCompartido(mensajeEstadoCompartido(respuesta.status, "clonar"));
      }
      return;
    }

    const datos = await respuesta.json();
    ejerciciosCargados.push({
      id: datos.id,
      nombre: datos.nombre,
      videoId: datos.videoId,
      ownerId: datos.ownerId,
      compartir: datos.compartir,
    });
    mostrarEjercicios(ejerciciosCargados);
    if (dialogCompartido.open) {
      dialogCompartido.close();
    }
  } catch (error) {
    mostrarMensajeCompartido(error.message || "No se pudo clonar el ejercicio.");
  } finally {
    botonClonar.disabled = false;
  }
}



















function mostrarParalelo(texto) {
  mensajeParalelo.hidden = !texto;
  mensajeParalelo.textContent = texto;
}

async function probarGoRoutines() {
  const usuario = auth.currentUser;
  const boton = document.querySelector("#probar-goroutines");
  if (!usuario) {
    mostrarParalelo("No autorizado.");
    return;
  }

  boton.disabled = true;
  try {
    const jwt = await usuario.getIdToken();
    const respuesta = await fetch(`${API_URL}/demo/paralelo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ paralelo: usarGoRoutines.checked })
    });

    if (respuesta.status === 400) {
      mostrarParalelo("Cuerpo inválido.");
      return;
    }
    if (respuesta.status === 401) {
      mostrarParalelo("No autorizado.");
      return;
    }
    if (respuesta.status !== 200) {
      mostrarParalelo("No se pudo probar.");
      return;
    }

    const datos = await respuesta.json();
    const resultados = Array.isArray(datos.resultados) ? datos.resultados.join(", ") : "";
    mostrarParalelo(`concurrencia: ${datos.concurrencia}. duracionMs: ${datos.duracionMs}. resultados: ${resultados}`);
  } catch (error) {
    mostrarParalelo(error.message || "No se pudo probar.");
  } finally {
    boton.disabled = false;
  }
}
