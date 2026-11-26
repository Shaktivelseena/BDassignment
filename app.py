import os
import json
import sqlite3
import secrets

from functools import wraps
from flask import Flask, request, jsonify, session
from flask_cors import CORS

# ----------------------------------
# APPLICATION CONFIGURATION
# ----------------------------------

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(ROOT, "boutique.db")

app = Flask(__name__)

app.secret_key = os.getenv(
    "SECRET_KEY",
    "change-this-secret-before-deployment"
)

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax"
)

CORS(
    app,
    supports_credentials=True,
    origins=os.getenv(
        "FRONTEND_ORIGIN",
        "http://localhost:5173"
    ).split(",")
)


# ----------------------------------
# DATABASE CONNECTION
# ----------------------------------

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


# ----------------------------------
# CREATE DATABASE TABLES
# ----------------------------------

def init_db():

    with db() as con:

        con.execute("""
        CREATE TABLE IF NOT EXISTS products (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            name TEXT NOT NULL,

            description TEXT DEFAULT '',

            price REAL NOT NULL CHECK(price >= 0),

            category TEXT NOT NULL,

            gender TEXT NOT NULL,

            image TEXT DEFAULT '',

            stock INTEGER DEFAULT 0 CHECK(stock >= 0),

            featured INTEGER DEFAULT 0,

            created_at TEXT DEFAULT CURRENT_TIMESTAMP

        )
        """)

        con.execute("""
        CREATE TABLE IF NOT EXISTS orders (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            customer_name TEXT NOT NULL,

            email TEXT NOT NULL,

            phone TEXT NOT NULL,

            address TEXT NOT NULL,

            items_json TEXT NOT NULL,

            total REAL NOT NULL,

            status TEXT DEFAULT 'Pending',

            created_at TEXT DEFAULT CURRENT_TIMESTAMP

        )
        """)

        count = con.execute(
            "SELECT COUNT(*) FROM products"
        ).fetchone()[0]

        if count == 0:

            products = [

                (
                    "Oxford Shirt",
                    "Premium cotton shirt.",
                    1499,
                    "Shirts",
                    "Men",
                    "https://images.unsplash.com/photo-1603252109303-2751441dd157?w=900",
                    18,
                    1
                ),

                (
                    "Midnight Blazer",
                    "Modern formal blazer.",
                    4299,
                    "Formals",
                    "Men",
                    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900",
                    8,
                    1
                ),

                (
                    "Essential T-Shirt",
                    "Comfortable everyday T-shirt.",
                    799,
                    "T-Shirts",
                    "Men",
                    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900",
                    30,
                    0
                ),

                (
                    "Linen Co-ord",
                    "Elegant women's outfit.",
                    2499,
                    "Co-ords",
                    "Women",
                    "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=900",
                    12,
                    1
                ),

                (
                    "Sunday Bloom Dress",
                    "Beautiful casual dress.",
                    2199,
                    "Dresses",
                    "Women",
                    "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=900",
                    10,
                    1
                ),

                (
                    "Classic Kurta",
                    "Traditional women's kurta.",
                    1699,
                    "Ethnic",
                    "Women",
                    "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900",
                    15,
                    0
                )

            ]

            con.executemany("""
            INSERT INTO products
            (name, description, price, category, gender, image, stock, featured)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, products)


# ----------------------------------
# ADMIN AUTHENTICATION
# ----------------------------------

def admin_required(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        if not session.get("is_admin"):

            return jsonify({
                "error": "Admin login required"
            }), 401

        return func(*args, **kwargs)

    return wrapper


# ----------------------------------
# HEALTH CHECK
# ----------------------------------

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "success",
        "message": "VELOURA API is running"
    })


# ----------------------------------
# READ PRODUCTS
# ----------------------------------

@app.route("/api/products", methods=["GET"])
def get_products():

    search = request.args.get("q", "").strip()
    gender = request.args.get("gender", "").strip()
    category = request.args.get("category", "").strip()

    sql = "SELECT * FROM products WHERE 1=1"
    params = []

    if search:

        sql += """
        AND (
            name LIKE ?
            OR description LIKE ?
            OR category LIKE ?
        )
        """

        params += [f"%{search}%"] * 3

    if gender and gender != "All":

        sql += " AND gender = ?"
        params.append(gender)

    if category and category != "All":

        sql += " AND category = ?"
        params.append(category)

    sql += " ORDER BY featured DESC, id DESC"

    with db() as con:

        products = con.execute(
            sql,
            params
        ).fetchall()

    return jsonify([dict(p) for p in products])


# ----------------------------------
# ADMIN LOGIN
# ----------------------------------

@app.route("/api/admin/login", methods=["POST"])
def admin_login():

    data = request.get_json(silent=True) or {}

    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD", "ChangeMe123!")

    if (
        secrets.compare_digest(
            str(data.get("username", "")),
            username
        )
        and
        secrets.compare_digest(
            str(data.get("password", "")),
            password
        )
    ):

        session["is_admin"] = True

        return jsonify({
            "message": "Login successful"
        })

    return jsonify({
        "error": "Invalid username or password"
    }), 401


@app.route("/api/admin/logout", methods=["POST"])
def admin_logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    })


@app.route("/api/admin/session", methods=["GET"])
def admin_session():

    return jsonify({
        "authenticated": bool(session.get("is_admin"))
    })


# ----------------------------------
# CREATE PRODUCT
# ----------------------------------

@app.route("/api/products", methods=["POST"])
@admin_required
def create_product():

    data = request.get_json(silent=True) or {}

    required = [
        "name",
        "price",
        "category",
        "gender"
    ]

    if any(not str(data.get(k, "")).strip() for k in required):

        return jsonify({
            "error": "Please fill all required fields"
        }), 400

    try:

        price = float(data["price"])
        stock = int(data.get("stock", 0))

        if price < 0 or stock < 0:
            raise ValueError

    except (ValueError, TypeError):

        return jsonify({
            "error": "Invalid price or stock"
        }), 400

    if data["gender"] not in ("Men", "Women", "Unisex"):

        return jsonify({
            "error": "Invalid gender"
        }), 400

    with db() as con:

        cursor = con.execute("""
        INSERT INTO products
        (name, description, price, category, gender, image, stock, featured)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (

            data["name"].strip(),
            data.get("description", "").strip(),
            price,
            data["category"].strip(),
            data["gender"],
            data.get("image", "").strip(),
            stock,
            int(bool(data.get("featured")))

        ))

        product = con.execute(
            "SELECT * FROM products WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone()

    return jsonify(dict(product)), 201


# ----------------------------------
# UPDATE PRODUCT
# ----------------------------------

@app.route("/api/products/<int:product_id>", methods=["PUT"])
@admin_required
def update_product(product_id):

    data = request.get_json(silent=True) or {}

    with db() as con:

        old = con.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

        if not old:

            return jsonify({
                "error": "Product not found"
            }), 404

        current = dict(old)

        allowed = [
            "name",
            "description",
            "price",
            "category",
            "gender",
            "image",
            "stock",
            "featured"
        ]

        for key in allowed:

            if key in data:
                current[key] = data[key]

        try:

            current["price"] = float(current["price"])
            current["stock"] = int(current["stock"])

            if current["price"] < 0 or current["stock"] < 0:
                raise ValueError

        except (ValueError, TypeError):

            return jsonify({
                "error": "Invalid price or stock"
            }), 400

        if current["gender"] not in ("Men", "Women", "Unisex"):

            return jsonify({
                "error": "Invalid gender"
            }), 400

        con.execute("""
        UPDATE products SET
        name = ?,
        description = ?,
        price = ?,
        category = ?,
        gender = ?,
        image = ?,
        stock = ?,
        featured = ?
        WHERE id = ?
        """, (

            str(current["name"]).strip(),
            str(current["description"]),
            current["price"],
            str(current["category"]).strip(),
            current["gender"],
            str(current["image"]),
            current["stock"],
            int(bool(current["featured"])),
            product_id

        ))

        updated = con.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

    return jsonify(dict(updated))


# ----------------------------------
# DELETE PRODUCT
# ----------------------------------

@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@admin_required
def delete_product(product_id):

    with db() as con:

        cursor = con.execute(
            "DELETE FROM products WHERE id = ?",
            (product_id,)
        )

        if cursor.rowcount == 0:

            return jsonify({
                "error": "Product not found"
            }), 404

    return jsonify({
        "message": "Product deleted successfully"
    })


# ----------------------------------
# CREATE ORDER / CHECKOUT
# ----------------------------------

@app.route("/api/orders", methods=["POST"])
def create_order():

    data = request.get_json(silent=True) or {}

    for key in (
        "customer_name",
        "email",
        "phone",
        "address",
        "items"
    ):

        if not data.get(key):

            return jsonify({
                "error": f"{key} is required"
            }), 400

    if not isinstance(data["items"], list) or not data["items"]:

        return jsonify({
            "error": "Cart is empty"
        }), 400

    total = 0
    clean_items = []

    with db() as con:

        for item in data["items"]:

            try:

                product_id = int(item["id"])
                quantity = int(item["quantity"])

            except (KeyError, ValueError, TypeError):

                return jsonify({
                    "error": "Invalid cart item"
                }), 400

            if quantity < 1:

                return jsonify({
                    "error": "Invalid quantity"
                }), 400

            product = con.execute("""
            SELECT id, name, price, stock
            FROM products
            WHERE id = ?
            """, (product_id,)).fetchone()

            if not product or product["stock"] < quantity:

                return jsonify({
                    "error": "Insufficient stock"
                }), 409

            total += product["price"] * quantity

            clean_items.append({
                "id": product_id,
                "name": product["name"],
                "price": product["price"],
                "quantity": quantity
            })

        for item in clean_items:

            con.execute("""
            UPDATE products
            SET stock = stock - ?
            WHERE id = ?
            """, (
                item["quantity"],
                item["id"]
            ))

        cursor = con.execute("""
        INSERT INTO orders
        (customer_name, email, phone, address, items_json, total)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (

            data["customer_name"].strip(),
            data["email"].strip(),
            data["phone"].strip(),
            data["address"].strip(),
            json.dumps(clean_items),
            total

        ))

    return jsonify({
        "message": "Order placed successfully",
        "order_id": cursor.lastrowid,
        "total": round(total, 2)
    }), 201


# ----------------------------------
# VIEW ALL ORDERS
# ----------------------------------

@app.route("/api/admin/orders", methods=["GET"])
@admin_required
def get_orders():

    with db() as con:

        orders = con.execute(
            "SELECT * FROM orders ORDER BY id DESC"
        ).fetchall()

    result = []

    for order in orders:

        item = dict(order)

        item["items"] = json.loads(
            item.pop("items_json")
        )

        result.append(item)

    return jsonify(result)


# ----------------------------------
# UPDATE ORDER STATUS
# ----------------------------------

@app.route(
    "/api/admin/orders/<int:order_id>",
    methods=["PATCH"]
)
@admin_required
def update_order(order_id):

    data = request.get_json(silent=True) or {}

    status = data.get("status")

    allowed_status = [
        "Pending",
        "Confirmed",
        "Shipped",
        "Delivered",
        "Cancelled"
    ]

    if status not in allowed_status:

        return jsonify({
            "error": "Invalid order status"
        }), 400

    with db() as con:

        cursor = con.execute("""
        UPDATE orders
        SET status = ?
        WHERE id = ?
        """, (status, order_id))

        if cursor.rowcount == 0:

            return jsonify({
                "error": "Order not found"
            }), 404

    return jsonify({
        "message": "Order status updated"
    })


# ----------------------------------
# INITIALIZE DATABASE
# ----------------------------------

init_db()


# ----------------------------------
# RUN SERVER
# ----------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
