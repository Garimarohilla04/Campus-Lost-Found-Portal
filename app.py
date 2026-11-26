
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import sqlite3
from pathlib import Path
from werkzeug.utils import secure_filename
import os
import uuid

# -----------------------------
# 1. Project folder paths
# -----------------------------

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
DB_PATH = BASE_DIR / "lost_found.db"
UPLOAD_FOLDER = BASE_DIR / "uploads"

UPLOAD_FOLDER.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

# -----------------------------
# 2. Flask application
# -----------------------------

app = Flask(
    __name__,
    static_folder=str(STATIC_DIR),
    static_url_path=""
)

app.config['UPLOAD_FOLDER'] = str(UPLOAD_FOLDER)
CORS(app)
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5 MB

# -----------------------------
# 3. Image file validation
# -----------------------------

def allowed_file(filename):
    return (
        '.' in filename
        and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS
    )

# -----------------------------
# 4. Database connection
# -----------------------------

def connect_db():
    return sqlite3.connect(DB_PATH)

# -----------------------------
# 5. Create database table
# -----------------------------

def create_table():

    con = connect_db()

    con.execute("""
        CREATE TABLE IF NOT EXISTS items (

            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            location TEXT NOT NULL,
            date TEXT NOT NULL,
            description TEXT,
            reporter TEXT NOT NULL,
            contact TEXT NOT NULL,
            email TEXT NOT NULL,
            status TEXT DEFAULT 'active',
            image TEXT

        )
    """)

    # Add image column if an older database already exists
    columns = [
        row[1] for row in con.execute(
            "PRAGMA table_info(items)"
        ).fetchall()
    ]

    if "image" not in columns:
        con.execute("ALTER TABLE items ADD COLUMN image TEXT")

    con.commit()
    con.close()

    print("Database table created successfully!")

# -----------------------------
# 6. Open website
# -----------------------------

@app.route("/")
def home():

    return send_from_directory(
        str(STATIC_DIR),
        "index.html"
    )

# -----------------------------
# 7. Display uploaded images
# -----------------------------

@app.route("/uploads/<filename>")
def uploaded_file(filename):

    return send_from_directory(
        app.config['UPLOAD_FOLDER'],
        filename
    )

# -----------------------------
# 8. Get all items
# -----------------------------

@app.route("/api/items", methods=["GET"])
def get_items():

    con = connect_db()
    con.row_factory = sqlite3.Row

    items = con.execute(
        "SELECT * FROM items ORDER BY id DESC"
    ).fetchall()

    con.close()

    return jsonify([
        dict(item) for item in items
    ])

# -----------------------------
# 9. Add new item with image
# -----------------------------

@app.route("/api/items", methods=["POST"])
def add_item():

    data = request.form

    required_fields = [
        "type",
        "name",
        "category",
        "location",
        "date",
        "description",
        "reporter",
        "contact",
        "email"
    ]

    missing_fields = [
        field for field in required_fields
        if not data.get(field)
    ]

    if missing_fields:
        return jsonify({
            "error": "Missing required fields",
            "fields": missing_fields
        }), 400

    image = request.files.get("image")
    image_filename = None

    if image and image.filename:

        if not allowed_file(image.filename):
            return jsonify({
                "error": "Only PNG, JPG, JPEG and GIF images are allowed"
            }), 400

        filename = secure_filename(image.filename)

        # Generate a unique filename
        
        extension = filename.rsplit('.', 1)[1].lower()
        image_filename = f"{uuid.uuid4().hex}.{extension}"

        image.save(
            os.path.join(
                app.config['UPLOAD_FOLDER'],
                image_filename
            )
        )

    con = connect_db()

    con.execute("""
        INSERT INTO items (
            type, name, category, location,
            date, description, reporter,
            contact, email, image
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["type"],
        data["name"],
        data["category"],
        data["location"],
        data["date"],
        data["description"],
        data["reporter"],
        data["contact"],
        data["email"],
        image_filename
    ))

    con.commit()
    con.close()

    return jsonify({
        "message": "Item added successfully!",
        "image": image_filename
    }), 201

# -----------------------------
# 10. Update item status
# -----------------------------

@app.route("/api/items/<int:item_id>", methods=["PATCH"])
def update_item(item_id):

    data = request.get_json(silent=True) or {}

    status = data.get("status")

    if status not in ["active", "resolved"]:
        return jsonify({
            "error": "Invalid status"
        }), 400

    con = connect_db()

    cursor = con.execute("""
        UPDATE items
        SET status = ?
        WHERE id = ?
    """, (status, item_id))

    con.commit()

    updated = cursor.rowcount

    con.close()

    if updated == 0:
        return jsonify({
            "error": "Item not found"
        }), 404

    return jsonify({
        "message": "Item status updated successfully!"
    })

# -----------------------------
# 11. Delete item
# -----------------------------

@app.route("/api/items/<int:item_id>", methods=["DELETE"])
def delete_item(item_id):

    con = connect_db()

    cursor = con.execute("""
        DELETE FROM items
        WHERE id = ?
    """, (item_id,))

    con.commit()

    deleted = cursor.rowcount

    con.close()

    if deleted == 0:
        return jsonify({
            "error": "Item not found"
        }), 404

    return jsonify({
        "message": "Item deleted successfully!"
    })

# -----------------------------
# 12. Run application
# -----------------------------

create_table()

if __name__ == "__main__":

    print("Database connected successfully!")
    print("Starting Lost & Found Portal...")

    app.run(
        debug=False,
        port=5001,
        use_reloader=False
    )