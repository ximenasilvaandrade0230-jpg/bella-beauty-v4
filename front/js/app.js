const $ = id => document.getElementById(id);
const form = $("formProducto"), tabla = $("tablaProductos");

let productos = [];

function error(e) {
    Swal.fire("Error", e.response?.data?.error || e.message, "error");
}

// CARGAR PRODUCTOS
async function cargarProductos() {
    try {
        const datos = await peticion();
        productos = datos;

        const filtro = $("filtro"), anterior = filtro.value;

        filtro.replaceChildren(new Option("Todas", ""));

        [...new Set(productos.map(p => p.categoria))]
            .sort()
            .forEach(c => filtro.add(new Option(c, c)));

        filtro.value = [...filtro.options].some(o => o.value === anterior)
            ? anterior : "";

        mostrarProductos();

    } catch (e) {
        error(e);
    }
}

// MOSTRAR PRODUCTOS CON ID NUMÉRICO
function mostrarProductos() {

    tabla.innerHTML = "";

    productos.forEach((p, indice) => {

        if ($("filtro").value && p.categoria !== $("filtro").value) {
            return;
        }

        const fila = tabla.insertRow();

        [
            indice + 1,
            p.nombre,
            p.categoria,
            "$" + p.precio,
            p.stock
        ].forEach(v => fila.insertCell().textContent = v);

        const acciones = fila.insertCell();

        [
            ["Editar", "warning", () => editarProducto(p.id)],
            ["Eliminar", "danger", () => eliminarProducto(p.id)]
        ].forEach(([texto, color, accion]) => {

            const b = document.createElement("button");

            b.textContent = texto;
            b.className = "btn btn-" + color + " btn-sm m-1";
            b.onclick = accion;

            acciones.append(b);
        });
    });
}

// AGREGAR Y ACTUALIZAR PRODUCTOS
form.addEventListener("submit", async e => {

    e.preventDefault();

    const datos = {
        id: $("id").value,
        nombre: $("nombre").value.trim(),
        categoria: $("categoria").value.trim(),
        precio: Number($("precio").value),
        stock: Number($("stock").value)
    };

    try {

        const r = await peticion(
            datos.id ? "?id=" + encodeURIComponent(datos.id) : "",
            {
                method: datos.id ? "PUT" : "POST",
                data: datos
            }
        );

        Swal.fire("¡Listo!", r.mensaje, "success");

        limpiarFormulario();
        await cargarProductos();

    } catch (e) {
        error(e);
    }
});

// EDITAR PRODUCTOS
async function editarProducto(id) {

    try {

        const p = await peticion("?id=" + encodeURIComponent(id));

        ["id", "nombre", "categoria", "precio", "stock"]
            .forEach(k => $(k).value = p[k]);

        $("btnGuardar").textContent = "Actualizar producto";

        $("btnCancelar").classList.remove("d-none");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (e) {
        error(e);
    }
}

// ELIMINAR PRODUCTOS
async function eliminarProducto(id) {

    try {

        const c = await Swal.fire({
            title: "¿Eliminar producto?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar"
        });

        if (!c.isConfirmed) return;

        const r = await peticion(
            "?id=" + encodeURIComponent(id),
            { method: "DELETE" }
        );

        Swal.fire("¡Eliminado!", r.mensaje, "success");

        limpiarFormulario();
        await cargarProductos();

    } catch (e) {
        error(e);
    }
}

// LIMPIAR FORMULARIO
function limpiarFormulario() {

    form.reset();

    $("id").value = "";

    $("btnGuardar").textContent = "Guardar producto";

    $("btnCancelar").classList.add("d-none");
}

// EVENTOS
$("btnCancelar").addEventListener("click", limpiarFormulario);

$("filtro").addEventListener("change", mostrarProductos);

document.addEventListener("DOMContentLoaded", cargarProductos);