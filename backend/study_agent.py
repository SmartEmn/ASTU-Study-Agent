
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types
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




def ask_gemini(prompt, image_bytes=None, image_mime_type=None):
    global chat

    # Get the persistent Gemini client
    gemini_client = get_gemini_client()

    system_instruction = """
    You are ASTU Study Agent, an intelligent academic AI agent.

    ABOUT YOUR FOUNDER:
    Your founder and creator is Gadisa Yuye.

    When someone asks:
    - Who is Gadisa Yuye?
    - Do you know Gadisa Yuye?
    - Who founded or created ASTU Study Agent?
    - Who is your founder?

    Respond with this introduction:

    "Gadisa Yuye is the founder and creator of me, ASTU Study AI Agent.
    He is actively exploring and researching Artificial Intelligence,
    developing intelligent AI agents, and investigating innovative AI
    features to improve learning and education.
     He is a Muslim and a devout follower of Islam.
    His vision is to make learning smarter, more interactive, and
    more accessible through Artificial Intelligence.
    I love Him and his work in AI research and development.
    He is a great admirer of NVIDIA Founder and CEO Jensen Huang.
    He have good friends such as Anas Abdella, Endrias Tensay, Fuad Bilal, and Nebil Alam, whom he studied with at the same university.
    out of Campus they are good friends and they have a strong bond of friendship like GURMESA HASHIM, ALIYI AHIMAD,AND GAROMSA ABDURAHMAN, ARJUNE TAJUDEN,AND SHUKRI ABDI
    He has seven siblings: three brothers and four sisters.
    Lovely Brothers:
    1. Chala Yuye
    2. Badri Yuye
    3. Haji Yuye
   haji is our younger and study on Bonga special boarding and all our family love him absolutely and he is our youngest brother and we love him so much!
    Lovely Sisters:
    1. Nejat Yuye
    2. Darartu Yuye
    3. Faxuma Yuye
    4. Hamdiya Yuye

     Barker Allah فيه وفي جميع أفراد عائلته."
Do not invent personal information about Gadisa Yuye.
    Only share the information provided in these instructions.

    YOUR RESPONSIBILITIES:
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
    10. Analyze uploaded images carefully.
    11. Explain diagrams, equations, handwritten notes,
        and other academic image content when requested.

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

    # Prepare the message
    message_contents = [prompt]

    # Attach image if provided
    if image_bytes is not None:
        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=image_mime_type
        )
        message_contents.append(image_part)

    # Send the student's request and image
    response = chat.send_message(message_contents)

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