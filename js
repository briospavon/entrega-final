/* ==========================================================================
   CONFIGURACIÓN
   ========================================================================== */
const API_URL = 'https://fakestoreapi.com/products?limit=8';

const CATEGORIAS = {
    'electronics': 'Electrónica',
    "men's clothing": 'Ropa de hombre',
    "women's clothing": 'Ropa de mujer',
    'jewelery': 'Joyería'
};

let carrito = [];
let temporizadorAviso;

/* ==========================================================================
   UTILIDADES
   ========================================================================== */
function formatearPrecio(numero) {
    return '$' + numero.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function escapar(texto) {
    const reemplazos = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(texto).replace(/[&<>"']/g, (c) => reemplazos[c]);
}

/* ==========================================================================
   CREAR LA INTERFAZ DEL CARRITO (sin tocar el HTML existente)
   ========================================================================== */
// Ícono del carrito que ya existe en el menú: lo envolvemos para poder clickearlo
const iconoCarrito = document.querySelector('.fa-cart-shopping');
const botonCarrito = document.createElement('span');
botonCarrito.className = 'cart-toggle';
botonCarrito.setAttribute('role', 'button');
botonCarrito.setAttribute('tabindex', '0');
botonCarrito.setAttribute('aria-label', 'Abrir carrito');
iconoCarrito.parentNode.insertBefore(botonCarrito, iconoCarrito);
botonCarrito.appendChild(iconoCarrito);

// Globito con la cantidad de productos
const contador = document.createElement('span');
contador.className = 'cart-badge';
botonCarrito.appendChild(contador);

// Fondo oscuro, panel lateral y aviso
const fondo = document.createElement('div');
fondo.className = 'cart-overlay';

const panel = document.createElement('aside');
panel.className = 'cart-panel';
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-label', 'Carrito de compras');
panel.innerHTML = `
    <div class="cart-header">
        <span class="cart-title">Tu carrito</span>
        <button type="button" class="cart-close" aria-label="Cerrar carrito">&times;</button>
    </div>
    <div class="cart-items"></div>
    <div class="cart-footer">
        <div class="cart-total">
            <span>Total</span>
            <strong class="cart-total-valor">$0,00</strong>
        </div>
        <button type="button" class="cart-vaciar">Vaciar carrito</button>
    </div>
`;

const aviso = document.createElement('div');
aviso.className = 'cart-toast';
aviso.setAttribute('role', 'status');

document.body.append(fondo, panel, aviso);

/* ==========================================================================
   ABRIR / CERRAR EL CARRITO
   ========================================================================== */
function abrirCarrito() {
    fondo.classList.add('open');
    panel.classList.add('open');
    document.body.classList.add('cart-open');
}

function cerrarCarrito() {
    fondo.classList.remove('open');
    panel.classList.remove('open');
    document.body.classList.remove('cart-open');
}

botonCarrito.addEventListener('click', abrirCarrito);
botonCarrito.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirCarrito();
    }
});
fondo.addEventListener('click', cerrarCarrito);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarCarrito();
});

/* ==========================================================================
   MOSTRAR EL CARRITO
   ========================================================================== */
