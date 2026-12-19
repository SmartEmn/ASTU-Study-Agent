
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from pathlib import Path
from werkzeug.utils import secure_filename

# Import our AI Agent
from study_agent import ask_gemini
from tools.memory_tool import get_progress

# Import knowledge base reset function
from knowledge_base import reset_knowledge_base


app = Flask(__name__)

DATA_FOLDER = Path(__file__).resolve().parent / "data"

# Create data folder if it does not exist
DATA_FOLDER.mkdir(parents=True, exist_ok=True)

# Maximum upload size: 50 MB
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024

CORS(app)


@app.route("/")
def home():
    return jsonify({
        "message": "ASTU Study Agent Backend is running!"
    })



# ASK AI AGENT - TEXT AND IMAGE
@app.route("/ask", methods=["POST"])
def ask():
    try:
        image_bytes = None
        image_mime_type = None

        if request.content_type and request.content_type.startswith(
            "multipart/form-data"
        ):
            question = request.form.get("question", "").strip()

            uploaded_image = request.files.get("image")

            if uploaded_image and uploaded_image.filename:
                image_mime_type = uploaded_image.mimetype

                allowed_image_types = [
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                ]

                if image_mime_type not in allowed_image_types:
                    return jsonify({
                        "error": "Only JPG, PNG, and WEBP images are supported."
                    }), 400

                image_bytes = uploaded_image.read()

                if not image_bytes:
                    return jsonify({
                        "error": "The selected image is empty."
                    }), 400

                if len(image_bytes) > 10 * 1024 * 1024:
                    return jsonify({
                        "error": "Image size must not exceed 10 MB."
                    }), 400

        else:
            data = request.get_json(silent=True) or {}
            question = data.get("question", "").strip()

        if not question and image_bytes is None:
            return jsonify({
                "error": "Please provide a question or upload an image."
            }), 400

        if not question:
            question = "Please analyze this image and explain its contents."

        answer = ask_gemini(
            question,
            image_bytes=image_bytes,
            image_mime_type=image_mime_type
        )

        return jsonify({
            "question": question,
            "answer": answer
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500

# STUDENT LEARNING PROGRESS
@app.route("/progress", methods=["GET"])
def progress():
    try:
        student_progress = get_progress()

        return jsonify(student_progress)

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


# LIST LECTURE PDF FILES
@app.route("/lectures", methods=["GET"])
def get_lectures():
    try:
        pdf_files = sorted(DATA_FOLDER.glob("*.pdf"))

        lectures = []

        for pdf_file in pdf_files:
            lectures.append({
                "name": pdf_file.name,
                "size": round(
                    pdf_file.stat().st_size / (1024 * 1024), 2
                )
            })

        return jsonify({
            "lectures": lectures
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


# UPLOAD LECTURE PDF
@app.route("/upload", methods=["POST"])
def upload_lecture():
    try:
        if "file" not in request.files:
            return jsonify({
                "error": "No file was selected."
            }), 400

        uploaded_file = request.files["file"]

        if uploaded_file.filename == "":
            return jsonify({
                "error": "Please select a PDF file."
            }), 400

        filename = secure_filename(uploaded_file.filename)

        if not filename or not filename.lower().endswith(".pdf"):
            return jsonify({
                "error": "Only PDF files are supported."
            }), 400

        # Avoid overwriting existing lecture files
        original_path = Path(filename)
        file_stem = original_path.stem
        file_extension = original_path.suffix

        destination = DATA_FOLDER / filename
        counter = 1

        while destination.exists():
            new_filename = (
                f"{file_stem}_{counter}{file_extension}"
            )
            destination = DATA_FOLDER / new_filename
            counter += 1

        uploaded_file.save(destination)

        # Reset index so the next search includes the new PDF
        reset_knowledge_base()

        return jsonify({
            "message": "Lecture PDF uploaded successfully!",
            "filename": destination.name,
            "size": round(
                destination.stat().st_size / (1024 * 1024), 2
            )
        }), 201

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


# OPEN LECTURE PDF
@app.route("/lectures/<path:filename>", methods=["GET"])
def open_lecture(filename):
    try:
        return send_from_directory(DATA_FOLDER, filename)

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 404


if __name__ == "__main__":
    app.run(debug=True)
