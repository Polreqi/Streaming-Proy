import { sendEmailVerification, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { auth } from "./main.js";


const form = document.querySelector("#form-login");
const mensaje = document.querySelector("[data-mensaje]");
const boton = form.querySelector("button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const datos = new FormData(form);
  const email = String(datos.get("email") || "").trim();
  const password = String(datos.get("password") || "");

  boton.disabled = true;
  try {
    if (!auth) {
      throw new Error("Completa js/firebase-config.js antes de iniciar sesión.");
    }
    const credencial = await signInWithEmailAndPassword(auth, email, password);
    if (!credencial.user.emailVerified) {
      let texto = "Debes confirmar tu correo. Te reenviamos el correo de verificación.";
      try {
        await sendEmailVerification(credencial.user);
      } catch (error) {
        texto = `Debes confirmar tu correo. No se pudo reenviar la verificación`;
      } finally {
        await signOut(auth);
      }
      mostrar(texto);
      return;
    }
    const compartido = new URLSearchParams(location.search).get("compartido");
    location.href = compartido
      ? `ejercicios.html?compartido=${encodeURIComponent(compartido)}`
      : "ejercicios.html";
  } catch (error) {
    mostrar(error.message);
  } finally {
    boton.disabled = false;
  }
});

function mostrar(texto) {
  mensaje.hidden = false;
  mensaje.textContent = texto;
}
