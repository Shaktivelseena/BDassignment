import './style.css';

// ----------------------------------
// API CONFIGURATION
// ----------------------------------

const API_BASE = (
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5000'
).replace(/\/$/, '');

const API = `${API_BASE}/api`;

const app = document.querySelector('#app');

let products = [];

let cart = JSON.parse(
    localStorage.getItem('veloura-cart') || '[]'
);

let gender = 'All';
let category = 'All';
let search = '';

let admin = false;
let editing = null;


// ----------------------------------
// HELPER FUNCTIONS
// ----------------------------------

const money = amount =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    }).format(amount);


const esc = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));


async function api(path, options = {}) {

    const response = await fetch(API + path, {

        credentials: 'include',

        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },

        ...options

    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        throw new Error(
            data.error || 'Something went wrong'
        );

    }

    return data;
}


function toast(message) {

    const element = document.querySelector('#toast');

    if (!element) return;

    element.textContent = message;

    element.classList.add('show');

    setTimeout(() => {
        element.classList.remove('show');
    }, 2600);

}


function saveCart() {

    localStorage.setItem(
        'veloura-cart',
        JSON.stringify(cart)
    );

    renderCartCount();

}


function renderCartCount() {

    const element = document.querySelector('#cart-count');

    if (element) {

        element.textContent = cart.reduce(
            (total, item) => total + item.quantity,
            0
        );

    }

}


// ----------------------------------
// WEBSITE LAYOUT
// ----------------------------------

