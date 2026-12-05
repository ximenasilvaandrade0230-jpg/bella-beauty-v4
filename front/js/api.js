// Autenticación anónima
let sesion;

try {
    sesion = JSON.parse(localStorage.getItem("bella-v4-session"));
} catch {}

async function autenticar() {

    if (sesion && sesion.expira > Date.now()) {
        return sesion;
    }

    if (!FIREBASE_API_KEY || FIREBASE_API_KEY.startsWith('PEGA_')) {
        throw new Error('Configura firebase.js primero.');
    }

    if (sesion?.refresh) {

        const r = await fetch(
            'https://securetoken.googleapis.com/v1/token?key=' +
            encodeURIComponent(FIREBASE_API_KEY),
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: sesion.refresh
                })
            }
        );

        const d = await r.json();

        if (!r.ok) {
            throw new Error(d.error?.message || 'No se pudo renovar la sesión');
        }

        sesion = {
            token: d.id_token,
            uid: d.user_id,
            refresh: d.refresh_token,
            expira: Date.now() + Number(d.expires_in) * 1000 - 60000
        };

        localStorage.setItem(
            'bella-v4-session',
            JSON.stringify(sesion)
        );

        return sesion;
    }

    const r = await fetch(
        'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' +
        encodeURIComponent(FIREBASE_API_KEY),
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                returnSecureToken: true
            })
        }
    );

    const d = await r.json();

    if (!r.ok) {
        throw new Error(d.error?.message || 'Error de autenticación');
    }

    sesion = {
        token: d.idToken,
        uid: d.localId,
        refresh: d.refreshToken,
        expira: Date.now() + Number(d.expiresIn) * 1000 - 60000
    };

    localStorage.setItem(
        "bella-v4-session",
        JSON.stringify(sesion)
    );

    return sesion;
}

// INVENTARIO COMPARTIDO
async function peticion(ruta = '', opciones = {}) {

    if (!DATABASE_URL.startsWith('https://')) {
        throw new Error('Configura la URL de Realtime Database en firebase.js.');
    }

    const s = await autenticar();

    const id = new URLSearchParams(ruta).get('id');

    const metodo = opciones.method || 'GET';

    const url = DATABASE_URL.replace(/\/$/, '') +
        '/inventarioCompartido/productos' +
        (id ? '/' + encodeURIComponent(id) : '') +
        '.json?auth=' + encodeURIComponent(s.token);

    const config = {
        method: metodo
    };

    if (opciones.data) {

        const { nombre, categoria, precio, stock } = opciones.data;

        if (
            !nombre ||
            !categoria ||
            !Number.isFinite(precio) ||
            precio < 0 ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            throw new Error('Revisa los datos del producto.');
        }

        config.headers = {
            'Content-Type': 'application/json'
        };

        config.body = JSON.stringify({
            nombre,
            categoria,
            precio,
            stock
        });
    }

    const respuesta = await fetch(url, config);

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(datos?.error || 'Error de Firebase');
    }

    if (metodo === 'GET') {

        if (id) {

            if (!datos) {
                throw new Error('Producto no encontrado');
            }

            return { ...datos, id };
        }

        return Object.entries(datos || {}).map(
            ([id, p]) => ({ ...p, id })
        );
    }

    return {
        mensaje: 'Operación realizada correctamente'
    };
}