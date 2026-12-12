
import pymupdf
from pathlib import Path

from llama_index.core import VectorStoreIndex, Document
from llama_index.embeddings.huggingface import HuggingFaceEmbedding


# Lecture PDF location
PDF_FILE = Path(__file__).resolve().parent / "data" / "Chapter-2 (6).pdf"

# Embedding model
EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"

# Keep the model and index in memory
_embed_model = None
_index = None


def build_knowledge_base():
    """
    Build the knowledge base only once.
    Reuse it for future searches.
    """

    global _embed_model, _index

    # Return the existing index if already created
    if _index is not None:
        print("Reusing existing lecture knowledge base.")
        return _index

    # Load the embedding model only once
    if _embed_model is None:
        print("Loading embedding model...")

        _embed_model = HuggingFaceEmbedding(
            model_name=EMBEDDING_MODEL
        )

    # Extract text from the PDF
    print("Opening lecture PDF...")

    documents = []

    with pymupdf.open(PDF_FILE) as pdf:
        for page_number, page in enumerate(pdf):

            page_text = page.get_text()

            if page_text.strip():
                documents.append(
                    Document(
                        text=page_text,
                        metadata={"page_number": page_number + 1}
                    )
                )

    if not documents:
        raise ValueError("No readable text found in the PDF.")

    print(f"Extracted {len(documents)} lecture pages.")

    # Build the searchable index
    print("Building lecture knowledge base...")

    _index = VectorStoreIndex.from_documents(
        documents,
        embed_model=_embed_model
    )

    print("Lecture knowledge base is ready!")

    return _index
