---
title: "Building the Knowledge Base for RAG"
description: "Explore document processing, chunking, embeddings, vector databases, and indexing for RAG."
category: "RAG"
tags: ["RAG", "Embeddings", "Vector Databases"]
---

## 1. Introduction

In the previous blog, we explored the fundamentals of Retrieval-Augmented Generation, its architecture, retrieval mechanisms and the process of generating evidence-backed responses.

We learned that a RAG system consists of two major pipelines.

1. Indexing pipeline
2. Retrieval and generation pipeline

In this blog, we will explore the indexing pipeline in depth.

Consider an organization containing 100,000 PDF documents, thousands of technical manuals, financial reports, employee records and research papers.

A user asks:

"What are the eligibility requirements for the company's international relocation program?"

Before the language model can answer this question, the system must identify the relevant information from millions of paragraphs.

Several engineering questions arise.

- How do we extract information from different document formats?
- How do we divide documents without losing their meaning?
- How do we convert textual information into numerical representations?
- How do we identify semantically similar information?
- How do we search millions of vectors efficiently?
- How do we update existing knowledge without rebuilding everything?
- How do we optimize storage, retrieval accuracy and latency?

These problems are addressed through document processing, chunking, embeddings, vector databases and indexing algorithms.

The quality of the knowledge base directly influences the performance of the entire RAG system.

---

# PART 1 — DOCUMENT PROCESSING

## 2. Understanding the Data Ingestion Pipeline

Data ingestion is the process of collecting, extracting, transforming and preparing information for storage and retrieval.

A complete ingestion pipeline generally follows this architecture.

    Data Sources
         ↓
    Document Loading
         ↓
    Document Parsing
         ↓
    Data Cleaning
         ↓
    Deduplication
         ↓
    Metadata Extraction
         ↓
    Text Chunking
         ↓
    Embedding Generation
         ↓
    Vector Indexing
         ↓
    Knowledge Base

Each stage performs a specific operation.

Errors introduced during early stages can propagate throughout the entire RAG pipeline.

For example, if a document parser incorrectly extracts a salary value of ₹50,000 as ₹5,000, even a highly accurate retrieval system may retrieve the incorrect information.

This makes data quality one of the most important considerations in RAG development.

---

## 3. Types of Data in RAG

RAG applications can work with three major categories of data.

### 3.1 Structured Data

Structured data follows a predefined schema.

Examples include:

- Relational databases
- SQL tables
- Employee records
- Transaction records
- Product inventories
- Financial datasets

Example:

| Employee ID | Name | Department | Salary |
|---|---|---|---|
| 101 | Rahul | Engineering | 60000 |
| 102 | Priya | Marketing | 55000 |

Structured data is particularly useful for precise filtering, aggregation and numerical calculations.

For example:

"What is the average salary of employees in Engineering?"

A SQL query would generally be more appropriate than vector similarity search.

### 3.2 Semi-Structured Data

Semi-structured data contains organizational elements without requiring a strictly relational schema.

Examples include:

- JSON
- XML
- HTML
- API responses
- Application logs
- Emails

Example:

```json
{
    "employee_id": 101,
    "name": "Rahul",
    "department": "Engineering",
    "skills": ["Python", "Machine Learning", "RAG"]
}
```

The ingestion pipeline can extract individual fields, preserve relevant metadata and convert descriptive information into searchable text.

### 3.3 Unstructured Data

Unstructured data does not follow a fixed tabular schema.

Examples include:

- PDF documents
- Research papers
- Word documents
- Images
- Videos
- Meeting transcripts
- Technical manuals

Unstructured data represents a major use case for semantic retrieval and document-based RAG applications.

---

## 4. Document Loading and Parsing

Document loading imports information into an application.

Document parsing extracts meaningful content and structure from the imported files.

Different formats require different parsing approaches.

| Document Type | Libraries and Tools |
|---|---|
| PDF | PyMuPDF, pypdf, pdfplumber |
| Word | python-docx |
| HTML | BeautifulSoup, Trafilatura |
| Excel | Pandas, openpyxl |
| CSV | Pandas |
| JSON | Python json |
| Scanned documents | Tesseract OCR, PaddleOCR |
| Complex documents | Docling, Unstructured |
| Audio | Whisper |
| Source code | Tree-sitter |

### 4.1 Extracting Text from PDF Documents

Install PyMuPDF.

```bash
pip install pymupdf
```

Implementation:

```python
import pymupdf

def load_pdf(file_path):
    documents = []

    with pymupdf.open(file_path) as pdf:
        for page_number, page in enumerate(pdf, start=1):

            text = page.get_text("text", sort=True)

            documents.append({
                "text": text,
                "metadata": {
                    "source": file_path,
                    "page": page_number
                }
            })

    return documents


documents = load_pdf("handbook.pdf")

print(documents[0])
```

This implementation preserves the page number and original document source.

Preserving metadata is important because the application may later need to cite the document and page supporting an answer.

### 4.2 Extracting Text from Word Documents

```bash
pip install python-docx
```

```python
from docx import Document

def load_word(file_path):

    document = Document(file_path)

    paragraphs = [
        paragraph.text
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    return "\n\n".join(paragraphs)


text = load_word("policy.docx")

print(text)
```

This example extracts paragraphs.

Tables, headers, footers and embedded objects require additional extraction logic.

### 4.3 Extracting Information from Websites

```bash
pip install requests beautifulsoup4
```

```python
import requests
from bs4 import BeautifulSoup

def load_website(url):

    response = requests.get(url, timeout=20)

    response.raise_for_status()

    soup = BeautifulSoup(
        response.text,
        "html.parser"
    )

    for tag in soup([
        "script",
        "style",
        "nav",
        "footer"
    ]):
        tag.decompose()

    return soup.get_text(
        separator="\n",
        strip=True
    )


text = load_website("https://example.com")

print(text)
```

Production web ingestion should account for access permissions, website policies, dynamically generated content, duplicate pages and irrelevant navigation elements.

---

## 5. Optical Character Recognition (OCR)

Some PDF documents contain selectable text.

Other PDF documents contain scanned images of physical pages.

Traditional text extraction may return empty or incomplete results when the document consists of images.

Optical Character Recognition converts text present inside images into machine-readable text.

### 5.1 OCR Workflow

    Scanned Document
           ↓
    Image Preprocessing
           ↓
    Text Detection
           ↓
    Character Recognition
           ↓
    Text Reconstruction
           ↓
    Extracted Information

### 5.2 Popular OCR Technologies

- Tesseract OCR
- PaddleOCR
- EasyOCR
- Google Document AI
- Azure Document Intelligence
- Amazon Textract

### 5.3 OCR Implementation

```bash
pip install pytesseract pillow
```

The Tesseract OCR executable must also be installed separately.

```python
from PIL import Image
import pytesseract

image = Image.open("scanned_document.png")

text = pytesseract.image_to_string(image)

print(text)
```

### 5.4 Improving OCR Accuracy

Common preprocessing methods include:

- Grayscale conversion
- Noise removal
- Image sharpening
- Contrast enhancement
- Image deskewing
- Thresholding
- Resolution improvement
- Orientation correction

OCR errors are particularly dangerous when extracting:

- Financial values
- Dates
- Account numbers
- Medical measurements
- Mathematical expressions
- Product identifiers

Important extracted values should undergo validation before entering the knowledge base.

---

## 6. Layout-Aware Document Processing

Traditional text extraction often ignores visual document structure.

Consider a research paper containing:

- Two-column text
- Tables
- Mathematical equations
- Figures
- Image captions
- Footnotes
- Section headings

A basic parser might combine text from different columns or separate a figure from its caption.

Layout-aware document processing attempts to preserve these relationships.

### 6.1 Layout-Aware Extraction Tools

- Docling
- Unstructured
- LayoutParser
- PaddleOCR
- Vision-language models

### 6.2 Extracting Documents Using Docling

```bash
pip install docling
```

```python
from docling.document_converter import DocumentConverter

converter = DocumentConverter()

result = converter.convert("research_paper.pdf")

markdown_text = (
    result.document.export_to_markdown()
)

print(markdown_text)
```

Markdown is useful for RAG because it can preserve:

- Headings
- Paragraphs
- Lists
- Tables
- Section hierarchy
- Code blocks

### 6.3 Table Processing

Consider the following table.

| Product | Price | Warranty |
|---|---|---|
| Laptop A | ₹50,000 | 2 years |
| Laptop B | ₹70,000 | 3 years |

Poor extraction:

    Laptop A Laptop B 50000 70000 2 3

Improved extraction:

    Product: Laptop A
    Price: ₹50,000
    Warranty: 2 years

    Product: Laptop B
    Price: ₹70,000
    Warranty: 3 years

Preserving relationships between rows, columns, headers and units helps the retrieval system identify the correct information.

For complex numerical calculations, structured table storage and database queries may provide more reliable results.

---

## 7. Data Cleaning and Preprocessing

Data cleaning improves the consistency and usefulness of extracted information.

### 7.1 Common Data Cleaning Operations

- Removing excessive whitespace
- Removing repeated headers
- Removing unnecessary footers
- Correcting broken paragraphs
- Removing irrelevant HTML
- Normalizing Unicode characters
- Correcting encoding errors
- Removing duplicate content
- Repairing extraction artifacts

### 7.2 Python Implementation

```python
import re
import unicodedata

def clean_text(text):

    text = unicodedata.normalize("NFC", text)

    text = text.replace("\r\n", "\n")

    text = re.sub(
        r"[ \t]+",
        " ",
        text
    )

    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text
    )

    return text.strip()


text = """
Employees     receive    24 paid leaves.



Employees can carry forward 10 leaves.
"""

print(clean_text(text))
```

### 7.3 Should We Apply Traditional NLP Preprocessing?

Traditional NLP pipelines frequently include:

- Stop-word removal
- Stemming
- Lemmatization
- Lowercasing
- Punctuation removal

These operations can be useful for certain lexical retrieval systems.

However, modern Transformer-based embedding models are generally designed to process natural language.

Aggressive preprocessing can remove important semantic information.

Example:

Original:

"Employees are not eligible for overtime payments."

After incorrect stop-word removal:

"Employees eligible overtime payments."

The meaning has changed completely.

