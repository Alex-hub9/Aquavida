

// =================================
// AQUAVIDA - CALCULADORA
// =================================

const formulario = document.getElementById("formulario-calculadora");

formulario.addEventListener("submit", function(event) {
    event.preventDefault();

    const superficie = parseFloat(document.getElementById("superficie").value);
    const precipitacion = parseFloat(document.getElementById("precipitacion").value);
    const coeficiente = parseFloat(document.getElementById("coeficiente").value);

    if (!Number.isFinite(superficie) ||
        !Number.isFinite(precipitacion) ||
        superficie <= 0 || precipitacion < 0) {
        alert("Introduce valores válidos.");
        return;
    }

    const litros = superficie * precipitacion * coeficiente;

    document.getElementById("resultado-calculadora").innerHTML = `
        <h3>Resultado de la captación</h3>
        <p>Podrías recolectar aproximadamente:</p>
        <h2>${formatoNumero(litros)} litros</h2>
        <p>de agua pluvial.</p>
    `;
});


// =================================
// DATOS GUARDADOS
// =================================

let registrosLluvia = JSON.parse(
    localStorage.getItem("aquavida_lluvias") || "[]"
);

let tanques = JSON.parse(
    localStorage.getItem("aquavida_tanques") || "[]"
);

let consumos = JSON.parse(
    localStorage.getItem("aquavida_consumos") || "[]"
);

// Asignar identificadores a los tanques anteriores
// que fueron registrados antes de esta actualización.

let huboCambiosTanques = false;

tanques.forEach(tanque => {
    if (!tanque.id) {
        tanque.id = generarId();
        huboCambiosTanques = true;
    }
});

if (huboCambiosTanques) {
    guardarTanques();
}


// =================================
// ELEMENTOS DEL HTML
// =================================

const formularioLluvia = document.getElementById("formulario-lluvia");
const listaLluvias = document.getElementById("lista-lluvias");
const selectorTanqueLluvia = document.getElementById("tanque-lluvia");

const formularioTanque = document.getElementById("formulario-tanque");
const listaTanques = document.getElementById("lista-tanques");

const formularioConsumo = document.getElementById("formulario-consumo");
const listaConsumos = document.getElementById("lista-consumos");


// =================================
// VARIABLES DE LAS GRÁFICAS
// =================================

let graficaLluvias = null;
let graficaTanques = null;
let graficaConsumos = null;


// =================================
// FUNCIONES AUXILIARES
// =================================

function generarId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function formatoNumero(numero) {
    return Number(numero).toLocaleString("es-MX", {
        maximumFractionDigits: 2
    });
}

function guardarLluvias() {
    localStorage.setItem(
        "aquavida_lluvias",
        JSON.stringify(registrosLluvia)
    );
}

function guardarTanques() {
    localStorage.setItem(
        "aquavida_tanques",
        JSON.stringify(tanques)
    );
}

function guardarConsumos() {
    localStorage.setItem(
        "aquavida_consumos",
        JSON.stringify(consumos)
    );
}


// =================================
// SELECTOR AUTOMÁTICO DE TANQUES
// =================================

function actualizarSelectorTanques() {

    selectorTanqueLluvia.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Selecciona un tanque";

    selectorTanqueLluvia.appendChild(opcionInicial);

    tanques.forEach(tanque => {

        const disponible =
            Number(tanque.capacidad) - Number(tanque.agua);

        const opcion = document.createElement("option");

        opcion.value = tanque.id;

        opcion.textContent =
            `${tanque.nombre} - ${formatoNumero(disponible)} L disponibles`;

        if (disponible <= 0) {
            opcion.disabled = true;
            opcion.textContent += " (LLENO)";
        }

        selectorTanqueLluvia.appendChild(opcion);
    });

    if (tanques.length === 0) {
        opcionInicial.textContent = "Primero registra un tanque";
    }
}


// =================================
// ESTADÍSTICAS GENERALES Y PANEL
// =================================

