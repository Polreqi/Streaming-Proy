import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { auth } from "./main.js";

const form = document.querySelector("#form-restablecer");
const mensaje = document.querySelector("[data-mensaje]");
const boton = form.querySelector("button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = String(new FormData(form).get("email") || "").trim();

  boton.disabled = true;
  try {
    if (!auth) {
      throw new Error("Completa js/firebase-config.js antes de restablecer la contraseña.");
    }

    // Envía el enlace de restablecimiento
    await sendPasswordResetEmail(auth, email);
    
    form.reset();
    mostrar("Si el correo está registrado, enviaremos el enlace para restablecer la contraseña.");
  } catch (error) {
    mostrar(error.message || "No se pudo enviar el enlace.");
  } finally {
    boton.disabled = false;
  }
});

function mostrar(texto) {
  mensaje.hidden = false;
  mensaje.textContent = texto;
}