For dense retrieval, preserve natural language unless evaluation demonstrates that a specific transformation improves performance.

---

## 8. Deduplication

Deduplication identifies and removes redundant information.

A knowledge base may contain:

- Multiple copies of the same document
- Repeated website content
- Duplicate policy statements
- Old document versions
- Repeated headers and disclaimers

Duplicate passages can occupy multiple retrieval positions and reduce the diversity of available evidence.

### 8.1 Exact Deduplication

Exact deduplication identifies identical content.

```python
documents = [
    "Employees receive 24 paid leaves.",
    "Employees receive 24 paid leaves.",
    "The office opens at 9 AM."
]

unique_documents = list(
    dict.fromkeys(documents)
)

print(unique_documents)
```

### 8.2 Near-Duplicate Detection

Near-duplicate detection identifies highly similar documents that contain minor modifications.

Popular techniques include:

- MinHash
- SimHash
- N-gram overlap
- Embedding similarity
- Locality-Sensitive Hashing

Example:

Document A:

"Employees receive 24 paid leaves annually."

Document B:

"Every employee receives 24 paid leaves per year."

These documents communicate nearly identical information.

However, semantic similarity alone should not determine whether information is deleted.

Consider:

Document C:

"Employees receive 20 paid leaves annually."

Document D:

"Employees receive 24 paid leaves annually."

These sentences are semantically similar but contain different factual values.

Document versions, dates, permissions and numerical differences must be considered during deduplication.

---

# PART 2 — TEXT CHUNKING

## 9. What Is Chunking?

Chunking is the process of dividing large documents into smaller meaningful units that can be independently indexed and retrieved.

Consider a 300-page employee handbook containing information about:

- Recruitment
- Salaries
- Leave policies
- Promotions
- Insurance
- Retirement
- Employee responsibilities

If the entire document is represented through a single embedding, the representation may combine many unrelated topics.

When a user asks about insurance eligibility, the system may struggle to identify the relevant paragraph.

Chunking improves retrieval granularity by creating separate representations for smaller sections.

### 9.1 Why Is Chunking Important?

Chunking affects:

- Retrieval accuracy
- Information completeness
- Embedding quality
- Storage requirements
- Index size
- Context utilization
- Generation quality
- Response latency
- Token consumption

Poor chunking is one of the most common causes of RAG failure.

---

## 10. Chunk Size

Chunk size determines how much information is included in each chunk.

It can be measured using:

- Characters
- Words
- Sentences
- Tokens
- Paragraphs
- Document sections

Token-based measurement is particularly useful because embedding models and language models operate with token limits.

### 10.1 Small Chunks

Example size:

100–200 tokens.

Advantages:

- Precise retrieval
- Reduced irrelevant context
- Suitable for short factual questions
- Lower token consumption per retrieved passage

Disadvantages:

- Missing surrounding context
- Increased number of vectors
- Higher indexing overhead
- Potential loss of relationships between sentences

### 10.2 Large Chunks

Example size:

500–1,000 tokens, when supported by the embedding model.

Advantages:

- More surrounding information
- Better preservation of explanations
- Potentially useful for complex questions
- Fewer chunks to store

Disadvantages:

- Increased irrelevant content
- Higher context consumption
- Reduced retrieval precision
- Possible embedding input truncation

### 10.3 Choosing Chunk Size

| Data Type | Initial Experimental Range |
|---|---|
| Frequently asked questions | 50–200 tokens |
| Product descriptions | 100–300 tokens |
| Company policies | 200–500 tokens |
| Technical documentation | 250–700 tokens |
| Research papers | 300–800 tokens |
| Legal documents | 400–1,000 tokens |
| Source code | Function or class boundaries |
| Meeting transcripts | Speaker, topic or time boundaries |

These ranges are experimental starting points.

The selected embedding model's input limit must always be considered.

For example, all-MiniLM-L6-v2 commonly truncates inputs beyond 256 wordpieces by default.

Creating 800-token chunks with this model could cause a substantial portion of each chunk to be ignored during embedding.

The optimal chunk size must be determined through retrieval evaluation.

---

## 11. Chunk Overlap

Chunk overlap is the amount of information shared between consecutive chunks.

Consider the following sentence.

"Employees become eligible for health insurance after completing ninety days of employment."

Without overlap:

    Chunk 1:
    Employees become eligible for health insurance

    Chunk 2:
    after completing ninety days of employment.

Neither chunk independently preserves the complete relationship.

With overlap:

    Chunk 1:
    Employees become eligible for health insurance
    after completing ninety days

    Chunk 2:
    health insurance after completing ninety days
    of employment.

Overlap reduces the likelihood of losing important information at chunk boundaries.

### 11.1 Common Overlap Configurations

| Chunk Size | Overlap |
|---|---|
| 128 tokens | 16 tokens |
| 256 tokens | 32 tokens |
| 512 tokens | 64 tokens |
| 1,024 tokens | 128 tokens |

A starting overlap of approximately 10–20% is commonly experimented with.

However, excessive overlap introduces:

- Duplicate retrieval results
- Increased embedding costs
- Higher storage consumption
- Reduced context diversity

Structure-aware chunking may require little or no overlap when natural boundaries are preserved.

---

## 12. Fixed-Size Chunking

Fixed-size chunking divides text into predetermined lengths.

It is one of the simplest chunking techniques.

### Implementation

```python
def fixed_size_chunking(
    text,
    chunk_size=100,
    overlap=20
):
    if not 0 <= overlap < chunk_size:
        raise ValueError("Invalid overlap")

    words = text.split()

    chunks = []

    start = 0

    while start < len(words):

        end = start + chunk_size

        chunk = " ".join(words[start:end])

        chunks.append(chunk)

        if end >= len(words):
            break

        start = end - overlap

    return chunks


text = """
Retrieval-Augmented Generation enables language
models to retrieve external information before
generating responses. It improves access to
domain-specific knowledge.
"""

chunks = fixed_size_chunking(
    text,
    chunk_size=10,
    overlap=3
)

for chunk in chunks:
    print(chunk)
```

This implementation measures chunk size in words.

Advantages:

- Easy implementation
- Predictable chunk lengths
- Fast processing
- Suitable as a baseline

Disadvantages:

- Can divide sentences
- Can break meaningful relationships
- Ignores document structure
- May produce incomplete passages

---

## 13. Token-Based Chunking

Token-based chunking divides documents according to the tokenizer used by a model.

This provides greater control over model input limits.

### Implementation

```bash
pip install transformers
```

```python
from transformers import AutoTokenizer

tokenizer = AutoTokenizer.from_pretrained(
    "sentence-transformers/all-MiniLM-L6-v2"
)

def token_chunking(
    text,
    chunk_size=220,
    overlap=30
):
    if not 0 <= overlap < chunk_size:
        raise ValueError("Invalid overlap")

    tokens = tokenizer.encode(
        text,
        add_special_tokens=False
    )

    chunks = []

    start = 0

    while start < len(tokens):

        end = start + chunk_size

        chunk_tokens = tokens[start:end]

        chunk_text = tokenizer.decode(
            chunk_tokens,
            skip_special_tokens=True
        )

        chunks.append(chunk_text)

        if end >= len(tokens):
            break

        start = end - overlap

    return chunks
```

Advantages:

- Better control over token limits
- Reduces unexpected truncation
- Predictable embedding input lengths

Limitations:

- May divide semantic units
- Token boundaries may split words
- Decoding may alter original formatting

For production applications requiring exact citations, tokenizer character offsets can be used to preserve original text spans.

---

## 14. Recursive Character Chunking

Recursive chunking attempts to divide documents using meaningful separators before falling back to smaller boundaries.

A common separator hierarchy is:

1. Paragraph boundaries
2. Line boundaries
3. Sentence boundaries
4. Word boundaries
5. Character boundaries

If a paragraph exceeds the specified chunk size, the splitter attempts to divide it using the next available separator.

### Implementation Using LangChain

```bash
pip install langchain-text-splitters transformers
```

```python
from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)

from transformers import AutoTokenizer

tokenizer = AutoTokenizer.from_pretrained(
    "sentence-transformers/all-MiniLM-L6-v2"
)

splitter = (
    RecursiveCharacterTextSplitter
    .from_huggingface_tokenizer(
        tokenizer,
        chunk_size=220,
        chunk_overlap=30,
        separators=[
            "\n\n",
            "\n",
            ". ",
            " ",
            ""
        ]
    )
)

chunks = splitter.split_text(text)

for chunk in chunks:
    print(chunk)
```

Advantages:

- Preserves natural boundaries when possible
- Works across many document types
- Easy to configure
- Supports tokenizer-based length measurement

Limitations:

- Does not explicitly understand topic meaning
- Actual overlap may vary
- Complex documents may require specialized splitting

Recursive chunking is a strong starting point for general-purpose document RAG applications.

---

## 15. Sentence-Based Chunking

Sentence-based chunking groups complete sentences into chunks.

This approach reduces incomplete sentence retrieval.

### Implementation

```bash
pip install nltk
```

```python
import nltk

nltk.download("punkt_tab")

from nltk.tokenize import sent_tokenize

def sentence_chunking(
    text,
    sentences_per_chunk=3
):

    sentences = sent_tokenize(text)

    chunks = []

    for i in range(
        0,
        len(sentences),
        sentences_per_chunk
    ):

        chunk = " ".join(
            sentences[i:i + sentences_per_chunk]
        )

        chunks.append(chunk)

    return chunks
```

Advantages:

- Preserves sentence meaning
- Reduces grammatical fragmentation
- Useful for educational content and articles

Limitations:

- Variable chunk lengths
- Long sentences may exceed model limits
- Related sentences may still be separated

---

## 16. Semantic Chunking

Semantic chunking divides documents according to changes in meaning.

Consider a document containing five sentences.

1. Machine learning enables computers to learn from data.
2. Supervised learning uses labeled datasets.
3. Unsupervised learning discovers hidden patterns.
4. PostgreSQL is a relational database.
5. SQL is used to query relational databases.

The first three sentences discuss machine learning.

The remaining two discuss databases.

A semantic chunking system attempts to detect this topic transition and create separate chunks.

### 16.1 How Semantic Chunking Works