function actualizarEstadisticas() {

    const totalLluvias = registrosLluvia.length;

    const totalPrecipitacion = registrosLluvia.reduce(
        (total, registro) =>
            total + Number(registro.cantidad), 0
    );

    const totalTanques = tanques.length;

    const totalAgua = tanques.reduce(
        (total, tanque) =>
            total + Number(tanque.agua), 0
    );

    const totalConsumo = consumos.reduce(
        (total, consumo) =>
            total + Number(consumo.cantidad), 0
    );

    const balanceAgua = totalAgua - totalConsumo;

    document.getElementById("total-lluvias").textContent =
        totalLluvias;

    document.getElementById("total-precipitacion").textContent =
        formatoNumero(totalPrecipitacion) + " mm";

    document.getElementById("total-tanques").textContent =
        totalTanques;

    document.getElementById("total-agua").textContent =
        formatoNumero(totalAgua) + " litros";

    document.getElementById("total-consumo").textContent =
        formatoNumero(totalConsumo) + " litros";

    document.getElementById("balance-agua").textContent =
        formatoNumero(balanceAgua) + " litros";

    // Panel principal

    document.getElementById("panel-lluvias").textContent =
        totalLluvias;

    document.getElementById("panel-agua").textContent =
        formatoNumero(totalAgua) + " L";

    document.getElementById("panel-consumo").textContent =
        formatoNumero(totalConsumo) + " L";

    document.getElementById("panel-tanques").textContent =
        totalTanques;
}


// =================================
// GRÁFICA DE PRECIPITACIONES
// =================================

function actualizarGraficaLluvias() {

    const canvas = document.getElementById("grafica-lluvias");

    if (!canvas || typeof Chart === "undefined") return;

    if (graficaLluvias) {
        graficaLluvias.destroy();
    }

    graficaLluvias = new Chart(canvas.getContext("2d"), {

        type: "bar",

        data: {
            labels: registrosLluvia.map(registro => registro.fecha),

            datasets: [{
                label: "Precipitación (mm)",
                data: registrosLluvia.map(registro =>
                    Number(registro.cantidad)
                ),
                backgroundColor: "#12a8a8",
                borderColor: "#087ca7",
                borderWidth: 1
            }]
        },

        options: {
            responsive: true,

            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Milímetros de lluvia"
                    }
                }
            }
        }
    });
}


// =================================
// GRÁFICA DE ALMACENAMIENTO
// =================================

function actualizarGraficaTanques() {

    const canvas = document.getElementById("grafica-tanques");

    if (!canvas || typeof Chart === "undefined") return;

    let etiquetas = tanques.map(tanque => tanque.nombre);

    let cantidades = tanques.map(tanque => Number(tanque.agua));

    let colores = [
        "#087ca7",
        "#12a8a8",
        "#70c9d4",
        "#a4e3e8",
        "#064e70",
        "#b8e6d0"
    ];

    if (tanques.length === 0) {
        etiquetas = ["Sin tanques registrados"];
        cantidades = [1];
        colores = ["#d9e5e9"];
    }

    if (graficaTanques) {
        graficaTanques.destroy();
    }

    graficaTanques = new Chart(canvas.getContext("2d"), {

        type: "doughnut",

        data: {
            labels: etiquetas,

            datasets: [{
                label: "Agua almacenada (litros)",
                data: cantidades,
                backgroundColor: colores,
                borderWidth: 2
            }]
        },

        options: {
            responsive: true,

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    enabled: tanques.length > 0
                }
            }
        }
    });
}


// =================================
// GRÁFICA DE CONSUMO
// =================================