function shell() {

    app.innerHTML = `

    <div class="announcement">
        COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹2,999
        <span>·</span>
        NEW SEASON, NEW STORIES
    </div>

    <header class="header">

        <a class="brand" href="#">
            <span class="brand-mark">V.</span>

            <span>
                VELOURA
                <small>THE MODERN BOUTIQUE</small>
            </span>
        </a>

        <nav>
            <a href="#shop" data-gender="All">Shop all</a>
            <a href="#shop" data-gender="Women">Women</a>
            <a href="#shop" data-gender="Men">Men</a>
            <a href="#story">Our story</a>
        </nav>

        <div class="head-actions">

            <button class="text-btn" id="admin-open">
                ADMIN
            </button>

            <button class="bag-btn" id="cart-open">
                BAG <span id="cart-count">0</span>
            </button>

        </div>

    </header>


    <main>

        <section class="hero">

            <div class="hero-copy">

                <p class="eyebrow">
                    THE NEW SEASON EDIT · 2026
                </p>

                <h1>
                    Style that feels<br>
                    <i>like you.</i>
                </h1>

                <p class="hero-sub">
                    Thoughtful pieces. Beautiful details.
                    A wardrobe that moves with you.
                </p>

                <a class="dark-btn" href="#shop">
                    EXPLORE THE COLLECTION ↗
                </a>

                <div class="hero-note">
                    DESIGNED FOR EVERYDAY EXPRESSION
                </div>

            </div>

            <div class="hero-image">

                <div class="hero-tag">
                    THE ART OF<br>
                    <i>EVERYDAY</i>
                </div>

            </div>

            <div class="hero-index">
                01 — 03
            </div>

        </section>


        <section class="intro-strip">

            <span>MADE TO BE WORN</span>
            <b>✳</b>

            <span>MADE TO BE YOURS</span>
            <b>✳</b>

            <span>MADE TO LAST</span>

        </section>


        <section class="shop-section" id="shop">

            <div class="section-top">

                <div>
                    <p class="eyebrow">CURATED FOR YOU</p>
                    <h2>The collection<span>.</span></h2>
                </div>

                <p class="section-desc">
                    Pieces worth reaching for, season after season.
                </p>

            </div>


            <div class="filters">

                <div class="gender-tabs">

                    <button class="active" data-gender="All">
                        All pieces
                    </button>

                    <button data-gender="Women">
                        Women
                    </button>

                    <button data-gender="Men">
                        Men
                    </button>

                    <button data-gender="Unisex">
                        Unisex
                    </button>

                </div>


                <div class="filter-right">

                    <input
                        id="search"
                        placeholder="Search the collection..."
                    >

                    <select id="category">
                        <option>All</option>
                    </select>

                </div>

            </div>


            <div class="product-grid" id="products">

                <div class="loading">
                    Curating your collection...
                </div>

            </div>

        </section>


        <section class="story" id="story">

            <div class="story-image"></div>

            <div class="story-copy">

                <p class="eyebrow">A LITTLE ABOUT US</p>

                <h2>
                    Less, but<br>
                    <i>better.</i>
                </h2>

                <p>
                    Veloura is built around a simple idea:
                    getting dressed should feel effortless.
                    We bring together timeless silhouettes,
                    considered details and everyday comfort.
                </p>

                <a href="#shop" class="under-link">
                    FIND YOUR EVERYDAY PIECE ↗
                </a>

            </div>

        </section>


        <section class="newsletter">

            <p class="eyebrow">A NOTE FROM VELOURA</p>

            <h2>Good things, occasionally.</h2>

            <p>
                New arrivals, thoughtful edits and inspiration.
            </p>

            <form id="newsletter">

                <input
                    type="email"
                    placeholder="Your email address"
                    required
                >

                <button>JOIN US ↗</button>

            </form>

        </section>

    </main>


    <footer>

        <a class="brand footer-brand" href="#">

            <span class="brand-mark">V.</span>

            <span>
                VELOURA
                <small>THE MODERN BOUTIQUE</small>
            </span>

        </a>

        <span>
            © 2026 VELOURA. DRESS LIKE YOURSELF.
        </span>

        <button id="footer-admin">
            ADMIN ACCESS
        </button>

    </footer>


    <div id="drawer-backdrop" class="backdrop"></div>


    <aside id="cart-drawer" class="drawer">

        <div class="drawer-head">

            <h3>
                Your bag
                <span id="drawer-count"></span>
            </h3>

            <button class="close" id="cart-close">
                ×
            </button>

        </div>

        <div id="cart-items"></div>

        <div id="cart-bottom"></div>

    </aside>


    <div id="admin-modal" class="modal-wrap">

        <div class="modal">

            <button class="close modal-close">
                ×
            </button>

            <div id="admin-content"></div>

        </div>

    </div>


    <div id="toast" class="toast"></div>

    `;


    // Navigation filters

    document.querySelectorAll('[data-gender]').forEach(button => {

        button.addEventListener('click', event => {

            gender = event.currentTarget.dataset.gender;

            document.querySelectorAll('.gender-tabs button')
                .forEach(item => {
                    item.classList.toggle(
                        'active',
                        item.dataset.gender === gender
                    );
                });

            loadProducts();

        });

    });


    document.querySelector('#search').addEventListener(
        'input',
        event => {

            search = event.target.value;

            loadProducts();

        }
    );


    document.querySelector('#category').addEventListener(
        'change',
        event => {

            category = event.target.value;

            loadProducts();

        }
    );


    // Cart buttons

    document.querySelector('#cart-open').onclick = openCart;

    document.querySelector('#cart-close').onclick = closeCart;

    document.querySelector('#drawer-backdrop').onclick = closeCart;


    // Admin buttons

    document.querySelector('#admin-open').onclick = openAdmin;

    document.querySelector('#footer-admin').onclick = openAdmin;

    document.querySelector('.modal-close').onclick = closeAdmin;


    // Newsletter demo

    document.querySelector('#newsletter').onsubmit = event => {

        event.preventDefault();

        toast('Thanks for joining Veloura!');

        event.target.reset();

    };


    renderCartCount();

}


// ----------------------------------
// LOAD PRODUCTS FROM PYTHON API
// ----------------------------------

