
import pymupdf
from pathlib import Path

from llama_index.core import VectorStoreIndex, Document
from llama_index.embeddings.huggingface import HuggingFaceEmbedding


# Lecture PDF location
DATA_FOLDER = Path(__file__).resolve().parent / "data"

# Keep the original PDF path for compatibility
PDF_FILE = DATA_FOLDER / "Chapter-2 (6).pdf"

# Embedding model
EMBEDDING_MODEL = "BAAI/bge-small-en-v1.5"

# Keep the model and index in memory
_embed_model = None
_index = None


def reset_knowledge_base():
    """
    Reset the index after new lecture PDFs are uploaded.
    The embedding model remains loaded in memory.
    """
    global _index

    _index = None
    print("Knowledge base index reset.")


def build_knowledge_base():
    """
    Build a knowledge base from all PDFs in the data folder.
    Reuse the existing index until new PDFs are uploaded.
    """

    global _embed_model, _index

    if _index is not None:
        print("Reusing existing lecture knowledge base.")
        return _index

    # Load the embedding model only once
    if _embed_model is None:
        print("Loading embedding model...")

        _embed_model = HuggingFaceEmbedding(
            model_name=EMBEDDING_MODEL
        )

    # Find all lecture PDFs
    pdf_files = sorted(DATA_FOLDER.glob("*.pdf"))

    if not pdf_files:
        raise FileNotFoundError(
            "No lecture PDF files found in the data folder."
        )

    print(f"Found {len(pdf_files)} lecture PDF file(s).")

    documents = []

    # Extract text from every PDF
    for pdf_file in pdf_files:
        print(f"Opening lecture PDF: {pdf_file.name}")

        with pymupdf.open(pdf_file) as pdf:
            for page_number, page in enumerate(pdf):

                page_text = page.get_text()

                if page_text.strip():
                    documents.append(
                        Document(
                            text=page_text,
                            metadata={
                                "page_number": page_number + 1,
                                "source_file": pdf_file.name
                            }
                        )
                    )

    if not documents:
        raise ValueError(
            "No readable text found in the lecture PDFs."
        )

    print(f"Extracted {len(documents)} lecture pages.")

    # Build the searchable index
    print("Building lecture knowledge base...")

    _index = VectorStoreIndex.from_documents(
        documents,
        embed_model=_embed_model
    )

    print("Lecture knowledge base is ready!")

    return _index