1. Divide text into sentences.
2. Generate embeddings for sentences or sentence groups.
3. Calculate similarity between neighboring representations.
4. Identify significant semantic changes.
5. Create chunk boundaries at detected changes.
6. Enforce minimum and maximum chunk lengths.

### 16.2 Python Implementation

```bash
pip install sentence-transformers numpy nltk
```

```python
import numpy as np

from nltk.tokenize import sent_tokenize

from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

def semantic_chunking(
    text,
    threshold=0.45
):

    sentences = sent_tokenize(text)

    if not sentences:
        return []

    embeddings = model.encode(
        sentences,
        normalize_embeddings=True
    )

    chunks = []

    current_chunk = [sentences[0]]

    for i in range(1, len(sentences)):

        similarity = np.dot(
            embeddings[i - 1],
            embeddings[i]
        )

        if similarity < threshold:

            chunks.append(
                " ".join(current_chunk)
            )

            current_chunk = [sentences[i]]

        else:

            current_chunk.append(
                sentences[i]
            )

    chunks.append(
        " ".join(current_chunk)
    )

    return chunks
```

This simplified implementation creates boundaries when neighboring sentence similarity falls below a threshold.

The threshold of 0.45 is illustrative.

A production implementation should also enforce token limits and handle extremely short chunks.

### 16.3 Improving Semantic Chunking

Advanced semantic chunking methods may use:

- Sliding sentence windows
- Percentile-based breakpoints
- Adaptive thresholds
- Statistical change detection
- Minimum chunk length
- Maximum token limits
- Topic segmentation models

Advantages:

- Preserves related concepts
- Detects topic changes
- Can improve retrieval for complex documents

Disadvantages:

- Additional embedding computation
- More expensive ingestion
- Sensitive to threshold selection
- Variable chunk sizes

Semantic chunking should be compared experimentally against simpler chunking methods.

---

## 17. Structure-Aware Chunking

Structure-aware chunking uses existing document organization.

Examples include:

- Markdown headings
- HTML sections
- Book chapters
- Legal clauses
- PDF section headings
- Functions and classes in source code

Consider the following document.

```markdown
# Employee Handbook

## Leave Policy

Employees receive 24 paid leaves.

## Insurance Policy

Employees receive health insurance after 90 days.
```

A structure-aware splitter creates separate chunks for leave policy and insurance policy.

### Implementation

```python
from langchain_text_splitters import (
    MarkdownHeaderTextSplitter
)

headers = [
    ("#", "title"),
    ("##", "section"),
    ("###", "subsection")
]

splitter = MarkdownHeaderTextSplitter(
    headers_to_split_on=headers,
    strip_headers=False
)

documents = splitter.split_text(markdown_text)

for document in documents:

    print(document.page_content)

    print(document.metadata)
```

Large sections can subsequently be divided using recursive chunking.

This combination preserves document hierarchy while controlling token length.

---

## 18. Parent-Child Chunking

Parent-child chunking separates the information used for retrieval from the information supplied to the language model.

Small child chunks are used for precise retrieval.

Larger parent chunks provide surrounding context.

Example:

    Parent Document
    ├── Child Chunk 1
    ├── Child Chunk 2
    ├── Child Chunk 3
    └── Child Chunk 4

Suppose a parent section contains 800 tokens.

It is divided into four child chunks of approximately 200 tokens each.

The system generates embeddings for the child chunks and stores their parent identifiers.

When a child chunk matches the user question, the corresponding parent section can be retrieved.

### Implementation Concept

```python
parent_documents = {}

child_documents = []

for parent_id, parent_text in enumerate(
    large_sections
):

    parent_documents[parent_id] = parent_text

    children = token_chunking(
        parent_text,
        chunk_size=180,
        overlap=20
    )

    for child in children:

        child_documents.append({
            "text": child,
            "parent_id": parent_id
        })
```

After retrieving a child:

```python
parent_id = retrieved_child["parent_id"]

full_context = parent_documents[parent_id]
```

Advantages:

- Precise semantic retrieval
- Better surrounding context
- Improved handling of detailed explanations

Disadvantages:

- Additional storage management
- Larger generation context
- Requires parent-child mapping
- Multiple children may retrieve identical parents

Parent-child retrieval is particularly useful for technical documentation, legal documents and research papers.

---

## 19. Contextual Chunking

A document chunk may contain information that becomes ambiguous when separated from its original document.

Example:

Original chunk:

"The company achieved revenue growth of 25%."

Important information is missing.

- Which company?
- Which financial year?
- Which business division?

Context-enriched chunk:

"ABC Technologies reported revenue growth of 25% during financial year 2025–26."

Contextual retrieval can enrich chunks using document titles, section headings, metadata or generated contextual descriptions.

Example:

```python
def contextualize_chunk(
    chunk,
    title,
    section
):

    return (
        f"Document: {title}\n"
        f"Section: {section}\n"
        f"Content: {chunk}"
    )
```

The enriched text can be used for embedding and keyword indexing.

The original passage should also be preserved for accurate citations.

LLM-generated contextual descriptions must be checked carefully because they can introduce unsupported information.

---

## 20. Late Chunking

Traditional chunking generally follows this sequence.

    Document
        ↓
    Split Text
        ↓
    Embed Each Chunk Independently

Each chunk is embedded without full access to the surrounding document.

Late chunking changes the order.

    Long Document
        ↓
    Contextual Token Representations
        ↓
    Divide Token Representations
        ↓
    Pool Representations into Chunk Vectors

A compatible long-context embedding model processes the document before chunk-level pooling.

This allows the representation of a token to incorporate surrounding document information.

Consider:

"Tesla announced a new vehicle. It will be released next year."

If the second sentence is independently embedded, the meaning of "It" may be unclear.

Late chunking can help retain information about the referenced entity through contextual token representations.

Advantages:

- Improved contextual awareness
- Better handling of references between sentences
- Potentially better document-level consistency

Limitations:

- Requires suitable embedding architectures
- Higher memory requirements
- Limited by the embedding model's context length
- More complicated implementation

---

## 21. Agentic Chunking

Agentic chunking uses a language model to decide how information should be grouped.

The model may identify:

- Independent propositions
- Topic boundaries
- Related facts
- Important entities
- Relationships between statements

For example, a language model may examine a document and produce semantically coherent groups of statements.

Advantages:

- Flexible semantic understanding
- Can handle irregular document structures
- Can preserve complex relationships

Disadvantages:

- Higher ingestion cost
- Increased latency
- Potential inconsistency
- Risk of altering original information

Agentic chunking should preserve the original source text and maintain traceable mappings between generated chunks and source documents.

---

## 22. Comparison of Chunking Techniques

| Technique | Main Advantage | Best Suited For |
|---|---|---|
| Fixed-size | Simplicity | Initial baselines |
| Token-based | Token limit control | Embedding pipelines |
| Recursive | Natural boundaries | General documents |
| Sentence-based | Complete sentences | Articles |
| Semantic | Topic preservation | Complex narratives |
| Structure-aware | Document hierarchy | Manuals and reports |
| Parent-child | Precision with context | Long documents |
| Contextual | Resolves ambiguity | Enterprise documents |
| Late chunking | Broader contextual embeddings | Long-context retrieval |
| Agentic | Flexible grouping | Irregular documents |

A practical starting configuration for general-purpose RAG is:

- Structure-aware parsing
- Recursive token-based splitting
- Moderate overlap
- Heading and source metadata
- Retrieval evaluation against alternative configurations

---

# PART 3 — EMBEDDINGS

## 23. Understanding Embeddings

Computers cannot directly compare the semantic meaning of human language without converting information into computational representations.

Embeddings represent information as numerical vectors.

Consider three sentences.

A. "How can I reset my password?"

B. "I forgot my login credentials."

C. "The football match starts tomorrow."

An effective semantic embedding model should generally represent A and B as closer together than A and C.

Illustrative vectors:

    A = [0.82, 0.14, 0.67, 0.23]

    B = [0.79, 0.18, 0.64, 0.27]

    C = [0.11, 0.93, 0.08, 0.75]

These simplified values demonstrate the concept.

Real embedding models commonly generate vectors containing hundreds or thousands of dimensions.

---

## 24. Evolution of Text Representations

### 24.1 One-Hot Encoding

One-hot encoding represents each vocabulary word using a unique binary vector.

Vocabulary:

    [Python, Java, Machine, Learning]

Representations:

    Python   = [1, 0, 0, 0]
    Java     = [0, 1, 0, 0]
    Machine  = [0, 0, 1, 0]
    Learning = [0, 0, 0, 1]

Limitations:

- Large vector dimensions
- No explicit semantic relationships
- Inefficient for large vocabularies

### 24.2 Bag of Words

Bag of Words represents documents through word occurrence counts.

Example:

Document 1:

"Machine learning is useful."

Document 2:

"Deep learning is useful."

Bag of Words captures overlapping vocabulary.

However, it generally ignores word order and contextual meaning.

### 24.3 TF-IDF

TF-IDF stands for Term Frequency-Inverse Document Frequency.

It assigns importance to words based on:

- How frequently they occur in a document.
- How commonly they occur across the document collection.

Rare informative terms generally receive greater importance than common terms.

### Implementation

```python
from sklearn.feature_extraction.text import (
    TfidfVectorizer
)

documents = [
    "Machine learning models",
    "Deep learning neural networks",
    "Python programming language"
]

vectorizer = TfidfVectorizer()

vectors = vectorizer.fit_transform(documents)

print(vectorizer.get_feature_names_out())

print(vectors.toarray())
```

TF-IDF remains useful for lexical retrieval and baseline comparisons.

### 24.4 Word2Vec

Word2Vec learns dense word representations using surrounding words.

It contains two major architectures.

#### Continuous Bag of Words (CBOW)

Predicts a target word using surrounding context words.

#### Skip-Gram

Predicts surrounding context words using a target word.

Word2Vec captures useful semantic relationships.

However, standard Word2Vec assigns the same representation to a word regardless of its context.

### 24.5 GloVe

GloVe stands for Global Vectors for Word Representation.

It learns word embeddings using global word co-occurrence statistics.

Like traditional Word2Vec, GloVe generally produces static word representations.

### 24.6 Contextual Embeddings

Consider the following sentences.

"The bank approved my loan."