async function loadProducts() {

    try {

        const params = new URLSearchParams({
            q: search,
            gender,
            category
        });

        products = await api('/products?' + params);

        const categories = [
            ...new Set(products.map(product => product.category))
        ].sort();

        const select = document.querySelector('#category');

        select.innerHTML =
            '<option value="All">All categories</option>' +

            categories.map(categoryName => `
                <option ${categoryName === category ? 'selected' : ''}>
                    ${esc(categoryName)}
                </option>
            `).join('');


        document.querySelector('#products').innerHTML = products.length

            ? products.map(product => `

                <article class="product-card">

                    <div class="product-photo">

                        <img
                            src="${esc(product.image)}"
                            alt="${esc(product.name)}"
                            loading="lazy"
                            onerror="this.src='https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900'"
                        >

                        ${product.featured
                            ? '<span class="product-badge">EDITOR’S PICK</span>'
                            : ''
                        }

                        <button
                            class="quick-add"
                            data-add="${product.id}"
                            ${product.stock < 1 ? 'disabled' : ''}
                        >
                            ${product.stock < 1 ? 'SOLD OUT' : 'ADD TO BAG +'}
                        </button>

                    </div>

                    <div class="product-meta">

                        <div>

                            <p>
                                ${esc(product.category)}
                                ·
                                ${esc(product.gender)}
                            </p>

                            <h3>${esc(product.name)}</h3>

                        </div>

                        <strong>
                            ${money(product.price)}
                        </strong>

                    </div>

                    <p class="stock-note">
                        ${product.stock > 0
                            ? `${product.stock} available`
                            : 'Currently unavailable'
                        }
                    </p>

                </article>

            `).join('')

            : '<div class="empty-state">No products found.</div>';


        document.querySelectorAll('[data-add]').forEach(button => {

            button.onclick = () => {

                addToCart(Number(button.dataset.add));

            };

        });


    } catch (error) {

        document.querySelector('#products').innerHTML = `

            <div class="empty-state">

                Could not connect to the boutique service.

                <small>
                    ${esc(error.message)}
                    — Make sure the Python API is running.
                </small>

            </div>

        `;

    }

}


// ----------------------------------
// SHOPPING CART
// ----------------------------------

function addToCart(id) {

    const product = products.find(item => item.id === id);

    if (!product) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {

        existing.quantity++;

    } else {

        cart.push({
            id,
            quantity: 1
        });

    }

    saveCart();

    toast(`${product.name} added to your bag.`);

}


function openCart() {

    document.querySelector('#cart-drawer')
        .classList.add('open');

    document.querySelector('#drawer-backdrop')
        .classList.add('show');

    drawCart();

}


function closeCart() {

    document.querySelector('#cart-drawer')
        .classList.remove('open');

    document.querySelector('#drawer-backdrop')
        .classList.remove('show');

}


function drawCart() {

    const items = cart.map(item => ({

        ...item,

        product: products.find(
            product => product.id === item.id
        )

    })).filter(item => item.product);


    document.querySelector('#drawer-count').textContent =
        `(${items.reduce((total, item) => total + item.quantity, 0)})`;


    document.querySelector('#cart-items').innerHTML = items.length

        ? items.map(item => `

            <div class="cart-line">

                <img src="${esc(item.product.image)}">

                <div>

                    <h4>${esc(item.product.name)}</h4>

                    <p>${money(item.product.price)}</p>

                    <div class="qty">

                        <button
                            data-qty="${item.id}"
                            data-delta="-1"
                        >
                            −
                        </button>

                        <span>${item.quantity}</span>

                        <button
                            data-qty="${item.id}"
                            data-delta="1"
                        >
                            +
                        </button>

                        <button
                            class="remove"
                            data-remove="${item.id}"
                        >
                            Remove
                        </button>

                    </div>

                </div>

                <b>
                    ${money(item.product.price * item.quantity)}
                </b>

            </div>

        `).join('')

        : '<div class="empty-state">Your bag is empty.</div>';


    const total = items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
    );


    document.querySelector('#cart-bottom').innerHTML = items.length

        ? `

            <div class="cart-total">

                <span>Subtotal</span>

                <b>${money(total)}</b>

            </div>

            <button class="dark-btn full" id="checkout">
                CONTINUE TO CHECKOUT ↗
            </button>

        `

        : '';


    document.querySelectorAll('[data-qty]').forEach(button => {

        button.onclick = () => {

            const item = cart.find(
                product => product.id === Number(button.dataset.qty)
            );

            item.quantity += Number(button.dataset.delta);

            if (item.quantity <= 0) {

                cart = cart.filter(
                    product => product.id !== item.id
                );

            }

            saveCart();

            drawCart();

        };

    });


    document.querySelectorAll('[data-remove]').forEach(button => {

        button.onclick = () => {

            cart = cart.filter(
                item => item.id !== Number(button.dataset.remove)
            );

            saveCart();

            drawCart();

        };

    });


    const checkout = document.querySelector('#checkout');

    if (checkout) {

        checkout.onclick = checkoutForm;

    }

}


