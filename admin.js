
import { db, auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

import {
    collection,
    query,
    orderBy,
    onSnapshot,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const ADMIN = "s30928189@gmail.com";

const loginContainer = document.getElementById("login-container");
const panel = document.getElementById("panel");
const formLogin = document.getElementById("form-login");
const correo = document.getElementById("correo");
const contrasena = document.getElementById("contrasena");
const mensajeLogin = document.getElementById("mensaje-login");
const lista = document.getElementById("lista-admin");
const buscar = document.getElementById("buscar");

let opiniones = [];
let detenerEscucha = null;

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = correo.value.trim().toLowerCase();
    const password = contrasena.value;

    if (email !== ADMIN) {
        mensajeLogin.textContent = "Correo no autorizado.";
        return;
    }

    const boton = document.getElementById("btn-login");
    boton.disabled = true;
    boton.textContent = "Verificando...";

    try {
        await signInWithEmailAndPassword(auth, email, password);
        mensajeLogin.textContent = "";

    } catch (error) {
        console.error(error);
        mensajeLogin.textContent =
            "Correo o contraseña incorrectos.";

    } finally {
        boton.disabled = false;
        boton.textContent = "Iniciar sesión";
    }
});

onAuthStateChanged(auth, (user) => {

    if (user && user.email === ADMIN) {
        loginContainer.classList.add("oculto");
        panel.classList.remove("oculto");
        cargarOpiniones();

    } else {
        if (detenerEscucha) {
            detenerEscucha();
            detenerEscucha = null;
        }

        opiniones = [];
        panel.classList.add("oculto");
        loginContainer.classList.remove("oculto");

        if (user) {
            signOut(auth);
        }
    }

});

function cargarOpiniones() {

    if (detenerEscucha) {
        detenerEscucha();
    }

    const consulta = query(
        collection(db, "opiniones"),
        orderBy("fecha", "desc")
    );

    detenerEscucha = onSnapshot(consulta, (snapshot) => {

        opiniones = snapshot.docs.map(documento => ({
            id: documento.id,
            ...documento.data()
        }));

        document.getElementById("total-opiniones").textContent =
            opiniones.length;

        const promedio = opiniones.length
            ? opiniones.reduce(
                (total, op) => total + (Number(op.calificacion) || 0), 0
            ) / opiniones.length
            : 0;

        document.getElementById("promedio").textContent =
            promedio.toFixed(1) + " ★";

        mostrarOpiniones();

    }, (error) => {
        console.error(error);
        lista.textContent = "No se pudieron cargar las opiniones.";
    });
}

function mostrarOpiniones() {

    lista.replaceChildren();

    const textoBusqueda = buscar.value.trim().toLowerCase();

    const filtradas = opiniones.filter(op =>
        (op.nombre || "").toLowerCase().includes(textoBusqueda)
    );

    if (filtradas.length === 0) {
        lista.textContent = "No hay recomendaciones para mostrar.";
        return;
    }

    filtradas.forEach(op => {

        const tarjeta = document.createElement("article");
        tarjeta.className = "opinion-admin";

        const titulo = document.createElement("h3");
        titulo.textContent = op.nombre || "Cliente";

        const estrellas = document.createElement("div");
        estrellas.className = "estrellas-admin";

        const cantidad = Math.min(
            5,
            Math.max(0, Number(op.calificacion) || 0)
        );

        estrellas.textContent =
            "★".repeat(cantidad) + "☆".repeat(5 - cantidad);

        const descripcion = document.createElement("p");
        descripcion.textContent = op.descripcion || "";

        tarjeta.append(titulo, estrellas, descripcion);

        if (op.fotografia) {
            const imagen = document.createElement("img");
            imagen.src = op.fotografia;
            imagen.alt = "Fotografía de " + (op.nombre || "cliente");
            imagen.loading = "lazy";
            tarjeta.append(imagen);
        }

        const fecha = document.createElement("span");
        fecha.className = "fecha-admin";

        fecha.textContent = op.fecha?.toDate
            ? op.fecha.toDate().toLocaleString("es-MX")
            : "Fecha no disponible";

        tarjeta.append(fecha);

        const eliminar = document.createElement("button");
        eliminar.className = "btn-eliminar";
        eliminar.textContent = "Eliminar recomendación";

        eliminar.addEventListener("click", async () => {

            if (!confirm(
                "¿Seguro que deseas eliminar la opinión de " +
                (op.nombre || "este cliente") + "?"
            )) {
                return;
            }

            eliminar.disabled = true;
            eliminar.textContent = "Eliminando...";

            try {
                await deleteDoc(doc(db, "opiniones", op.id));
            } catch (error) {
                console.error(error);
                alert("No se pudo eliminar. Verifica los permisos.");
                eliminar.disabled = false;
                eliminar.textContent = "Eliminar recomendación";
            }

        });

        tarjeta.append(eliminar);
        lista.append(tarjeta);

    });
}

buscar.addEventListener("input", mostrarOpiniones);

document.getElementById("cerrar-sesion").addEventListener("click", async () => {
    if (detenerEscucha) {
        detenerEscucha();
        detenerEscucha = null;
    }

    await signOut(auth);
});