function actualizarGraficaConsumos() {

    const canvas = document.getElementById("grafica-consumos");

    if (!canvas || typeof Chart === "undefined") return;

    const actividades = {};

    consumos.forEach(consumo => {

        actividades[consumo.actividad] =
            (actividades[consumo.actividad] || 0) +
            Number(consumo.cantidad);

    });

    let etiquetas = Object.keys(actividades);
    let cantidades = Object.values(actividades);

    if (etiquetas.length === 0) {
        etiquetas = ["Sin consumos registrados"];
        cantidades = [0];
    }

    if (graficaConsumos) {
        graficaConsumos.destroy();
    }

    graficaConsumos = new Chart(canvas.getContext("2d"), {

        type: "bar",

        data: {
            labels: etiquetas,

            datasets: [{
                label: "Litros consumidos",
                data: cantidades,
                backgroundColor: "#36a2eb",
                borderColor: "#087ca7",
                borderWidth: 1
            }]
        },

        options: {
            responsive: true,

            scales: {
                y: {
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Litros"
                    }
                }
            }
        }
    });
}


// =================================
// ACTUALIZAR TODAS LAS GRÁFICAS
// =================================

function actualizarGraficas() {
    actualizarGraficaLluvias();
    actualizarGraficaTanques();
    actualizarGraficaConsumos();
}


// =================================
// MOSTRAR REGISTROS DE LLUVIA
// =================================

function mostrarLluvias() {

    listaLluvias.innerHTML = "";

    if (registrosLluvia.length === 0) {

        listaLluvias.innerHTML =
            "<p>Aún no hay registros de lluvia.</p>";

    } else {

        registrosLluvia.forEach(function(registro, indice) {

            const elemento = document.createElement("div");

            const fecha = document.createElement("p");
            fecha.innerHTML = "<strong>Fecha:</strong> ";
            fecha.append(document.createTextNode(registro.fecha));

            const cantidad = document.createElement("p");
            cantidad.innerHTML = "<strong>Precipitación:</strong> ";
            cantidad.append(
                document.createTextNode(registro.cantidad + " mm")
            );

            const agua = document.createElement("p");
            agua.innerHTML = "<strong>Agua recolectada:</strong> ";

            agua.append(
                document.createTextNode(
                    formatoNumero(registro.aguaRecolectada || 0) + " litros"
                )
            );

            const tanque = tanques.find(
                t => t.id === registro.tanqueId
            );

            const destino = document.createElement("p");
            destino.innerHTML = "<strong>Tanque:</strong> ";
            destino.append(
                document.createTextNode(
                    tanque ? tanque.nombre : "Sin tanque asociado"
                )
            );

            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = "Eliminar registro";

            boton.addEventListener("click", function() {
                eliminarLluvia(indice);
            });

            elemento.appendChild(fecha);
            elemento.appendChild(cantidad);
            elemento.appendChild(agua);
            elemento.appendChild(destino);
            elemento.appendChild(boton);

            listaLluvias.appendChild(elemento);
        });
    }

    actualizarEstadisticas();
    actualizarGraficas();
}


// =================================
// GUARDAR REGISTRO DE LLUVIA
// Y ALMACENAR AGUA AUTOMÁTICAMENTE
// =================================

formularioLluvia.addEventListener("submit", function(event) {

    event.preventDefault();

    const fecha =
        document.getElementById("fecha-lluvia").value;

    const cantidad = parseFloat(
        document.getElementById("cantidad-lluvia").value
    );

    const tanqueId = selectorTanqueLluvia.value;

    const aguaRecolectada = parseFloat(
        document.getElementById("agua-recolectada").value
    );

    if (!fecha ||
        !Number.isFinite(cantidad) ||
        cantidad <= 0 ||
        !tanqueId ||
        !Number.isFinite(aguaRecolectada) ||
        aguaRecolectada <= 0) {

        alert("Completa todos los campos correctamente.");
        return;
    }

    const tanqueSeleccionado = tanques.find(
        tanque => tanque.id === tanqueId
    );

    if (!tanqueSeleccionado) {
        alert("El tanque seleccionado no existe.");
        actualizarSelectorTanques();
        return;
    }

    const espacioDisponible =
        Number(tanqueSeleccionado.capacidad) -
        Number(tanqueSeleccionado.agua);

    if (aguaRecolectada > espacioDisponible + 0.000000001) {

        alert(
            "No hay suficiente espacio en este tanque.\n\n" +
            "Espacio disponible: " +
            formatoNumero(espacioDisponible) + " litros."
        );

        return;
    }

    // Sumar agua al tanque

    tanqueSeleccionado.agua =
        Number(tanqueSeleccionado.agua) + aguaRecolectada;

    // Guardar registro de lluvia

    registrosLluvia.push({
        fecha: fecha,
        cantidad: cantidad,
        tanqueId: tanqueId,
        aguaRecolectada: aguaRecolectada
    });

    // Guardar información

    guardarLluvias();
    guardarTanques();

    formularioLluvia.reset();

    // Actualizar todo el sistema

    mostrarLluvias();
    mostrarTanques();
    actualizarSelectorTanques();

    alert(
        "¡Lluvia registrada correctamente!\n\n" +
        formatoNumero(aguaRecolectada) +
        " litros agregados al tanque " +
        tanqueSeleccionado.nombre + "."
    );
});