// ----------------------------------
// CHECKOUT
// ----------------------------------

function checkoutForm() {

    document.querySelector('#cart-items').innerHTML = `

        <form id="checkout-form" class="checkout-form">

            <h3>Delivery details</h3>

            <input
                name="customer_name"
                placeholder="Full name"
                required
            >

            <input
                name="email"
                type="email"
                placeholder="Email address"
                required
            >

            <input
                name="phone"
                placeholder="Phone number"
                required
            >

            <textarea
                name="address"
                placeholder="Full delivery address"
                required
            ></textarea>

            <button class="dark-btn full">
                PLACE ORDER ↗
            </button>

            <p class="tiny-note">
                Demo checkout — no payment is collected.
            </p>

        </form>

    `;


    document.querySelector('#checkout-form').onsubmit = async event => {

        event.preventDefault();

        const form = Object.fromEntries(
            new FormData(event.target)
        );

        form.items = cart;

        try {

            const result = await api('/orders', {

                method: 'POST',

                body: JSON.stringify(form)

            });

            cart = [];

            saveCart();

            document.querySelector('#cart-items').innerHTML = `

                <div class="success-box">

                    <h3>Order received!</h3>

                    <p>
                        Your order number is
                        <b>#${result.order_id}</b>.
                    </p>

                    <p>Thank you for choosing Veloura.</p>

                </div>

            `;

            document.querySelector('#cart-bottom').innerHTML = '';

            loadProducts();

        } catch (error) {

            toast(error.message);

        }

    };

}


// ----------------------------------
// ADMIN DASHBOARD
// ----------------------------------

function openAdmin() {

    document.querySelector('#admin-modal')
        .classList.add('show');

    renderAdmin();

}


function closeAdmin() {

    document.querySelector('#admin-modal')
        .classList.remove('show');

}