"The children sat near the river bank."

The word "bank" has different meanings.

Contextual embedding models generate representations influenced by surrounding tokens.

Transformer-based models such as BERT can distinguish these usages.

### 24.7 Sentence Embeddings

Sentence embedding models convert entire sentences or passages into fixed-dimensional vectors.

They are particularly useful for:

- Semantic search
- Document retrieval
- Clustering
- Duplicate detection
- Recommendation systems
- RAG

Popular model families include Sentence-BERT, BGE and E5.

---

## 25. How Transformer-Based Embedding Models Work

A typical Transformer-based embedding pipeline contains several stages.

    Input Text
         ↓
    Tokenization
         ↓
    Token Embeddings
         ↓
    Transformer Encoder
         ↓
    Contextual Token Representations
         ↓
    Pooling
         ↓
    Optional Normalization
         ↓
    Final Text Embedding

### 25.1 Tokenization

Tokenization divides text into smaller units.

Example:

    "Retrieval augmented generation"

A tokenizer may divide this into words or subword units.

Each token is assigned a numerical identifier.

### 25.2 Token Embeddings

Token identifiers are mapped to learned numerical representations.

These representations provide the initial input to the Transformer.

### 25.3 Self-Attention

Self-attention allows each token to incorporate information from other relevant tokens.

Consider:

"The developer fixed the bug because it caused application crashes."

Self-attention can help the model represent relationships between "it", "bug" and the surrounding words.

### 25.4 Transformer Encoder

Multiple Transformer layers process token representations.

Each layer can capture increasingly complex contextual relationships.

The output contains a contextual vector for each token.

### 25.5 Pooling

Pooling converts multiple token vectors into a single fixed-dimensional representation.

Popular pooling methods include:

- Mean pooling
- Max pooling
- CLS pooling
- Last-token pooling
- Weighted pooling

The appropriate pooling strategy depends on the embedding model and its training procedure.

---

## 26. Understanding Pooling Techniques

### 26.1 Mean Pooling

Mean pooling calculates the average representation of valid tokens.

Padding tokens are excluded using an attention mask.

Mean pooling is commonly used in sentence embedding models.

### 26.2 Max Pooling

Max pooling selects the maximum activation for each dimension across token representations.

It captures strongly activated features but may discard information distributed across multiple tokens.

### 26.3 CLS Pooling

Some Transformer models use a special classification token called CLS.

The representation of this token can be used as the sequence representation when the model has been trained appropriately.

### 26.4 Last-Token Pooling

Some decoder-based embedding models use the representation of the last valid token.

Through causal attention, the last token can incorporate information from preceding tokens.

### 26.5 Implementing Mean Pooling Using PyTorch

```python
import torch

import torch.nn.functional as F

from transformers import (
    AutoTokenizer,
    AutoModel
)

model_name = (
    "sentence-transformers/all-MiniLM-L6-v2"
)

tokenizer = AutoTokenizer.from_pretrained(
    model_name
)

model = AutoModel.from_pretrained(
    model_name
)

model.eval()

sentences = [
    "Machine learning is a branch of AI.",
    "Artificial intelligence enables automation."
]

inputs = tokenizer(
    sentences,
    padding=True,
    truncation=True,
    max_length=256,
    return_tensors="pt"
)

with torch.no_grad():

    outputs = model(**inputs)

token_embeddings = outputs.last_hidden_state

attention_mask = (
    inputs["attention_mask"]
    .unsqueeze(-1)
    .expand(token_embeddings.size())
    .float()
)

summed = torch.sum(
    token_embeddings * attention_mask,
    dim=1
)

counts = torch.clamp(
    attention_mask.sum(dim=1),
    min=1e-9
)

sentence_embeddings = summed / counts

sentence_embeddings = F.normalize(
    sentence_embeddings,
    p=2,
    dim=1
)

print(sentence_embeddings.shape)
```

Expected output:

```text
torch.Size([2, 384])
```

This implementation demonstrates how contextual token representations become normalized sentence embeddings.

Other embedding models may require different pooling methods, prefixes or additional transformations.

---

## 27. How Embedding Models Learn Semantic Similarity

A general-purpose Transformer encoder does not automatically produce high-quality embeddings for information retrieval.

Embedding models are often trained using objectives that encourage semantically related information to receive similar representations.

### 27.1 Contrastive Learning

Contrastive learning teaches a model to distinguish related examples from unrelated examples.

Consider a training dataset.

Query:

"How do I reset my password?"

Positive passage:

"Users can reset their passwords through email verification."

Negative passage:

"The office cafeteria opens at 9 AM."

The model learns to increase similarity between the query and positive passage while reducing similarity to irrelevant passages.

### 27.2 Hard Negative Mining

A hard negative is an incorrect passage that appears highly relevant.

Example:

Query:

"How do I reset my password?"

Positive:

"Select Forgot Password to receive a reset link."

Easy negative:

"The weather is sunny."

Hard negative:

"Users can change their account username in settings."

Hard negatives force the embedding model to learn finer distinctions between related concepts.

### 27.3 In-Batch Negatives

In-batch negative training uses other examples within a training batch as negative candidates.

This improves training efficiency by generating multiple comparisons from a single batch.

Care must be taken to avoid treating genuinely relevant passages as negatives.

### 27.4 Common Training Losses

- Contrastive Loss
- Triplet Loss
- Multiple Negatives Ranking Loss
- Cosine Similarity Loss
- InfoNCE Loss

These objectives are used to improve the organization of the embedding space for specific tasks.

---

## 28. Popular Embedding Models for RAG

| Model | Dimensions | Characteristics |
|---|---:|---|
| all-MiniLM-L6-v2 | 384 | Lightweight CPU baseline |
| all-mpnet-base-v2 | 768 | General semantic similarity |
| bge-small-en-v1.5 | 384 | Efficient English retrieval |
| bge-base-en-v1.5 | 768 | General English retrieval |
| bge-large-en-v1.5 | 1,024 | Larger English retrieval model |
| bge-m3 | 1,024 | Multilingual and multiple retrieval modes |
| e5-small-v2 | 384 | Lightweight English retrieval |
| e5-base-v2 | 768 | General English retrieval |
| e5-large-v2 | 1,024 | Larger English retrieval model |
| multilingual-e5-large | 1,024 | Multilingual retrieval |
| text-embedding-3-small | 1,536 default | Hosted embedding API |
| text-embedding-3-large | 3,072 default | Hosted embedding API |

Higher dimensionality does not automatically guarantee higher retrieval accuracy.

Model quality depends on:

- Training datasets
- Training objectives
- Domain compatibility
- Language support
- Input length
- Query formatting
- Pooling strategy
- Retrieval task

### Choosing an Embedding Model

For CPU-based learning:

- all-MiniLM-L6-v2
- bge-small-en-v1.5
- e5-small-v2

For stronger English retrieval experiments:

- bge-base-en-v1.5
- bge-large-en-v1.5
- e5-large-v2

For multilingual retrieval:

- bge-m3
- multilingual-e5-large

The final selection should be based on evaluation using the application's own documents and questions.

---

## 29. Symmetric and Asymmetric Semantic Search

### 29.1 Symmetric Search

Symmetric search compares inputs of similar length and purpose.

Example:

Query:

"How can I reset my password?"

Candidate:

"What should I do if I forget my password?"

Applications include:

- Duplicate question detection
- Sentence similarity
- Paraphrase identification

### 29.2 Asymmetric Search

Asymmetric search compares a short query against a longer document passage.

Example:

Query:

"Employee insurance eligibility"

Passage:

"All permanent employees become eligible for company-sponsored medical insurance after successfully completing ninety days of employment."

Asymmetric search is common in RAG applications.

Some embedding models require different instructions for queries and passages.

### E5 Implementation

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "intfloat/e5-small-v2"
)

queries = [
    "query: How can I reset my password?"
]

passages = [
    "passage: Users can reset passwords through email.",
    "passage: Employees receive annual leave."
]

query_embeddings = model.encode(
    queries,
    normalize_embeddings=True
)

document_embeddings = model.encode(
    passages,
    normalize_embeddings=True
)

scores = (
    query_embeddings
    @ document_embeddings.T
)

print(scores)
```

The query and passage prefixes follow the model's intended retrieval format.

Incorrect formatting can reduce retrieval performance.

---

## 30. Embedding Normalization

Normalization adjusts vector magnitude while preserving direction.

L2 normalization converts each nonzero vector into a vector with a length of one.

### Implementation

```python
import numpy as np

vector = np.array(
    [3.0, 4.0]
)

norm = np.linalg.norm(vector)

normalized_vector = vector / norm

print(normalized_vector)

print(np.linalg.norm(normalized_vector))
```

Output:

```text
[0.6 0.8]

1.0
```

Benefits:

- Enables cosine similarity through dot product
- Reduces the influence of vector magnitude
- Simplifies certain similarity calculations
- Supports consistent comparisons for cosine-based models

Normalization should match the embedding model's recommended similarity measure.

Models trained to use vector magnitude may lose useful information when normalized.

---

# PART 4 — VECTOR SIMILARITY AND SEARCH

## 31. Cosine Similarity

Cosine similarity measures how closely two vectors point in the same direction.

Common interpretation:

- 1 indicates identical directions.
- 0 indicates perpendicular directions.
- -1 indicates opposite directions.

Semantic embedding scores must be interpreted according to the model's actual score distribution.

### Implementation

```python
import numpy as np

from sklearn.metrics.pairwise import (
    cosine_similarity
)

a = np.array([[1, 2, 3]])

b = np.array([[2, 4, 6]])

score = cosine_similarity(a, b)

print(score)
```

Output:

```text
[[1.]]
```

The vectors have different magnitudes but the same direction.

Cosine similarity is widely used in semantic retrieval.

---

## 32. Euclidean Distance

Euclidean distance measures the straight-line distance between two vectors.

Smaller distances indicate closer representations.

### Implementation

```python
import numpy as np

a = np.array([1, 2, 3])

b = np.array([2, 4, 6])

distance = np.linalg.norm(a - b)

print(distance)
```

Output:

```text
3.7416573867739413
```

Euclidean distance considers both vector direction and magnitude.

---

## 33. Manhattan Distance

Manhattan distance calculates the total absolute difference between corresponding vector dimensions.

```python
import numpy as np