// =================================
// ELIMINAR REGISTRO DE LLUVIA
// Y REVERTIR EL AGUA ALMACENADA
// =================================

function eliminarLluvia(indice) {

    const registro = registrosLluvia[indice];

    if (!registro) return;

    if (registro.tanqueId && registro.aguaRecolectada) {

        const tanque = tanques.find(
            t => t.id === registro.tanqueId
        );

        if (tanque) {

            tanque.agua = Math.max(
                0,
                Number(tanque.agua) -
                Number(registro.aguaRecolectada)
            );

            guardarTanques();
        }
    }

    registrosLluvia.splice(indice, 1);

    guardarLluvias();

    mostrarLluvias();
    mostrarTanques();
    actualizarSelectorTanques();
}


// =================================
// MOSTRAR TANQUES
// =================================

function mostrarTanques() {

    listaTanques.innerHTML = "";

    if (tanques.length === 0) {

        listaTanques.innerHTML =
            "<p>Aún no hay tanques registrados.</p>";

    } else {

        tanques.forEach(function(tanque, indice) {

            const porcentaje =
                (Number(tanque.agua) / Number(tanque.capacidad)) * 100;

            const disponible =
                Number(tanque.capacidad) - Number(tanque.agua);

            const tarjeta = document.createElement("div");

            const nombre = document.createElement("h3");
            nombre.textContent = tanque.nombre;

            const capacidad = document.createElement("p");
            capacidad.textContent =
                "Capacidad total: " + formatoNumero(tanque.capacidad) + " litros";

            const agua = document.createElement("p");
            agua.textContent =
                "Agua almacenada: " + formatoNumero(tanque.agua) + " litros";

            const espacio = document.createElement("p");
            espacio.textContent =
                "Espacio disponible: " + formatoNumero(disponible) + " litros";

            const llenado = document.createElement("p");
            llenado.textContent =
                "Porcentaje de llenado: " + porcentaje.toFixed(1) + "%";

            const barra = document.createElement("progress");
            barra.value = porcentaje;
            barra.max = 100;

            const estado = document.createElement("p");

            if (porcentaje >= 100) {
                estado.textContent = "🔴 Tanque lleno";
            } else if (porcentaje >= 80) {
                estado.textContent = "🟡 Tanque casi lleno";
            } else {
                estado.textContent = "🟢 Espacio disponible";
            }

            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = "Eliminar tanque";

            boton.addEventListener("click", function() {
                eliminarTanque(indice);
            });

            tarjeta.appendChild(nombre);
            tarjeta.appendChild(capacidad);
            tarjeta.appendChild(agua);
            tarjeta.appendChild(espacio);
            tarjeta.appendChild(llenado);
            tarjeta.appendChild(barra);
            tarjeta.appendChild(estado);
            tarjeta.appendChild(boton);

            listaTanques.appendChild(tarjeta);
        });
    }

    actualizarEstadisticas();
    actualizarGraficas();
    actualizarSelectorTanques();
}