function renderCarrito() {
    const lista = panel.querySelector('.cart-items');

    if (carrito.length === 0) {
        lista.innerHTML = '<p class="cart-empty">Tu carrito está vacío</p>';
    } else {
        lista.innerHTML = carrito.map((p) => `
            <div class="cart-item">
                <img src="${escapar(p.imagen)}" alt="${escapar(p.nombre)}">
                <div class="cart-item-info">
                    <p class="cart-item-nombre">${escapar(p.nombre)}</p>
                    <p class="cart-item-precio">${formatearPrecio(p.precio)}</p>
                    <div class="cart-item-cantidad">
                        <button type="button" data-accion="restar" data-id="${escapar(p.id)}" aria-label="Quitar una unidad">&minus;</button>
                        <span>${p.cantidad}</span>
                        <button type="button" data-accion="sumar" data-id="${escapar(p.id)}" aria-label="Agregar una unidad">+</button>
                    </div>
                </div>
                <button type="button" class="cart-item-quitar" data-accion="quitar" data-id="${escapar(p.id)}" aria-label="Eliminar producto">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    const unidades = carrito.reduce((suma, p) => suma + p.cantidad, 0);
    const total = carrito.reduce((suma, p) => suma + p.precio * p.cantidad, 0);

    panel.querySelector('.cart-total-valor').textContent = formatearPrecio(total);
    panel.querySelector('.cart-vaciar').disabled = carrito.length === 0;
    contador.textContent = unidades;
    contador.classList.toggle('visible', unidades > 0);
}

function mostrarAviso(mensaje) {
    aviso.textContent = mensaje;
    aviso.classList.add('show');
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(() => aviso.classList.remove('show'), 2000);
}

/* ==========================================================================
   AGREGAR PRODUCTOS
   ========================================================================== */
function leerProducto(item) {
    const nombre = item.querySelector('h5').textContent.trim();
    const textoPrecio = item.querySelector('h4').textContent
        .replace('$', '')
        .replace(/\./g, '')
        .replace(',', '.');

    return {
        id: item.dataset.id || nombre,
        nombre: nombre,
        precio: item.dataset.precio ? Number(item.dataset.precio) : parseFloat(textoPrecio),
        imagen: item.querySelector('img').getAttribute('src')
    };
}

function agregarAlCarrito(producto) {
    const existente = carrito.find((p) => p.id === producto.id);

    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({ ...producto, cantidad: 1 });
    }

    renderCarrito();

    // Animación del contador
    contador.classList.remove('bump');
    void contador.offsetWidth;
    contador.classList.add('bump');

    mostrarAviso('Producto agregado al carrito ✓');
}

// Un solo "escuchador" para todos los botones "Agregar" (sirve también para los productos de la API)
document.addEventListener('click', (e) => {
    const boton = e.target.closest('.carrito');
    if (!boton) return;

    e.preventDefault();

    const item = boton.closest('.producto-item');
    if (!item) return;

    agregarAlCarrito(leerProducto(item));

    // Feedback en el botón
    boton.textContent = '¡Agregado!';
    boton.classList.add('agregado');
    clearTimeout(boton.temporizador);
    boton.temporizador = setTimeout(() => {
        boton.textContent = 'Agregar';
        boton.classList.remove('agregado');
    }, 1200);
});

/* ==========================================================================
   BOTONES DENTRO DEL CARRITO (sumar, restar, quitar, vaciar)
   ========================================================================== */
panel.addEventListener('click', (e) => {
    if (e.target.closest('.cart-close')) {
        cerrarCarrito();
        return;
    }

    if (e.target.closest('.cart-vaciar')) {
        carrito = [];
        renderCarrito();
        return;
    }

    const boton = e.target.closest('[data-accion]');
    if (!boton) return;

    const producto = carrito.find((p) => p.id === boton.dataset.id);
    if (!producto) return;

    const accion = boton.dataset.accion;

    if (accion === 'sumar') {
        producto.cantidad++;
    } else if (accion === 'restar') {
        producto.cantidad--;
        if (producto.cantidad <= 0) carrito = carrito.filter((p) => p !== producto);
    } else if (accion === 'quitar') {
        carrito = carrito.filter((p) => p !== producto);
    }

    renderCarrito();
});

/* ==========================================================================
   FAKE STORE API
   ========================================================================== */
function crearTarjeta(p) {
    return `
    <div class="producto-item es-api" data-id="${escapar(p.id)}" data-precio="${Number(p.price)}">
        <img src="${escapar(p.image)}" alt="${escapar(p.title)}" class="producto-descripcion producto-api">
        <div class="producto">
            <span>${escapar(CATEGORIAS[p.category] || p.category)}</span>
            <h5>${escapar(p.title)}</h5>
            <h4>${formatearPrecio(Number(p.price))}</h4>
            <a href="#" class="carrito">Agregar</a>
        </div>
    </div>`;
}

async function cargarProductos() {
    const contenedor = document.querySelector('.productos-container');

    try {
        const respuesta = await fetch(API_URL);
        if (!respuesta.ok) throw new Error('Error ' + respuesta.status);

        const productos = await respuesta.json();
        if (!Array.isArray(productos) || productos.length === 0) throw new Error('Sin productos');

        contenedor.innerHTML = productos.map(crearTarjeta).join('');
    } catch (error) {
        // Si la API falla, quedan los productos que ya están escritos en el HTML
        console.error('No se pudieron cargar los productos de la Fake Store API:', error);
    }
}

/* ==========================================================================
   INICIO
   ========================================================================== */
renderCarrito();
cargarProductos();