a = np.array([1, 2, 3])

b = np.array([2, 4, 6])

distance = np.sum(
    np.abs(a - b)
)

print(distance)
```

Output:

```text
6
```

Manhattan distance is useful in certain feature spaces but is less commonly selected for modern dense text retrieval.

---

## 34. Dot Product

Dot product measures vector alignment while accounting for vector magnitudes.

```python
import numpy as np

a = np.array([1, 2, 3])

b = np.array([2, 4, 6])

score = np.dot(a, b)

print(score)
```

Output:

```text
28
```

When both vectors are normalized, dot product produces cosine similarity.

---

## 35. Comparison of Similarity Measures

| Metric | Better Match | Magnitude Sensitive |
|---|---|---|
| Cosine Similarity | Higher | No |
| Euclidean Distance | Lower | Yes |
| Manhattan Distance | Lower | Yes |
| Dot Product | Higher | Yes |

For unit-normalized embeddings, cosine similarity, dot product and Euclidean distance produce equivalent nearest-neighbor rankings.

Their numerical scores remain different.

The selected similarity measure must match the embedding model and vector index configuration.

---

## 36. Exact Nearest-Neighbor Search

Suppose a knowledge base contains 10 million document embeddings.

A user submits a question.

The simplest retrieval method compares the query against every stored vector and selects the highest-scoring results.

This is called exact nearest-neighbor search or exhaustive search.

### Implementation

```python
import numpy as np

def exact_search(
    query_embedding,
    document_embeddings,
    k=5
):

    scores = (
        document_embeddings
        @ query_embedding
    )

    indices = np.argsort(-scores)[:k]

    return indices, scores[indices]
```

Advantages:

- Exact nearest-neighbor results
- Simple implementation
- Useful for benchmarking approximate indexes
- No index training required

Disadvantages:

- Computation increases with collection size
- High memory bandwidth requirements
- Potentially expensive at large scale

Exact nearest-neighbor accuracy refers to finding the nearest vectors according to the selected metric.

It does not guarantee that those vectors contain the correct answer.

---

## 37. Approximate Nearest-Neighbor Search (ANN)

Approximate Nearest-Neighbor Search improves search efficiency by examining a smaller portion of the vector collection.

The system attempts to identify highly similar vectors without comparing the query against every stored vector.

Popular ANN algorithms include:

- HNSW
- IVF
- Product Quantization-based search
- Locality-Sensitive Hashing
- Annoy
- DiskANN

ANN introduces a trade-off between:

- Search speed
- Memory usage
- Index construction time
- Retrieval recall

An ANN index may occasionally miss a vector that an exact search would retrieve.

This trade-off should be measured experimentally.

---

# PART 5 — VECTOR INDEXING ALGORITHMS

## 38. Flat Index

A Flat index stores vectors and performs exhaustive similarity search.

It is one of the simplest vector indexing methods.

### FAISS Implementation

```bash
pip install faiss-cpu
```

```python
import faiss
import numpy as np

dimension = 384

vectors = np.random.rand(
    1000,
    dimension
).astype("float32")

faiss.normalize_L2(vectors)

index = faiss.IndexFlatIP(dimension)

index.add(vectors)

query = np.random.rand(
    1,
    dimension
).astype("float32")

faiss.normalize_L2(query)

scores, indices = index.search(
    query,
    5
)

print(indices)

print(scores)
```

IndexFlatIP performs inner-product search.

Because the vectors are normalized, the returned scores correspond to cosine similarity.

IndexFlatL2 performs squared Euclidean distance search.

### When to Use Flat Index

- Small knowledge collections
- Learning applications
- Exact retrieval benchmarks
- Situations where maximum vector-search accuracy is required

---

## 39. Hierarchical Navigable Small World (HNSW)

HNSW is a graph-based approximate nearest-neighbor indexing algorithm.

It organizes vectors into a multilayer graph.

Each vector is represented as a node connected to neighboring vectors.

### 39.1 How HNSW Works

The upper layers contain fewer nodes and enable rapid navigation across distant regions.

The lower layers contain increasingly detailed connections.

During search:

1. Start at an entry point in the upper layer.
2. Move toward nodes closer to the query.
3. Descend into a lower layer.
4. Explore increasingly relevant neighbors.
5. Search the bottom layer for the final candidates.

This approach significantly reduces the number of vectors examined in many practical workloads.

### 39.2 Important HNSW Parameters

#### M

Controls the graph connectivity.

Higher M generally provides:

- More graph connections
- Better potential recall
- Increased memory consumption
- Greater construction cost

#### efConstruction

Controls the candidate search effort while building the graph.

Higher values can improve index quality while increasing indexing time.

#### efSearch

Controls the candidate search effort during retrieval.

Higher values generally improve recall while increasing search latency.

### 39.3 HNSW Implementation Using FAISS

```python
import faiss
import numpy as np

dimension = 384

vectors = np.random.rand(
    10000,
    dimension
).astype("float32")

faiss.normalize_L2(vectors)

index = faiss.IndexHNSWFlat(
    dimension,
    32,
    faiss.METRIC_INNER_PRODUCT
)

index.hnsw.efConstruction = 200

index.hnsw.efSearch = 64

index.add(vectors)

query = np.random.rand(
    1,
    dimension
).astype("float32")

faiss.normalize_L2(query)

scores, indices = index.search(
    query,
    5
)

print(indices)

print(scores)
```

### 39.4 Initial HNSW Configurations

| Parameter | Experimental Values |
|---|---|
| M | 16, 32, 48, 64 |
| efConstruction | 100, 200, 400 |
| efSearch | 32, 64, 128, 256 |

These parameters should be tuned according to dataset size, vector distribution, memory availability and latency requirements.

Advantages:

- Fast approximate retrieval
- Strong recall in many workloads
- Supports incremental insertion
- No separate clustering training phase

Disadvantages:

- Additional graph memory
- Expensive index construction
- Deletion and update behavior depends on implementation

---

## 40. Inverted File Index (IVF)

IVF organizes vectors into clusters.

Instead of searching the entire vector collection, it searches selected clusters that are closest to the query.

### 40.1 How IVF Works

Suppose we have one million vectors.

The index divides them into 1,000 clusters using a clustering algorithm such as K-Means.

Each cluster has a representative vector called a centroid.

During retrieval:

1. Compare the query with cluster centroids.
2. Identify the nearest clusters.
3. Search vectors inside selected clusters.
4. Return the highest-ranked results.

### 40.2 Important IVF Parameters

#### nlist

The number of clusters created during index training.

#### nprobe

The number of clusters searched during query processing.

Increasing nprobe generally improves recall while increasing retrieval latency.

### 40.3 IVF Implementation

```python
import faiss
import numpy as np

dimension = 384

vectors = np.random.rand(
    20000,
    dimension
).astype("float32")

faiss.normalize_L2(vectors)

nlist = 100

quantizer = faiss.IndexFlatIP(
    dimension
)

index = faiss.IndexIVFFlat(
    quantizer,
    dimension,
    nlist,
    faiss.METRIC_INNER_PRODUCT
)

index.train(vectors)

index.add(vectors)

index.nprobe = 10

query = np.random.rand(
    1,
    dimension
).astype("float32")

faiss.normalize_L2(query)

scores, indices = index.search(
    query,
    5
)

print(indices)
```

Advantages:

- Reduces the search space
- Adjustable speed and recall
- Suitable for large vector collections

Disadvantages:

- Requires representative training data
- Cluster boundaries can cause missed results
- Index quality can decline when data distribution changes considerably

---

## 41. Product Quantization (PQ)

Product Quantization reduces the memory required to store vectors.

Instead of storing every floating-point value directly, PQ represents subvectors through compact codes.

### 41.1 Why Is Compression Required?

Consider one million embeddings with 768 dimensions stored using float32.

Each dimension requires four bytes.

Approximate raw vector storage:

    1,000,000 × 768 × 4 bytes
    = 3.072 GB

For 100 million embeddings:

    100,000,000 × 768 × 4 bytes
    = 307.2 GB

This excludes metadata, original text, graph connections and other index overhead.

Large-scale vector retrieval can become expensive.

### 41.2 How Product Quantization Works

Consider a 384-dimensional vector.

Divide it into 48 subvectors.

Each subvector contains eight dimensions.

The system learns representative centroids for each subvector position.

Instead of storing all original floating-point values, it stores the identifiers of the nearest representative centroids.

With eight bits per subvector, each subvector requires one byte.

The resulting vector code occupies 48 bytes.

The original 384-dimensional float32 vector occupies 1,536 bytes.

This provides a theoretical 32-fold reduction in vector-code storage, excluding overhead and codebooks.

### 41.3 IVF-PQ Implementation

```python
import faiss
import numpy as np

dimension = 384

vectors = np.random.rand(
    30000,
    dimension
).astype("float32")

faiss.normalize_L2(vectors)

quantizer = faiss.IndexFlatIP(
    dimension
)

index = faiss.IndexIVFPQ(
    quantizer,
    dimension,
    100,
    48,
    8,
    faiss.METRIC_INNER_PRODUCT
)

index.train(vectors)

index.add(vectors)

index.nprobe = 10

query = np.random.rand(
    1,
    dimension
).astype("float32")

faiss.normalize_L2(query)

scores, indices = index.search(
    query,
    5
)

