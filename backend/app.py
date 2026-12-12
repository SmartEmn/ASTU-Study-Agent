
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from pathlib import Path
# Import our AI Agent
from study_agent import ask_gemini
from tools.memory_tool import get_progress

app = Flask(__name__)
DATA_FOLDER = Path(__file__).resolve().parent / "data"
CORS(app)


@app.route("/")
def home():
    return jsonify({
        "message": "ASTU Study Agent Backend is running!"
    })


@app.route("/ask", methods=["POST"])
def ask():
    try:
        data = request.get_json()

        if not data or "question" not in data:
            return jsonify({
                "error": "Please provide a question."
            }), 400

        question = data["question"].strip()

        if not question:
            return jsonify({
                "error": "Question cannot be empty."
            }), 400

        # Send the question to our AI Agent
        answer = ask_gemini(question)

        return jsonify({
            "question": question,
            "answer": answer
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500

@app.route("/progress", methods=["GET"])
def progress():
    try:
        student_progress = get_progress()

        return jsonify(student_progress)

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500
@app.route("/lectures", methods=["GET"])
def get_lectures():
    try:
        pdf_files = list(DATA_FOLDER.glob("*.pdf"))

        lectures = []

        for pdf_file in pdf_files:
            lectures.append({
                "name": pdf_file.name,
                "size": round(pdf_file.stat().st_size / (1024 * 1024), 2)
            })

        return jsonify({
            "lectures": lectures
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500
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