async function renderAdmin() {

    const box = document.querySelector('#admin-content');

    try {

        const result = await api('/admin/session');

        admin = result.authenticated;

    } catch {

        admin = false;

    }


    if (!admin) {

        box.innerHTML = `

            <p class="eyebrow">VELOURA CONTROL ROOM</p>

            <h2>Admin sign in</h2>

            <p>Manage products and customer orders.</p>

            <form id="login-form" class="admin-form">

                <input
                    name="username"
                    placeholder="Username"
                    required
                >

                <input
                    name="password"
                    type="password"
                    placeholder="Password"
                    required
                >

                <button class="dark-btn full">
                    SIGN IN ↗
                </button>

            </form>

            <p class="tiny-note">
                Demo: admin / ChangeMe123!
            </p>

        `;


        document.querySelector('#login-form').onsubmit = async event => {

            event.preventDefault();

            try {

                await api('/admin/login', {

                    method: 'POST',

                    body: JSON.stringify(
                        Object.fromEntries(
                            new FormData(event.target)
                        )
                    )

                });

                admin = true;

                renderAdmin();

            } catch (error) {

                toast(error.message);

            }

        };

        return;

    }


    box.innerHTML = `

        <div class="admin-heading">

            <div>

                <p class="eyebrow">VELOURA CONTROL ROOM</p>

                <h2>Store manager</h2>

            </div>

            <button id="logout" class="text-btn">
                SIGN OUT
            </button>

        </div>


        <div class="admin-tabs">

            <button class="active" data-tab="products">
                Products
            </button>

            <button data-tab="orders">
                Orders
            </button>

        </div>


        <div id="admin-panel"></div>

    `;


    document.querySelector('#logout').onclick = async () => {

        await api('/admin/logout', {
            method: 'POST'
        });

        admin = false;

        renderAdmin();

    };


    document.querySelectorAll('[data-tab]').forEach(button => {

        button.onclick = () => {

            document.querySelectorAll('[data-tab]').forEach(item => {

                item.classList.toggle(
                    'active',
                    item === button
                );

            });

            if (button.dataset.tab === 'products') {

                adminProducts();

            } else {

                adminOrders();

            }

        };

    });


    adminProducts();

}


// ----------------------------------
// ADMIN PRODUCT MANAGEMENT
// CRUD OPERATIONS
// ----------------------------------

async function adminProducts() {

    const panel = document.querySelector('#admin-panel');

    try {

        const list = await api('/products');

        panel.innerHTML = `

            <div class="admin-list-head">

                <h3>
                    Inventory
                    <span>${list.length} products</span>
                </h3>

                <button class="dark-btn" id="new-product">
                    + ADD PRODUCT
                </button>

            </div>


            <div class="admin-table">

                ${list.map(product => `

                    <div class="admin-row">

                        <img src="${esc(product.image)}">

                        <div>

                            <b>${esc(product.name)}</b>

                            <small>
                                ${esc(product.gender)}
                                ·
                                ${esc(product.category)}
                                ·
                                Stock ${product.stock}
                            </small>

                        </div>

                        <strong>${money(product.price)}</strong>

                        <button data-edit="${product.id}">
                            EDIT
                        </button>

                        <button
                            class="danger"
                            data-delete="${product.id}"
                        >
                            DELETE
                        </button>

                    </div>

                `).join('')}

            </div>


            <div id="product-editor"></div>

        `;


        document.querySelector('#new-product').onclick = () => {

            productEditor();

        };


        document.querySelectorAll('[data-edit]').forEach(button => {

            button.onclick = () => {

                const product = list.find(
                    item => item.id === Number(button.dataset.edit)
                );

                productEditor(product);

            };

        });


        document.querySelectorAll('[data-delete]').forEach(button => {

            button.onclick = async () => {

                if (!confirm('Delete this product?')) return;

                try {

                    await api('/products/' + button.dataset.delete, {
                        method: 'DELETE'
                    });

                    toast('Product deleted');

                    adminProducts();

                    loadProducts();

                } catch (error) {

                    toast(error.message);

                }

            };

        });

    } catch (error) {

        panel.innerHTML = `<p>${esc(error.message)}</p>`;

    }

}


// ----------------------------------
// ADD / EDIT PRODUCT FORM
// ----------------------------------