print(indices)
```

Advantages:

- Significant memory reduction
- Useful for large-scale retrieval
- Reduced vector storage costs

Disadvantages:

- Compression introduces approximation errors
- Requires index training
- Can reduce retrieval recall
- May require additional reranking

---

## 42. Scalar Quantization

Scalar Quantization reduces the precision used to represent individual vector components.

For example, float32 values may be converted into lower-precision representations.

| Representation | Storage Per Dimension |
|---|---:|
| Float32 | 4 bytes |
| Float16 | 2 bytes |
| Int8 | 1 byte |
| Binary | 1 bit |

Reducing precision can decrease memory consumption and improve certain search operations.

However, quantization may reduce the accuracy of similarity calculations.

A common optimization strategy is:

1. Retrieve candidates using compressed vectors.
2. Retrieve the original vectors for those candidates.
3. Recalculate their exact similarity.
4. Return the highest-ranked results.

This technique is known as rescoring or refinement.

---

## 43. DiskANN

DiskANN is a graph-based approach designed for large-scale approximate nearest-neighbor search using disk storage efficiently.

It is useful when the entire vector collection cannot fit comfortably into RAM.

DiskANN uses optimized graph navigation and storage access to reduce expensive disk operations.

Advantages:

- Supports large vector collections
- Reduces dependence on large RAM capacity
- Useful for SSD-backed retrieval

Limitations:

- More complex infrastructure
- Performance depends on storage hardware
- Requires careful caching and index configuration

---

## 44. Comparing Vector Indexing Algorithms

| Algorithm | Search | Memory | Training | Main Use |
|---|---|---|---|---|
| Flat | Exact | Raw vectors | No | Small collections |
| HNSW | Approximate | High | No clustering | Low-latency retrieval |
| IVF-Flat | Approximate | Moderate to high | Yes | Large collections |
| PQ | Approximate | Low | Yes | Vector compression |
| IVF-PQ | Approximate | Low | Yes | Large compressed indexes |
| DiskANN | Approximate | SSD-oriented | Index construction | Very large collections |

### Choosing an Index

For learning and small datasets:

- Flat index

For low-latency retrieval with sufficient memory:

- HNSW

For large vector collections with adjustable search coverage:

- IVF-Flat

For memory-constrained large-scale systems:

- IVF-PQ or other quantized indexes

For collections exceeding available memory:

- Disk-backed indexing approaches

The best index depends on measurable requirements.

---

# PART 6 — VECTOR DATABASES

## 45. What Is a Vector Database?

A vector database is a storage and retrieval system designed to manage high-dimensional vector representations.

A production vector database may provide:

- Vector storage
- Similarity search
- Metadata filtering
- Index creation
- Persistent storage
- Document updates
- Vector deletion
- Replication
- Distributed search
- Access management
- Backup and recovery

Different databases provide different capabilities.

### 45.1 Vector Database Record

A typical vector record contains:

```json
{
    "id": "document_101_chunk_05",
    "vector": [0.12, 0.83, 0.45],
    "payload": {
        "text": "Employees receive 24 paid leaves.",
        "source": "employee_handbook.pdf",
        "page": 14,
        "department": "HR",
        "version": 3,
        "tenant_id": "company_01"
    }
}
```

The vector is used for similarity retrieval.

The payload provides original content and descriptive information.

---

## 46. Popular Vector Databases

### 46.1 FAISS

Facebook AI Similarity Search is a library developed for efficient similarity search and clustering of dense vectors.

Features:

- Exact search
- HNSW
- IVF
- Product Quantization
- CPU and selected GPU indexes
- Local index persistence

Best suited for:

- Learning vector search
- Research
- Local applications
- Custom retrieval infrastructure

FAISS requires additional application logic for managing document metadata, authorization and database operations.

### 46.2 Chroma

Chroma is a vector database commonly used for AI application development.

Features:

- Simple Python interface
- Persistent storage
- Metadata filtering
- Embedding integration
- Local development

Best suited for:

- Learning RAG
- Prototyping
- Local document assistants

### 46.3 Qdrant

Qdrant is a vector database developed primarily in Rust.

Features include:

- HNSW indexing
- Payload filtering
- Dense and sparse retrieval
- Quantization
- Persistent storage
- Distributed deployment

Best suited for:

- Production-oriented RAG
- Metadata-intensive retrieval
- Hybrid search
- Self-hosted applications

### 46.4 Pinecone

Pinecone provides managed vector database infrastructure.

Features include:

- Managed scaling
- Metadata filtering
- Dense and sparse retrieval options
- Cloud-based deployment

Best suited for applications where teams prefer managed infrastructure.

### 46.5 Weaviate

Weaviate is a vector database supporting semantic and hybrid search.

Features include:

- Vector search
- BM25-based keyword search
- Hybrid retrieval
- Metadata management
- Model integrations

### 46.6 Milvus

Milvus is an open-source vector database designed for large-scale similarity search.

Features include:

- Distributed architecture
- Multiple indexing algorithms
- Large vector collections
- GPU-supported configurations
- Scalable retrieval

### 46.7 PostgreSQL with pgvector

pgvector adds vector storage and similarity search capabilities to PostgreSQL.

Features include:

- SQL integration
- Relational filtering
- Transactions
- HNSW indexing
- IVFFlat indexing
- Existing PostgreSQL ecosystem

It is a strong option when an application already stores business data in PostgreSQL.

Supabase also supports pgvector through PostgreSQL.

---

## 47. Vector Database Comparison

| Technology | Category | Suitable For |
|---|---|---|
| FAISS | Search library | Learning and custom search |
| Chroma | Vector database | Prototypes and local RAG |
| Qdrant | Vector database | Production and filtering |
| Pinecone | Managed vector database | Managed cloud applications |
| Weaviate | Vector database | Hybrid retrieval |
| Milvus | Vector database | Large-scale retrieval |
| pgvector | PostgreSQL extension | Relational and vector search |

For an AI engineer, a practical learning sequence is:

1. NumPy similarity search
2. FAISS
3. Chroma
4. Qdrant
5. PostgreSQL with pgvector

Understanding these technologies provides experience with both low-level vector search and production database integration.

---

## 48. Implementing ChromaDB

### Installation

```bash
pip install chromadb sentence-transformers
```

### Creating a Persistent Collection

```python
import chromadb

from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

client = chromadb.PersistentClient(
    path="./chroma_database"
)

collection = client.get_or_create_collection(
    name="employee_policies",
    metadata={"hnsw:space": "cosine"},
    embedding_function=None
)
```

### Adding Documents

```python
documents = [
    "Employees receive 24 paid leaves annually.",
    "Health insurance begins after 90 days.",
    "Employees can work remotely twice a week."
]

embeddings = model.encode(
    documents,
    normalize_embeddings=True
)

collection.upsert(
    ids=["1", "2", "3"],
    documents=documents,
    embeddings=embeddings.tolist(),
    metadatas=[
        {"category": "leave"},
        {"category": "insurance"},
        {"category": "remote_work"}
    ]
)
```

### Searching Documents

```python
question = "How many paid leaves are available?"

query_embedding = model.encode(
    [question],
    normalize_embeddings=True
)

results = collection.query(
    query_embeddings=query_embedding.tolist(),
    n_results=2
)

print(results["documents"])

print(results["distances"])
```

### Metadata Filtering

```python
results = collection.query(
    query_embeddings=query_embedding.tolist(),
    n_results=1,
    where={
        "category": "leave"
    }
)

print(results["documents"])
```

### Updating Documents

```python
updated_text = (
    "Employees receive 30 paid leaves annually."
)

updated_embedding = model.encode(
    [updated_text],
    normalize_embeddings=True
)

collection.update(
    ids=["1"],
    documents=[updated_text],
    embeddings=updated_embedding.tolist()
)
```

### Deleting Documents

```python
collection.delete(
    ids=["3"]
)
```

When document text changes, its embedding must also be regenerated.

Otherwise, the stored vector may represent outdated content.

---

## 49. Implementing Qdrant

### Installation

```bash
pip install qdrant-client sentence-transformers
```

### Creating a Collection

```python
from qdrant_client import QdrantClient

from qdrant_client.models import (
    VectorParams,
    Distance,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue
)

from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

client = QdrantClient(
    path="./qdrant_storage"
)

collection_name = "company_documents"

if not client.collection_exists(
    collection_name
):

    client.create_collection(
        collection_name=collection_name,
        vectors_config=VectorParams(
            size=384,
            distance=Distance.COSINE
        )
    )
```

### Inserting Vectors

```python
documents = [
    "Employees receive 24 paid leaves annually.",
    "Health insurance starts after 90 days.",
    "The engineering team uses Python."
]

vectors = model.encode(
    documents,
    normalize_embeddings=True
)

departments = [
    "HR",
    "HR",
    "Engineering"
]

points = []

for i, document in enumerate(documents):

    points.append(
        PointStruct(
            id=i,
            vector=vectors[i].tolist(),
            payload={
                "text": document,
                "department": departments[i]
            }
        )
    )

client.upsert(
    collection_name=collection_name,
    points=points
)
```

### Searching with Metadata Filters

```python
query = "When does medical insurance begin?"

query_vector = model.encode(
    query,
    normalize_embeddings=True
)

results = client.query_points(
    collection_name=collection_name,
    query=query_vector.tolist(),
    query_filter=Filter(
        must=[
            FieldCondition(
                key="department",
                match=MatchValue(
                    value="HR"
                )
            )
        ]
    ),
    limit=2
)

for point in results.points:

    print(point.payload["text"])

    print(point.score)
```

This example demonstrates local persistent vector storage and filtered semantic retrieval.

Production deployment can use a separate Qdrant server with appropriate authentication and access controls.

---

## 50. Implementing PostgreSQL with pgvector

pgvector enables relational and vector data to coexist within PostgreSQL.

### Enable the Extension

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### Create a Document Table

```sql
CREATE TABLE documents (
    id BIGSERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    source TEXT,
    page_number INTEGER,
    department TEXT,
    embedding VECTOR(384)
);
```

### Create an HNSW Index

```sql
CREATE INDEX documents_embedding_idx
ON documents
USING hnsw (
    embedding vector_cosine_ops
)
WITH (
    m = 16,
    ef_construction = 100
);
```

### Similarity Search

```sql
SELECT
    id,
    content,
    source,
    1 - (embedding <=> $1::vector)
        AS similarity
FROM documents
WHERE department = 'HR'
ORDER BY embedding <=> $1::vector
LIMIT 5;
```

Here, `$1` represents a bound query vector parameter.

### Important pgvector Operators

| Operator | Meaning |
|---|---|
| `<->` | Euclidean distance |
| `<=>` | Cosine distance |
| `<#>` | Negative inner product |
| `<+>` | Manhattan distance |

PostgreSQL is particularly useful when retrieval requires filtering by relational information such as organization, user permissions, document ownership, dates and product categories.

---

# PART 7 — COMPLETE INDEXING IMPLEMENTATION

## 51. Building a PDF Semantic Search Engine from Scratch