// =================================
// GUARDAR TANQUE
// =================================

formularioTanque.addEventListener("submit", function(event) {

    event.preventDefault();

    const nombre =
        document.getElementById("nombre-tanque").value.trim();

    const capacidad = parseFloat(
        document.getElementById("capacidad-tanque").value
    );

    const agua = parseFloat(
        document.getElementById("agua-tanque").value
    );

    if (!nombre ||
        !Number.isFinite(capacidad) ||
        !Number.isFinite(agua) ||
        capacidad <= 0 ||
        agua < 0 ||
        agua > capacidad) {

        alert("Revisa los datos. El agua no puede superar la capacidad del tanque.");
        return;
    }

    tanques.push({
        id: generarId(),
        nombre: nombre,
        capacidad: capacidad,
        agua: agua
    });

    guardarTanques();

    formularioTanque.reset();

    mostrarTanques();

    alert("¡Tanque registrado correctamente!");
});


// =================================
// ELIMINAR TANQUE
// =================================

function eliminarTanque(indice) {

    const tanque = tanques[indice];

    if (!tanque) return;

    const tieneRegistros = registrosLluvia.some(
        registro => registro.tanqueId === tanque.id
    );

    if (tieneRegistros) {

        const confirmar = confirm(
            "Este tanque tiene registros de lluvia asociados. " +
            "Si lo eliminas, esos registros permanecerán en el historial, " +
            "pero ya no podrás revertir automáticamente su almacenamiento. " +
            "¿Deseas continuar?"
        );

        if (!confirmar) return;
    } else {
        if (!confirm("¿Seguro que deseas eliminar este tanque?")) {
            return;
        }
    }

    tanques.splice(indice, 1);

    guardarTanques();

    mostrarTanques();
    mostrarLluvias();
    actualizarSelectorTanques();
}


// =================================
// REGISTRO DE CONSUMO DE AGUA
// =================================

function mostrarConsumos() {

    listaConsumos.innerHTML = "";

    if (consumos.length === 0) {

        listaConsumos.innerHTML =
            "<p>Aún no hay consumos registrados.</p>";

    } else {

        consumos.forEach(function(consumo, indice) {

            const tarjeta = document.createElement("div");

            const actividad = document.createElement("h4");
            actividad.textContent = consumo.actividad;

            const cantidad = document.createElement("p");
            cantidad.textContent =
                "💧 Cantidad utilizada: " +
                formatoNumero(consumo.cantidad) + " litros";

            const fecha = document.createElement("p");
            fecha.textContent = "📅 Fecha: " + consumo.fecha;

            const boton = document.createElement("button");
            boton.type = "button";
            boton.textContent = "Eliminar consumo";

            boton.addEventListener("click", function() {
                eliminarConsumo(indice);
            });

            tarjeta.appendChild(actividad);
            tarjeta.appendChild(cantidad);
            tarjeta.appendChild(fecha);
            tarjeta.appendChild(boton);

            listaConsumos.appendChild(tarjeta);
        });
    }

    actualizarEstadisticas();
    actualizarGraficas();
}


formularioConsumo.addEventListener("submit", function(event) {

    event.preventDefault();

    const actividad =
        document.getElementById("actividad").value;

    const cantidad = parseFloat(
        document.getElementById("cantidad-consumo").value
    );

    const fecha =
        document.getElementById("fecha-consumo").value;

    if (!actividad ||
        !Number.isFinite(cantidad) ||
        cantidad <= 0 ||
        !fecha) {

        alert("Completa todos los campos correctamente.");
        return;
    }

    consumos.push({
        actividad: actividad,
        cantidad: cantidad,
        fecha: fecha
    });

    guardarConsumos();

    mostrarConsumos();

    formularioConsumo.reset();

    alert("¡Consumo registrado correctamente!");
});


// =================================
// ELIMINAR CONSUMO
// =================================

function eliminarConsumo(indice) {

    consumos.splice(indice, 1);

    guardarConsumos();

    mostrarConsumos();
}