function productEditor(product = null) {

    const holder = document.querySelector('#product-editor');

    editing = product?.id || null;


    holder.innerHTML = `

        <form id="product-form" class="product-editor">

            <h3>
                ${product ? 'Edit product' : 'Add new product'}
            </h3>


            <div class="form-grid">

                <input
                    name="name"
                    placeholder="Product name"
                    value="${esc(product?.name || '')}"
                    required
                >

                <input
                    name="price"
                    type="number"
                    min="0"
                    placeholder="Price"
                    value="${product?.price ?? ''}"
                    required
                >

                <input
                    name="category"
                    placeholder="Category"
                    value="${esc(product?.category || '')}"
                    required
                >

                <select name="gender">

                    <option ${product?.gender === 'Women' ? 'selected' : ''}>
                        Women
                    </option>

                    <option ${product?.gender === 'Men' ? 'selected' : ''}>
                        Men
                    </option>

                    <option ${product?.gender === 'Unisex' ? 'selected' : ''}>
                        Unisex
                    </option>

                </select>


                <input
                    name="stock"
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value="${product?.stock ?? 0}"
                >


                <input
                    name="image"
                    placeholder="Image URL"
                    value="${esc(product?.image || '')}"
                >

            </div>


            <textarea
                name="description"
                placeholder="Product description"
            >${esc(product?.description || '')}</textarea>


            <label class="check-label">

                <input
                    name="featured"
                    type="checkbox"
                    ${product?.featured ? 'checked' : ''}
                >

                Feature this product

            </label>


            <div class="editor-actions">

                <button class="dark-btn">
                    ${product ? 'SAVE CHANGES' : 'CREATE PRODUCT'}
                </button>

                <button
                    type="button"
                    id="cancel-editor"
                    class="text-btn"
                >
                    CANCEL
                </button>

            </div>

        </form>

    `;


    document.querySelector('#cancel-editor').onclick = () => {

        holder.innerHTML = '';

    };


    document.querySelector('#product-form').onsubmit = async event => {

        event.preventDefault();

        const formData = new FormData(event.target);

        const data = Object.fromEntries(formData);

        data.featured = formData.has('featured');


        try {

            await api(
                '/products' + (editing ? '/' + editing : ''),
                {

                    method: editing ? 'PUT' : 'POST',

                    body: JSON.stringify(data)

                }
            );


            toast(
                editing
                    ? 'Product updated'
                    : 'Product created'
            );


            holder.innerHTML = '';

            adminProducts();

            loadProducts();


        } catch (error) {

            toast(error.message);

        }

    };

}


// ----------------------------------
// ADMIN ORDER MANAGEMENT
// ----------------------------------

async function adminOrders() {

    const panel = document.querySelector('#admin-panel');

    try {

        const orders = await api('/admin/orders');


        panel.innerHTML = orders.length

            ? `

                <div class="orders-list">

                    ${orders.map(order => `

                        <article class="order-card">

                            <div class="order-top">

                                <b>ORDER #${order.id}</b>

                                <strong>${money(order.total)}</strong>

                            </div>


                            <p>
                                ${esc(order.customer_name)}
                                ·
                                ${esc(order.email)}
                                ·
                                ${esc(order.phone)}
                            </p>


                            <p>${esc(order.address)}</p>


                            <div class="order-items">

                                ${order.items.map(item => `
                                    ${esc(item.name)} × ${item.quantity}
                                `).join(' · ')}

                            </div>


                            <div class="order-status">

                                <label>Status</label>

                                <select data-status="${order.id}">

                                    ${[
                                        'Pending',
                                        'Confirmed',
                                        'Shipped',
                                        'Delivered',
                                        'Cancelled'
                                    ].map(status => `

                                        <option
                                            ${order.status === status ? 'selected' : ''}
                                        >
                                            ${status}
                                        </option>

                                    `).join('')}

                                </select>

                            </div>

                        </article>

                    `).join('')}

                </div>

            `

            : '<div class="empty-state">No orders yet.</div>';


        document.querySelectorAll('[data-status]').forEach(select => {

            select.onchange = async () => {

                try {

                    await api(
                        '/admin/orders/' + select.dataset.status,
                        {

                            method: 'PATCH',

                            body: JSON.stringify({
                                status: select.value
                            })

                        }
                    );

                    toast('Order status updated');

                } catch (error) {

                    toast(error.message);

                }

            };

        });

    } catch (error) {

        panel.innerHTML = `<p>${esc(error.message)}</p>`;

    }

}


// ----------------------------------
// START APPLICATION
// ----------------------------------

shell();

loadProducts();
