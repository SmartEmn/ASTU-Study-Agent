
import os
from dotenv import load_dotenv
from google import genai

# Import our lecture-note search tool
from tools.search_tool import search_notes

# Import our long-term memory tools
from tools.memory_tool import get_progress, save_progress
# Load environment variables
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = "gemini-3.5-flash-lite"

# Keep one Gemini client and one chat session
client = None
chat = None


def get_gemini_client():
    global client

    if not GEMINI_API_KEY:
        raise ValueError(
            "GEMINI_API_KEY is missing. Check your .env file."
        )

    # Create the client only once
    if client is None:
        client = genai.Client(api_key=GEMINI_API_KEY)

    return client


def ask_gemini(prompt):
    global chat

    # Get the persistent Gemini client
    gemini_client = get_gemini_client()

    system_instruction = """
    You are ASTU Study Agent, an intelligent academic AI agent.

    Your responsibilities:
    1. Understand and analyze student requests.
    2. Decide what action is appropriate.
    3. Use search_notes when university lecture notes
       are relevant to the student's question.
    4. Use get_progress when the student asks about
       previous learning activities or progress.
    5. Use save_progress when the student asks you to
       record a topic or learning goal, or clearly
       confirms that a topic is completed.
    6. Never mark a topic completed unless the student
       clearly confirms completion.
    7. Use retrieved information to answer accurately.
    8. Explain difficult concepts step by step.
    9. Use simple language suitable for beginners.

    Do not claim that you searched notes or updated
    memory unless you actually used the corresponding tool.
    """

    # Create the chat session only once
    if chat is None:
        chat = gemini_client.chats.create(
            model=MODEL_NAME,
            config={
                "system_instruction": system_instruction,
                "tools": [
    search_notes,
    get_progress,
    save_progress
]
            }
        )

    # Send the student's request
    response = chat.send_message(prompt)

    # Return the agent's answer
    return response.text or "The agent did not return a text response."


if __name__ == "__main__":

    print("\nStudent: What topics have I studied?")

    answer = ask_gemini(
        "What topics have I studied? Check my saved learning progress."
    )

    print("\nASTU Study Agent:")
    print(answer)

    print("\nStudent: I have completed Modular Programming in C++.")

    answer = ask_gemini(
        "I have completed Modular Programming in C++. "
        "Please update my learning progress."
    )

    print("\nASTU Study Agent:")
    print(answer)