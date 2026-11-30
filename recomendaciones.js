
import { db, auth, ensureAnonymousAuth } from "./firebase.js";

import {
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// CLOUDINARY
const CLOUD_NAME = "or5bktux";
const UPLOAD_PRESET = "arentix_fotos";

// ELEMENTOS
const formulario = document.getElementById("form-opinion");
const nombre = document.getElementById("opinion-nombre");
const descripcion = document.getElementById("opinion-descripcion");
const fotografia = document.getElementById("opinion-foto");
const estrellas = document.getElementById("estrellas");
const lista = document.getElementById("lista-opiniones");
const mensaje = document.getElementById("mensaje-opinion");
const boton = document.getElementById("publicar-opinion");

let calificacion = 0;

// COMPROBAR ELEMENTOS
if (!formulario || !nombre || !descripcion || !estrellas || !lista || !mensaje || !boton) {
    console.error("Faltan elementos HTML del sistema de opiniones.");
    throw new Error("No se pudo iniciar el sistema de opiniones.");
}

// MENSAJES
function mostrarMensaje(texto, error = false) {
    mensaje.textContent = texto;
    mensaje.classList.toggle("error", error);
}

// ESTRELLAS
estrellas.querySelectorAll("button").forEach((estrella) => {

    estrella.addEventListener("click", () => {

        calificacion = Number(estrella.dataset.valor);

        estrellas.querySelectorAll("button").forEach((elemento) => {

            elemento.classList.toggle(
                "activa",
                Number(elemento.dataset.valor) <= calificacion
            );

        });

    });

});

// SUBIR IMAGEN
async function subirFotografia(archivo) {

    if (!archivo) return "";

    if (!archivo.type.startsWith("image/")) {
        throw new Error("Selecciona una imagen válida.");
    }

    if (archivo.size > 5 * 1024 * 1024) {
        throw new Error("La imagen no debe superar los 5 MB.");
    }

    const datos = new FormData();

    datos.append("file", archivo);
    datos.append("upload_preset", UPLOAD_PRESET);

    const respuesta = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        {
            method: "POST",
            body: datos
        }
    );

    if (!respuesta.ok) {
        throw new Error("Error al subir la fotografía.");
    }

    const resultado = await respuesta.json();

    return resultado.secure_url;
}

// PUBLICAR OPINION
formulario.addEventListener("submit", async (e) => {

    e.preventDefault();

    const cliente = nombre.value.trim();
    const experiencia = descripcion.value.trim();
    const archivo = fotografia.files[0];

    if (!cliente || !experiencia || calificacion < 1 || calificacion > 5) {

        mostrarMensaje(
            "Completa tu nombre, experiencia y selecciona tus estrellas.",
            true
        );

        return;
    }

    boton.disabled = true;
    boton.textContent = "Publicando...";

    try {

        await ensureAnonymousAuth();

        if (!auth.currentUser) {
            throw new Error("No se pudo iniciar la sesión. Recarga la página.");
        }

        const imagen = await subirFotografia(archivo);

        await addDoc(collection(db, "opiniones"), {

            nombre: cliente,
            descripcion: experiencia,
            calificacion: calificacion,
            fotografia: imagen,
            uid: auth.currentUser.uid,
            fecha: serverTimestamp()

        });

        formulario.reset();

        calificacion = 0;

        estrellas.querySelectorAll("button").forEach((estrella) => {
            estrella.classList.remove("activa");
        });

        mostrarMensaje("¡Gracias por compartir tu experiencia!");

    } catch (error) {

        console.error("Error al publicar opinión:", error);

        mostrarMensaje(
            error.message || "No se pudo publicar tu opinión.",
            true
        );

    } finally {

        boton.disabled = false;
        boton.textContent = "Publicar recomendación";

    }

});

// MOSTRAR OPINIONES
const consulta = query(
    collection(db, "opiniones"),
    orderBy("fecha", "desc")
);

onSnapshot(consulta, (snapshot) => {

    lista.replaceChildren();

    if (snapshot.empty) {

        lista.textContent =
            "Todavía no hay opiniones. ¡Sé el primero en compartir tu experiencia!";

        return;
    }

    snapshot.forEach((documento) => {

        const opinion = documento.data();

        const tarjeta = document.createElement("article");
        tarjeta.className = "opinion-card";

        const encabezado = document.createElement("div");
        encabezado.className = "opinion-encabezado";

        const cliente = document.createElement("h3");
        cliente.textContent = opinion.nombre || "Cliente";

        const puntuacion = document.createElement("div");
        puntuacion.className = "opinion-estrellas";

        const cantidad = Math.min(
            5,
            Math.max(0, Number(opinion.calificacion) || 0)
        );

        puntuacion.textContent =
            "★".repeat(cantidad) +
            "☆".repeat(5 - cantidad);

        encabezado.append(cliente, puntuacion);

        const texto = document.createElement("p");
        texto.textContent = opinion.descripcion || "";

        tarjeta.append(encabezado, texto);

        if (opinion.fotografia) {

            const imagen = document.createElement("img");

            imagen.src = opinion.fotografia;
            imagen.alt = "Fotografía de " + cliente.textContent;
            imagen.loading = "lazy";

            tarjeta.append(imagen);

        }

        lista.append(tarjeta);

    });

}, (error) => {

    console.error("Error al cargar opiniones:", error);

    lista.textContent = "No se pudieron cargar las opiniones.";

});
