import { createUserWithEmailAndPassword, sendEmailVerification, signOut } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { auth } from "./main.js";


const form = document.querySelector("#form-registro");
const mensaje = document.querySelector("[data-mensaje]");
const boton = form.querySelector("button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Obtiene los datos del formulario.
  const datos = new FormData(form);
  const email = String(datos.get("email") || "").trim();
  const password = String(datos.get("password") || "");

  boton.disabled = true;
  try {
    if (!auth) {
      throw new Error("Completa js/firebase-config.js antes de registrar una cuenta.");
    }

    // Se registra el usuario en Firebase Auth.
    const credencial = await createUserWithEmailAndPassword(auth, email, password);
    
    // Se envía correo de verificación.
    await sendEmailVerification(credencial.user);    
    // Se cierra la sesión.
    await signOut(auth);


    form.reset();
    mostrar("Cuenta creada. Te enviamos un correo para verificarla.");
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