// =================================
// REPORTE MENSUAL
// =================================

function obtenerDatosReporte(mesSeleccionado) {

    const lluviasMes = registrosLluvia.filter(registro =>
        registro.fecha.startsWith(mesSeleccionado)
    );

    const consumosMes = consumos.filter(consumo =>
        consumo.fecha.startsWith(mesSeleccionado)
    );

    const totalLluvia = lluviasMes.reduce(
        (total, registro) =>
            total + Number(registro.cantidad), 0
    );

    const totalRecolectado = lluviasMes.reduce(
        (total, registro) =>
            total + Number(registro.aguaRecolectada || 0), 0
    );

    const totalConsumo = consumosMes.reduce(
        (total, consumo) =>
            total + Number(consumo.cantidad), 0
    );

    const totalAlmacenado = tanques.reduce(
        (total, tanque) =>
            total + Number(tanque.agua), 0
    );

    return {
        lluviasMes,
        consumosMes,
        totalLluvia,
        totalRecolectado,
        totalConsumo,
        totalAlmacenado
    };
}


function generarReporteMensual() {

    const mesSeleccionado =
        document.getElementById("mes-reporte").value;

    const resultado =
        document.getElementById("resultado-reporte");

    if (!mesSeleccionado) {
        resultado.innerHTML =
            "<p>Selecciona un mes para generar el reporte.</p>";
        return;
    }

    const datos = obtenerDatosReporte(mesSeleccionado);

    resultado.innerHTML = `
        <h3>Reporte de ${mesSeleccionado}</h3>

        <p>🌧️ Registros de lluvia: ${datos.lluviasMes.length}</p>

        <p>💧 Precipitación acumulada:
        ${formatoNumero(datos.totalLluvia)} mm</p>

        <p>💦 Agua recolectada:
        ${formatoNumero(datos.totalRecolectado)} litros</p>

        <p>🚿 Agua consumida:
        ${formatoNumero(datos.totalConsumo)} litros</p>

        <p>🏠 Agua almacenada actualmente:
        ${formatoNumero(datos.totalAlmacenado)} litros</p>
    `;
}


// =================================
// DESCARGAR REPORTE PDF
// =================================

function descargarReportePDF() {

    const mesSeleccionado =
        document.getElementById("mes-reporte").value;

    if (!mesSeleccionado) {
        alert("Primero selecciona un mes para generar el reporte.");
        return;
    }

    if (!window.jspdf) {
        alert("No se pudo cargar la biblioteca PDF. Revisa tu conexión a internet.");
        return;
    }

    const datos = obtenerDatosReporte(mesSeleccionado);

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    pdf.setFontSize(22);
    pdf.text("AquaVida", 20, 20);

    pdf.setFontSize(16);
    pdf.text("Reporte mensual: " + mesSeleccionado, 20, 35);

    pdf.setFontSize(12);

    pdf.text(
        "Registros de lluvia: " + datos.lluviasMes.length,
        20, 55
    );

    pdf.text(
        "Precipitacion acumulada: " +
        formatoNumero(datos.totalLluvia) + " mm",
        20, 70
    );

    pdf.text(
        "Agua recolectada: " +
        formatoNumero(datos.totalRecolectado) + " litros",
        20, 85
    );

    pdf.text(
        "Agua consumida: " +
        formatoNumero(datos.totalConsumo) + " litros",
        20, 100
    );

    pdf.text(
        "Agua almacenada actualmente: " +
        formatoNumero(datos.totalAlmacenado) + " litros",
        20, 115
    );

    pdf.setFontSize(10);

    pdf.text(
        "Sistema de captacion de agua pluvial",
        20, 135
    );

    pdf.save("Reporte_AquaVida_" + mesSeleccionado + ".pdf");
}


// =================================
// INICIAR AQUAVIDA
// =================================

mostrarLluvias();
mostrarTanques();
mostrarConsumos();

actualizarSelectorTanques();
actualizarEstadisticas();
actualizarGraficas();