We will now combine the concepts covered in this blog into a complete document indexing and retrieval application.

The application will:

1. Load PDF documents.
2. Extract page-level text.
3. Clean the extracted information.
4. Divide text into token-aware chunks.
5. Preserve source metadata.
6. Generate embeddings.
7. Create a FAISS vector index.
8. Save the index locally.
9. Retrieve relevant document passages.
10. Display source names, page numbers and similarity scores.

This application implements the knowledge retrieval component of RAG.

The language model and advanced retrieval pipeline will be added in the next blog.

### 51.1 Project Structure

    rag_project/
    ├── documents/
    │   ├── handbook.pdf
    │   └── research.pdf
    ├── index/
    ├── build_index.py
    ├── search.py
    └── requirements.txt

### 51.2 Requirements

```text
pymupdf
sentence-transformers
faiss-cpu
numpy
langchain-text-splitters
transformers
```

### 51.3 Installation

```bash
python -m venv .venv
```

Windows activation:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 51.4 Building the Index

File: build_index.py

```python
import json
import re
import unicodedata

from pathlib import Path

import pymupdf
import faiss
import numpy as np

from sentence_transformers import SentenceTransformer

from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)

MODEL_NAME = (
    "sentence-transformers/all-MiniLM-L6-v2"
)

BASE = Path(__file__).resolve().parent

DOCUMENTS_DIR = BASE / "documents"

INDEX_DIR = BASE / "index"

INDEX_DIR.mkdir(exist_ok=True)


def clean_text(text):

    text = unicodedata.normalize("NFC", text)

    text = re.sub(
        r"[ \t]+",
        " ",
        text
    )

    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text
    )

    return text.strip()


def load_documents():

    documents = []

    for path in sorted(
        DOCUMENTS_DIR.glob("*.pdf")
    ):

        print("Loading:", path.name)

        with pymupdf.open(path) as pdf:

            for page_number, page in enumerate(
                pdf,
                start=1
            ):

                text = page.get_text(
                    "text",
                    sort=True
                )

                text = clean_text(text)

                if not text:

                    print(
                        "Empty page. OCR may be required:",
                        path.name,
                        page_number
                    )

                    continue

                documents.append({
                    "text": text,
                    "source": path.name,
                    "page": page_number
                })

    return documents


def create_chunks(documents, model):

    splitter = (
        RecursiveCharacterTextSplitter
        .from_huggingface_tokenizer(
            model.tokenizer,
            chunk_size=220,
            chunk_overlap=30,
            separators=[
                "\n\n",
                "\n",
                ". ",
                " ",
                ""
            ]
        )
    )

    chunks = []

    for document in documents:

        pieces = splitter.split_text(
            document["text"]
        )

        for number, piece in enumerate(pieces):

            tokens = model.tokenizer.encode(
                piece,
                add_special_tokens=True
            )

            if len(tokens) > model.max_seq_length:

                raise ValueError(
                    "Chunk exceeds embedding input limit"
                )

            chunks.append({
                "id": len(chunks),
                "text": piece,
                "source": document["source"],
                "page": document["page"],
                "chunk_number": number
            })

    return chunks


def main():

    model = SentenceTransformer(
        MODEL_NAME,
        device="cpu"
    )

    documents = load_documents()

    if not documents:

        raise ValueError(
            "No readable PDF documents found."
        )

    chunks = create_chunks(
        documents,
        model
    )

    if not chunks:

        raise ValueError(
            "No chunks were generated."
        )

    texts = [
        chunk["text"]
        for chunk in chunks
    ]

    print("Generating embeddings...")

    embeddings = model.encode(
        texts,
        batch_size=32,
        show_progress_bar=True,
        normalize_embeddings=True,
        convert_to_numpy=True
    )

    embeddings = np.ascontiguousarray(
        embeddings,
        dtype="float32"
    )

    dimension = embeddings.shape[1]

    index = faiss.IndexFlatIP(
        dimension
    )

    index.add(embeddings)

    faiss.write_index(
        index,
        str(INDEX_DIR / "documents.faiss")
    )

    metadata = {
        "model": MODEL_NAME,
        "dimension": dimension,
        "normalized": True,
        "chunks": chunks
    }

    with open(
        INDEX_DIR / "metadata.json",
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            metadata,
            file,
            ensure_ascii=False,
            indent=2
        )

    print("Pages processed:", len(documents))

    print("Chunks created:", len(chunks))

    print("Vectors stored:", index.ntotal)

    print("Embedding dimension:", dimension)

    print("Index created successfully.")


if __name__ == "__main__":

    main()
```

### 51.5 Implementing Semantic Search

File: search.py

```python
import json

from pathlib import Path

import faiss
import numpy as np

from sentence_transformers import SentenceTransformer


BASE = Path(__file__).resolve().parent

INDEX_DIR = BASE / "index"


class SemanticSearch:

    def __init__(self):

        self.index = faiss.read_index(
            str(
                INDEX_DIR / "documents.faiss"
            )
        )

        with open(
            INDEX_DIR / "metadata.json",
            encoding="utf-8"
        ) as file:

            metadata = json.load(file)

        self.chunks = metadata["chunks"]

        self.model = SentenceTransformer(
            metadata["model"],
            device="cpu"
        )

        if self.index.ntotal != len(self.chunks):

            raise ValueError(
                "Index and metadata mismatch."
            )

        if self.index.d != metadata["dimension"]:

            raise ValueError(
                "Embedding dimension mismatch."
            )

    def search(
        self,
        question,
        top_k=5,
        threshold=None
    ):

        if not question.strip():

            return []

        if top_k < 1:

            raise ValueError(
                "top_k must be positive."
            )

        query_embedding = self.model.encode(
            [question],
            normalize_embeddings=True,
            convert_to_numpy=True
        )

        query_embedding = np.ascontiguousarray(
            query_embedding,
            dtype="float32"
        )

        k = min(
            top_k,
            self.index.ntotal
        )

        scores, indices = self.index.search(
            query_embedding,
            k
        )

        results = []

        for score, index_id in zip(
            scores[0],
            indices[0]
        ):

            if index_id < 0:

                continue

            if (
                threshold is not None
                and score < threshold
            ):

                continue

            chunk = self.chunks[int(index_id)]

            results.append({
                "score": float(score),
                "text": chunk["text"],
                "source": chunk["source"],
                "page": chunk["page"],
                "chunk_id": chunk["id"]
            })

        return results


if __name__ == "__main__":

    engine = SemanticSearch()

    while True:

        question = input(
            "\nEnter your question: "
        )

        if question.lower() == "exit":

            break

        results = engine.search(
            question,
            top_k=3
        )

        if not results:

            print("No matching passages.")

            continue

        for rank, result in enumerate(
            results,
            start=1
        ):

            print("\nRank:", rank)

            print(
                "Similarity:",
                round(result["score"], 4)
            )

            print(
                "Source:",
                result["source"]
            )

            print(
                "Page:",
                result["page"]
            )

            print(
                "Content:",
                result["text"]
            )
```

### 51.6 Running the Application

Place text-readable PDF documents inside the documents directory.

Build the index:

```bash
python build_index.py
```

Start semantic search:

```bash
python search.py
```

Example question:

```text
What is the minimum attendance required
to appear for semester examinations?
```

Illustrative result:

```text
Rank: 1

Similarity: 0.8241

Source: academic_regulations.pdf

Page: 12

Content:
Students must maintain a minimum attendance
of 75% to appear for semester examinations.
```

Actual results depend on the documents and embedding model.

This application performs semantic search entirely on a local CPU after the required model has been downloaded.

Its page-level extraction can separate information crossing page boundaries, and scanned documents require an OCR extension.

---

# PART 8 — OPTIMIZATION AND PRODUCTION CONCEPTS

## 52. Optimizing the Indexing Pipeline

### 52.1 Batch Embedding

Generating embeddings individually introduces unnecessary processing overhead.

Inefficient implementation:

```python
embeddings = []

for text in documents:

    embedding = model.encode(text)

    embeddings.append(embedding)
```

Improved implementation:

```python
embeddings = model.encode(
    documents,
    batch_size=32,
    normalize_embeddings=True,
    show_progress_bar=True
)
```

Batch processing improves resource utilization.

The optimal batch size depends on available CPU, GPU memory, model size and input length.

### 52.2 Embedding Caching

Embedding generation can be expensive for large document collections.

Caching prevents unnecessary regeneration of unchanged content.

A cache key should account for:

- Source content
- Embedding model
- Model revision
- Preprocessing configuration
- Chunking configuration
- Embedding instructions

If any of these change, affected cached representations may need to be regenerated.

### 52.3 Incremental Indexing

Suppose a knowledge base contains 100,000 documents and only five documents change.

Reprocessing all 100,000 documents would waste resources.

An incremental indexing pipeline identifies changed content and updates only the affected records.

Workflow:

1. Detect added, updated and deleted documents.
2. Identify affected chunks.
3. Generate embeddings for new or changed chunks.
4. Remove obsolete vectors.
5. Insert updated vectors.
6. Update metadata.
7. Verify index consistency.

### 52.4 Document Versioning

Consider two documents.

Policy version 1:

"Employees receive 20 paid leaves."

Policy version 2:

"Employees receive 24 paid leaves."

If both versions remain searchable without version information, the system may retrieve contradictory evidence.

Useful metadata includes:

```json
{
    "document_id": "leave_policy",
    "version": 2,
    "status": "active",
    "effective_date": "2026-01-01",
    "department": "HR"
}
```

Applications should distinguish current policies from historical policies.

Historical versions may remain available when users explicitly ask historical questions and have permission to access them.

---

## 53. Embedding Model Migration

Suppose a RAG application initially uses all-MiniLM-L6-v2 with 384-dimensional embeddings.

Later, the development team decides to use BGE-Large with 1,024-dimensional embeddings.

The existing vectors cannot be directly compared with the new query embeddings.

Even when two models produce the same number of dimensions, their embedding spaces may differ.

A safe migration process involves:

1. Preserve the existing index.
2. Create a new index for the new embedding model.
3. Regenerate document embeddings.
4. Evaluate both indexes using identical questions.
5. Compare retrieval quality, memory and latency.
6. Switch application traffic to the improved index.
7. Retain rollback capability until migration is verified.

