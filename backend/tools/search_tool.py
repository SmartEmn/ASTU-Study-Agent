from knowledge_base import build_knowledge_base


def search_notes(query: str) -> str:
    """
    Search ASTU university lecture notes.

    Use this tool when a student asks a question
    that may be answered using uploaded lecture PDFs.

    Args:
        query: The academic question to search for.

    Returns:
        Relevant information retrieved from lecture notes.
    """

    print(f"Agent is searching lecture notes for: {query}")

    # Build the knowledge base
    index = build_knowledge_base()

    # Retrieve relevant passages
    retriever = index.as_retriever(
        similarity_top_k=3
    )

    results = retriever.retrieve(query)

    if not results:
        return "No relevant information found in the lecture notes."

    retrieved_text = []

    for result in results:
        retrieved_text.append(result.node.get_content())

    return "\n\n".join(retrieved_text)