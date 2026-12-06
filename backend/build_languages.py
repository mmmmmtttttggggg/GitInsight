"""
Run this once to compile Tree-sitter grammars into a shared library.

Before running:
    git clone https://github.com/tree-sitter/tree-sitter-python
    git clone https://github.com/tree-sitter/tree-sitter-javascript
    git clone https://github.com/tree-sitter/tree-sitter-typescript
    git clone https://github.com/tree-sitter/tree-sitter-go
    git clone https://github.com/tree-sitter/tree-sitter-rust
    git clone https://github.com/tree-sitter/tree-sitter-java
    git clone https://github.com/JoranHonig/tree-sitter-solidity

Then run:
    python build_languages.py
"""

import os
from tree_sitter import Language

os.makedirs("build", exist_ok=True)

Language.build_library(
    "build/languages.so",
    [
        "tree-sitter-python",
        "tree-sitter-javascript",
        "tree-sitter-typescript/typescript",
        "tree-sitter-go",
        "tree-sitter-rust",
        "tree-sitter-java",
        "tree-sitter-solidity",
    ]
)

print("✓ languages.so built successfully")
print("  You can now delete the cloned grammar repos if you want.")
print("  The .so file is what the pipeline actually uses.")