This approach reduces deployment risk.

---

## 54. Estimating Vector Storage Requirements

Vector storage depends heavily on:

- Number of chunks
- Embedding dimensions
- Numerical precision
- Indexing algorithm
- Metadata size
- Replication configuration

Approximate raw float32 vector storage:

| Vectors | 384 Dimensions | 768 Dimensions | 1,536 Dimensions |
|---:|---:|---:|---:|
| 10,000 | 15.36 MB | 30.72 MB | 61.44 MB |
| 100,000 | 153.6 MB | 307.2 MB | 614.4 MB |
| 1 million | 1.536 GB | 3.072 GB | 6.144 GB |
| 10 million | 15.36 GB | 30.72 GB | 61.44 GB |
| 100 million | 153.6 GB | 307.2 GB | 614.4 GB |

These values use decimal storage units and exclude index overhead.

For a CPU-based development machine with approximately 16 GB of RAM, lightweight 384-dimensional embedding models and moderate-sized indexes are practical starting points.

---

## 55. Evaluating and Optimizing Indexing Configurations

An AI engineer should evaluate indexing decisions experimentally.

Consider the following configurations.

| Configuration | Chunk Size | Overlap | Embedding Model | Index |
|---|---:|---:|---|---|
| A | 128 | 16 | MiniLM | Flat |
| B | 220 | 30 | MiniLM | Flat |
| C | 220 | 30 | BGE-Small | Flat |
| D | 220 | 30 | BGE-Small | HNSW |
| E | 450 | 50 | BGE-Base | HNSW |

These configurations are examples for controlled experiments.

To understand the effect of an individual change, vary one component at a time.

Evaluation metrics should include:

- Recall@K
- Precision@K
- Hit Rate@K
- Mean Reciprocal Rank
- Index construction time
- Query latency
- Storage consumption
- Memory utilization
- Embedding throughput

### 55.1 Evaluating ANN Recall

Approximate vector search should also be compared with exact vector search.

```python
import numpy as np

def evaluate_ann_recall(
    exact_index,
    approximate_index,
    query_vectors,
    k=10
):

    if k > exact_index.ntotal:

        raise ValueError(
            "k exceeds collection size"
        )

    _, exact_ids = exact_index.search(
        query_vectors,
        k
    )

    _, approximate_ids = approximate_index.search(
        query_vectors,
        k
    )

    recalls = []

    for exact, approximate in zip(
        exact_ids,
        approximate_ids
    ):

        exact_set = set(exact)

        approximate_set = {
            i for i in approximate
            if i >= 0
        }

        matches = (
            exact_set
            & approximate_set
        )

        recalls.append(
            len(matches) / k
        )

    return float(np.mean(recalls))
```

This measures how frequently the approximate index retrieves the same neighbors as exact search.

Both indexes must use the same vectors, identifiers and similarity metric.

ANN recall measures approximation quality.

Document retrieval recall measures whether the retrieved passages contain the evidence required to answer a question.

These metrics answer different engineering questions.

---

## 56. Common Mistakes in RAG Indexing

### Mistake 1 — Embedding Entire Documents

Large documents may contain multiple unrelated topics and exceed input limits.

Solution:

Use meaningful chunks with preserved metadata.

### Mistake 2 — Ignoring Embedding Token Limits

A chunk may contain 1,000 tokens while the embedding model processes only 256.

Solution:

Use the appropriate tokenizer and validate chunk lengths.

### Mistake 3 — Excessive Chunk Overlap

Highly overlapping chunks may dominate retrieval results.

Solution:

Tune overlap and remove redundant results.

### Mistake 4 — Losing Metadata

Retrieved information may become difficult to verify.

Solution:

Preserve page numbers, document identifiers, headings and versions.

### Mistake 5 — Selecting Embeddings Based Only on Model Size

Larger models may increase latency without improving domain-specific retrieval.

Solution:

Benchmark multiple embedding models using representative questions.

### Mistake 6 — Using Incorrect Similarity Measures

Using an incompatible distance measure can reduce retrieval quality.

Solution:

Follow the embedding model's recommended similarity configuration.

### Mistake 7 — Mixing Different Embedding Models

Vectors produced by incompatible models cannot be reliably compared.

Solution:

Maintain separate versioned indexes.

### Mistake 8 — Ignoring Deleted Documents

Deleted knowledge may remain retrievable through old vectors or caches.

Solution:

Synchronize source deletions with vector indexes, metadata stores and caches.

### Mistake 9 — Ignoring Access Permissions

A user may retrieve information belonging to another organization or department.

Solution:

Apply server-enforced authorization and permission-aware retrieval.

### Mistake 10 — Selecting ANN Parameters Without Evaluation

An extremely fast index may miss important passages.

Solution:

Measure recall, latency and memory usage against an exact-search baseline.

---

# PART 9 — INTERVIEW PREPARATION

## 57. Important Interview Questions and Answers

### Q1. What is chunking in RAG?

Chunking divides large documents into smaller meaningful passages that can be embedded, indexed and retrieved independently.

### Q2. Why is chunking required?

Chunking improves retrieval granularity, manages model input limits and reduces irrelevant context during generation.

### Q3. What is the ideal chunk size?

There is no universal chunk size. It depends on document structure, embedding model input limits, query complexity and retrieval evaluation.

### Q4. What is chunk overlap?

Chunk overlap is shared content between consecutive chunks that helps preserve information near chunk boundaries.

### Q5. Which chunking technique is best?

Recursive and structure-aware chunking provide strong general-purpose baselines. Semantic and parent-child chunking can improve specific workloads when evaluation demonstrates their benefits.

### Q6. What is semantic chunking?

Semantic chunking identifies changes in meaning and divides documents into topically coherent passages.

### Q7. What is parent-child retrieval?

Parent-child retrieval searches smaller child passages and returns larger associated parent sections for additional context.

### Q8. What is late chunking?

Late chunking processes a longer document through a contextual embedding model before pooling token representations into individual chunk embeddings.

### Q9. What is an embedding?

An embedding is a numerical vector representation that captures useful relationships between pieces of information.

### Q10. How are embeddings generated?

Text is tokenized, processed through a neural network and converted into contextual token representations. A pooling or projection operation produces the final embedding.

### Q11. What is the difference between Word2Vec and Transformer embeddings?

Traditional Word2Vec creates static word representations. Transformer-based contextual embeddings incorporate surrounding text to represent different meanings.

### Q12. What is contrastive learning?

Contrastive learning trains an embedding model to represent related examples closer together and unrelated examples farther apart.

### Q13. What are hard negatives?

Hard negatives are irrelevant examples that closely resemble relevant examples. They help train models to distinguish subtle semantic differences.

### Q14. What is embedding dimensionality?

Embedding dimensionality is the number of numerical components in an embedding vector.

### Q15. Are higher-dimensional embeddings always better?

No. Higher dimensions increase storage and computation requirements. Retrieval quality depends on model training and task compatibility.

### Q16. What is embedding normalization?

Normalization scales vectors to a consistent length. Unit normalization enables cosine similarity calculations through dot product.

### Q17. What is the difference between cosine similarity and Euclidean distance?

Cosine similarity compares vector direction. Euclidean distance measures straight-line distance and considers magnitude.

### Q18. What is a vector database?

A vector database stores and retrieves vector representations while supporting operations such as similarity search, metadata filtering and persistence.

### Q19. What is the difference between FAISS and a vector database?

FAISS is a vector similarity search and indexing library. A vector database typically adds persistent data management, filtering, updates, access management and deployment capabilities.

### Q20. What is exact nearest-neighbor search?

Exact nearest-neighbor search compares the query against all candidate vectors to identify the exact closest results according to the selected metric.

### Q21. What is ANN?

Approximate Nearest-Neighbor Search improves retrieval efficiency by searching a reduced portion of the vector collection, potentially sacrificing some nearest-neighbor recall.

### Q22. How does HNSW work?

HNSW organizes vectors into a multilayer graph and navigates through neighboring vectors to identify approximate nearest neighbors efficiently.

### Q23. What are the important HNSW parameters?

M controls graph connectivity.

efConstruction controls index construction search effort.

efSearch controls query-time search effort.

### Q24. How does IVF work?

IVF divides vectors into clusters and searches only selected clusters that are closest to the query.

### Q25. What is the difference between nlist and nprobe?

nlist determines the number of clusters created.

nprobe determines how many clusters are searched during retrieval.

### Q26. What is Product Quantization?

Product Quantization divides vectors into subvectors and represents them using compact learned codes to reduce memory consumption.

### Q27. What is the difference between HNSW and IVF?

HNSW uses graph navigation.

IVF uses clustering and selected cluster searches.

HNSW typically consumes additional graph memory, while IVF requires representative clustering training data.

### Q28. What happens when an embedding model changes?

The affected document embeddings generally need to be regenerated and stored in a compatible index.

### Q29. How do you update a RAG knowledge base efficiently?

Use incremental indexing, document versioning, embedding caching, stable identifiers and synchronization of changed or deleted documents.

### Q30. How would you optimize a RAG system containing millions of documents?

I would evaluate document quality, chunking strategies and embedding models, then benchmark ANN indexes such as HNSW and IVF. I would consider quantization, batching, metadata filtering, incremental indexing and distributed storage according to measured requirements.

### Q31. How do you determine whether retrieval failure comes from the embedding model or vector index?

Compare approximate retrieval against exact vector search first.

If exact retrieval finds relevant evidence but ANN misses it, index configuration may be responsible.

If both methods fail, investigate document extraction, chunking, query representation and embedding quality.

### Q32. Why should source metadata be stored alongside embeddings?

Metadata enables citations, filtering, document versioning, access control, auditing and targeted updates.

### Q33. What is the difference between semantic search and RAG?

Semantic search retrieves information based on meaning.

RAG combines retrieval with a generative model that uses the retrieved information to produce a response.

### Q34. How would you handle scanned PDFs in a RAG pipeline?

Use OCR or a suitable document understanding model, preserve page and layout information, validate extraction quality and then perform chunking and indexing.

### Q35. How do you choose a vector database for production?

I consider dataset size, latency requirements, retrieval recall, metadata filtering, update frequency, deployment environment, operational complexity, scalability, security and total cost.

---
