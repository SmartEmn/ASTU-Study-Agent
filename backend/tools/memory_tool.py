import json
from pathlib import Path
from datetime import datetime
# Location of the progress file
PROGRESS_FILE = Path(__file__).resolve().parent.parent / "progress.json"


def get_progress():
    """
    Read the student's saved learning progress.
    """

    if not PROGRESS_FILE.exists():
        return {}

    with open(PROGRESS_FILE, "r", encoding="utf-8") as file:
        progress = json.load(file)

    return progress
def save_progress(topic: str, completed: bool = False,
                  current_learning_goal: str = ""):
    """
    Save the student's learning progress.
    """

    progress = get_progress()

    if topic and topic not in progress["topics_studied"]:
        progress["topics_studied"].append(topic)

    if completed and topic not in progress["completed_topics"]:
        progress["completed_topics"].append(topic)

    if current_learning_goal:
        progress["current_learning_goal"] = current_learning_goal

    progress["last_studied"] = datetime.now().strftime("%Y-%m-%d")

    with open(PROGRESS_FILE, "w", encoding="utf-8") as file:
        json.dump(progress, file, indent=4)

    return "Student learning progress saved successfully."
if __name__ == "__main__":

    save_progress(
        topic="Modular Programming in C++",
        completed=False,
        current_learning_goal="Understand C++ functions and modules"
    )

    print("Saved progress:")
    print(get_progress())