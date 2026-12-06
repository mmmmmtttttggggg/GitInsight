# pipeline/embedder.py
import chromadb
from sentence_transformers import SentenceTransformer
import json

_encoder = SentenceTransformer("all-MiniLM-L6-v2")
# 80MB, CPU-only, ~50ms per batch of 32 — perfectly fast enough

_chroma  = chromadb.PersistentClient(path="./chroma_data")
# PersistentClient means data survives restarts
# Each scan gets its own collection, deleted after 24h

def embed_and_store(chunks: list, collection_name: str) -> str:
    if not chunks:
        raise ValueError("No chunks to embed")

    collection = _chroma.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
        # cosine similarity is better than L2 for text
    )

    texts = [c["text"] for c in chunks]
    
    # Encode in one batch — much faster than one by one
    embeddings = _encoder.encode(
        texts,
        batch_size=32,
        show_progress_bar=False,
        normalize_embeddings=True  # required for cosine similarity
    ).tolist()

    # Store metadata alongside vectors so we can trace back
    # which PR / file produced each chunk
    metadatas = []
    for c in chunks:
        meta = {
            "pr_number":  str(c["pr_number"]),
            "pr_title":   c["pr_title"][:200],
            "filename":   c["filename"],
            "repo":       c["repo"],
            "node_type":  c["node_type"],
            "language":   c["language"],
            "source":     c["source"],
        }
        # Infra chunks carry signal dict — serialize as string
        if "signals" in c:
            meta["signals"] = json.dumps(c["signals"])
        metadatas.append(meta)

    collection.add(
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas,
        ids=[f"chunk_{i}" for i in range(len(chunks))]
    )
    
    return collection_name


def retrieve(collection_name: str,
             query: str,
             k: int = 15) -> list[tuple[str, dict]]:
    collection = _chroma.get_collection(collection_name)
    
    # Embed the query using same model
    query_vec = _encoder.encode(
        [query], normalize_embeddings=True).tolist()

    results = collection.query(
        query_embeddings=query_vec,
        n_results=min(k, collection.count()),
        include=["documents", "metadatas", "distances"]
    )

    # Zip text + metadata + similarity score together
    docs      = results["documents"][0]
    metas     = results["metadatas"][0]
    distances = results["distances"][0]  # lower = more similar (cosine)

    return list(zip(docs, metas, distances))


def delete_collection(collection_name: str):
    """Call this after PDF is generated to free memory."""
    try:
        _chroma.delete_collection(collection_name)
    except Exception:
        pass