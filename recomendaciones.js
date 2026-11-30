
import { db, auth, authReady } from "./firebase.js";

import {
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const CLOUD_NAME = "or5bktux";
const UPLOAD_PRESET = "arentix_fotos";

const formulario = document.getElementById("form-opinion");
const nombre = document.getElementById("opinion-nombre");
const descripcion = document.getElementById("opinion-descripcion");
const fotografia = document.getElementById("opinion-foto");
const estrellas = document.getElementById("estrellas");
const lista = document.getElementById("lista-opiniones");
const mensaje = document.getElementById("mensaje-opinion");
const boton = document.getElementById("publicar-opinion");

const abrirOpinion = document.getElementById("abrir-opinion");
const flechaOpinion = document.getElementById("flecha-opinion");

let calificacion = 0;

// DESPLEGAR FORMULARIO

if (abrirOpinion && formulario) {

    abrirOpinion.addEventListener("click", () => {

        formulario.classList.toggle("oculto");

        const abierto = !formulario.classList.contains("oculto");

        if (flechaOpinion) {
            flechaOpinion.textContent = abierto ? "⌃" : "⌄";
        }

        const textoBoton = abrirOpinion.querySelector("span:first-child");

        if (textoBoton) {
            textoBoton.textContent = abierto
                ? "✦ Cerrar formulario"
                : "✦ Subir recomendación";
        }

    });

} else {
    console.error("No se encontró el botón o formulario de opiniones");
}

// ESTRELLAS INTERACTIVAS

if (estrellas) {

    estrellas.querySelectorAll("button").forEach((estrella) => {

        estrella.addEventListener("click", () => {

            calificacion = Number(estrella.dataset.valor);

            estrellas.querySelectorAll("button").forEach((botonEstrella) => {

                const valor = Number(botonEstrella.dataset.valor);

                botonEstrella.classList.toggle(
                    "activa",
                    valor <= calificacion
                );

            });

        });

    });

}

// MENSAJES

function mostrarMensaje(texto, error = false) {

    if (!mensaje) return;

    mensaje.textContent = texto;
    mensaje.classList.toggle("error", error);

}

// SUBIR FOTOGRAFIA A CLOUDINARY

async function subirFotografia(archivo) {

    if (!archivo) return "";

    if (!archivo.type.startsWith("image/")) {
        throw new Error("Selecciona una imagen válida.");
    }

    if (archivo.size > 5 * 1024 * 1024) {
        throw new Error("La fotografía no debe superar los 5 MB.");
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
        throw new Error("No se pudo subir la fotografía.");
    }

    const resultado = await respuesta.json();

    return resultado.secure_url;

}

// PUBLICAR OPINION

if (formulario) {

    formulario.addEventListener("submit", async (e) => {

        e.preventDefault();

        const cliente = nombre.value.trim();
        const experiencia = descripcion.value.trim();
        const archivo = fotografia.files[0];

        if (!cliente || !experiencia || calificacion === 0) {

            mostrarMensaje(
                "Completa tus datos y selecciona de 1 a 5 estrellas.",
                true
            );

            return;
        }

        boton.disabled = true;
        boton.textContent = "Publicando...";

        try {

            await authReady;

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

            formulario.classList.add("oculto");

            if (flechaOpinion) {
                flechaOpinion.textContent = "⌄";
            }

            const textoBoton = abrirOpinion?.querySelector("span:first-child");

            if (textoBoton) {
                textoBoton.textContent = "✦ Subir recomendación";
            }

        } catch (error) {

            console.error("Error al publicar:", error);

            mostrarMensaje(
                error.message || "No se pudo publicar tu opinión.",
                true
            );

        } finally {

            boton.disabled = false;
            boton.textContent = "Publicar recomendación";

        }

    });

}

// CARGAR OPINIONES DE FIREBASE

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

        const cantidad = Math.min(5, Math.max(0, Number(opinion.calificacion) || 0));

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
            imagen.alt = "Fotografía de compra de " + (opinion.nombre || "cliente");
            imagen.loading = "lazy";

            tarjeta.append(imagen);

        }

        lista.append(tarjeta);

    });

}, (error) => {

    console.error("Error al cargar opiniones:", error);

    lista.textContent = "No se pudieron cargar las opiniones.";

});
