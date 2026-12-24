---
title: "MCP Server and Client Development"
description: "Build MCP servers and clients with the Python SDK, FastMCP, Gradio, and Hugging Face."
category: "MCP"
tags: ["MCP", "Python", "FastMCP"]
---

## 1. MCP Software Development Kit (SDK)

An MCP SDK provides libraries and abstractions for building MCP servers and clients without manually implementing JSON-RPC communication.

The SDK handles:

- Connection management
- Protocol initialization
- Capability negotiation
- Tool registration and discovery
- Input validation
- Message serialization
- Error handling
- Transport management

MCP SDKs are available for Python, TypeScript, Java, Kotlin, C# and other languages.

## 2. FastMCP

FastMCP is a high-level framework for building MCP applications using Python functions, decorators and type annotations.

The official MCP Python SDK includes a FastMCP implementation. A separate standalone FastMCP package also exists with additional features and its own API.

This blog uses the official Python SDK's v1 interface.

### Installation

```bash
python -m venv .venv
```

Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

```bash
pip install "mcp[cli]>=1.9,<2"
```

### Important Components

| Component | Purpose |
|---|---|
| FastMCP | Creates an MCP server |
| @mcp.tool() | Registers executable functions |
| @mcp.resource() | Registers readable data |
| @mcp.prompt() | Registers prompt templates |
| ClientSession | Manages client-server communication |
| Context | Provides request-specific information |
| mcp.run() | Starts server execution |

# 3. Building an MCP Server

An MCP server exposes Python functions as standardized capabilities that AI applications can discover and use.

File: server.py

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("MathAssistant")


@mcp.tool()
def add(a: float, b: float) -> float:
    """Add two numbers."""
    return a + b


@mcp.tool()
def multiply(a: float, b: float) -> float:
    """Multiply two numbers."""
    return a * b


@mcp.tool()
def divide(a: float, b: float) -> float:
    """Divide one number by another."""

    if b == 0:
        raise ValueError("Cannot divide by zero")

    return a / b


if __name__ == "__main__":
    mcp.run(transport="stdio")
```

FastMCP automatically generates tool definitions using:

- Function name
- Parameter names
- Python type hints
- Function docstrings
- Return annotations

The AI application uses these definitions to understand each tool.

# 4. Tool Schema and Input Validation

Tool schemas describe the arguments accepted by a tool.

Consider the following function.

```python
@mcp.tool()
def add(a: float, b: float) -> float:
    """Add two numbers."""
    return a + b
```

Its simplified input schema is:

```json
{
    "name": "add",
    "description": "Add two numbers.",
    "inputSchema": {
        "type": "object",
        "properties": {
            "a": {"type": "number"},
            "b": {"type": "number"}
        },
        "required": ["a", "b"]
    }
}
```

## Pydantic Validation

Pydantic enables additional validation constraints.

```python
from typing import Annotated

from pydantic import Field

@mcp.tool()
def calculate_discount(
    price: Annotated[float, Field(gt=0)],
    discount: Annotated[
        float,
        Field(ge=0, le=100)
    ]
) -> float:
    """Calculate the discounted product price."""

    return price * (1 - discount / 100)
```

| Constraint | Meaning |
|---|---|
| gt | Greater than |
| ge | Greater than or equal |
| lt | Less than |
| le | Less than or equal |
| min_length | Minimum length |
| max_length | Maximum length |

Input validation prevents invalid arguments from reaching business logic.

# 5. Structured Tool Outputs

Structured outputs allow applications to process tool results programmatically.

```python
from pydantic import BaseModel

class SalaryResult(BaseModel):

    basic_salary: float
    bonus: float
    total_salary: float


@mcp.tool()
def calculate_salary(
    salary: float,
    bonus: float
) -> SalaryResult:
    """Calculate total salary."""

    return SalaryResult(
        basic_salary=salary,
        bonus=bonus,
        total_salary=salary + bonus
    )
```

Example structured result:

```json
{
    "basic_salary": 50000,
    "bonus": 10000,
    "total_salary": 60000
}
```

Benefits:

- Predictable response formats
- Automatic validation
- Easier downstream processing
- Reliable multi-tool workflows

# 6. Implementing MCP Resources

Resources expose readable information through URIs.

## Static Resources

```python
@mcp.resource("company://leave-policy")
def leave_policy() -> str:
    """Return the company leave policy."""

    return "Employees receive 24 paid leaves annually."
```

## Dynamic Resource Templates

```python
employees = {
    "101": "Rahul - AI Engineer",
    "102": "Priya - Data Scientist"
}

@mcp.resource("employee://records/{employee_id}")
def employee_record(employee_id: str) -> str:
    """Retrieve an employee record."""

    return employees.get(
        employee_id,
        "Employee not found"
    )
```

Example URI:

```text
employee://records/101
```

Expected content:

```text
Rahul - AI Engineer
```

Dynamic resources are useful for retrieving records, documents, configurations and application-specific information.

Production resource handlers must verify access permissions.

# 7. Implementing MCP Prompts

MCP prompts provide reusable instructions for standardized AI workflows.

```python
@mcp.prompt()
def code_review(code: str) -> str:
    """Review Python source code."""

    return f"""
    Review the following Python code.

    Identify:
    - Logical errors
    - Performance issues
    - Security problems
    - Code quality improvements

    Code:
    {code}
    """
```

When a client requests this prompt, the server returns prepared prompt messages.

The host can then supply those messages to an LLM.

MCP prompt registration does not automatically execute the language model.

# 8. Building an MCP Client

An MCP client connects to a server, discovers its capabilities and invokes operations.

Add the resource and prompt examples above before the `mcp.run()` block in server.py.

File: client.py

```python
import asyncio
import sys

from pathlib import Path

from mcp import ClientSession
from mcp import StdioServerParameters

from mcp.client.stdio import stdio_client


async def main():

    server = StdioServerParameters(
        command=sys.executable,
        args=[
            str(Path(__file__).with_name("server.py"))
        ]
    )

    async with stdio_client(server) as (read, write):

        async with ClientSession(
            read, write
        ) as session:

            await session.initialize()

            tools = await session.list_tools()

            for tool in tools.tools:
                print(tool.name)
                print(tool.description)

            result = await session.call_tool(
                "add",
                arguments={
                    "a": 10,
                    "b": 20
                }
            )

            print(result.content)


if __name__ == "__main__":
    asyncio.run(main())
```

Run:

```bash
python client.py
```

Expected calculation result:

```text
30.0
```

The SDK returns this value inside an MCP result object.

## Client Execution Process

| Operation | Purpose |
|---|---|
| StdioServerParameters | Defines server startup configuration |
| stdio_client() | Launches the server and opens communication streams |
| ClientSession() | Creates a protocol session |
| initialize() | Negotiates protocol capabilities |
| list_tools() | Discovers available tools |
| call_tool() | Executes a selected tool |
| async with | Manages connection cleanup |

The STDIO client automatically launches the server subprocess.

# 9. Accessing Resources and Prompts Through the Client

The following operations run inside an initialized ClientSession.

## Discover Resources

```python
resources = await session.list_resources()

for resource in resources.resources:
    print(resource.uri)
```

## Read a Resource

```python
from pydantic import AnyUrl

result = await session.read_resource(
    AnyUrl("company://leave-policy")
)

print(result.contents)
```

## Discover Resource Templates

```python
templates = await session.list_resource_templates()

print(templates.resourceTemplates)
```

## Discover Prompts

```python
prompts = await session.list_prompts()

for prompt in prompts.prompts:
    print(prompt.name)
```

## Retrieve a Prompt

```python
result = await session.get_prompt(
    "code_review",
    arguments={
        "code": "print('Hello World')"
    }
)

print(result.messages)
```

# 10. Asynchronous Programming in MCP

MCP applications frequently communicate with external APIs, databases and multiple servers.

Asynchronous programming allows applications to perform other operations while waiting for input/output tasks.

## Important Python Keywords

| Keyword | Purpose |
|---|---|
| async def | Defines an asynchronous function |
| await | Waits for an asynchronous operation |
| asyncio.run() | Executes the event loop |
| asyncio.gather() | Executes multiple asynchronous operations concurrently |
| async with | Manages asynchronous resources |

## Parallel Tool Execution

```python
results = await asyncio.gather(

    session.call_tool(
        "add",
        {"a": 10, "b": 20}
    ),

    session.call_tool(
        "multiply",
        {"a": 5, "b": 6}
    )

)

for result in results:
    print(result.content)
```

Concurrent execution is useful when tool operations are independent.

Dependent operations must follow their required execution order.

# 11. Asynchronous MCP Tools

MCP supports asynchronous tool functions for network and database operations.

```bash
pip install httpx
```

```python
import httpx

@mcp.tool()
async def get_repository(
    owner: str,
    repo: str
) -> dict:
    """Retrieve public GitHub repository details."""

    url = f"https://api.github.com/repos/{owner}/{repo}"

    async with httpx.AsyncClient(
        timeout=15
    ) as client:

        response = await client.get(url)

        response.raise_for_status()

        data = response.json()

        return {
            "name": data["name"],
            "stars": data["stargazers_count"],
            "language": data["language"]
        }
```

The tool connects an MCP application to an existing REST API.

# 12. MCP Context and Progress Reporting

Context provides request-specific capabilities during tool execution.

It supports:

- Logging
- Progress reporting
- Request information
- Resource access
- Session interaction

```python
import asyncio

from mcp.server.fastmcp import Context

@mcp.tool()
async def process_documents(
    ctx: Context
) -> str:
    """Process five sample documents."""

    for i in range(5):

        await asyncio.sleep(1)

        await ctx.report_progress(
            progress=i + 1,
            total=5
        )

    return "Processing completed"
```

Progress reporting requires appropriate client support and a progress token.

It is useful for document indexing, large file processing and long-running AI operations.

# 13. Error Handling in MCP

Two important error categories exist.

## Protocol Errors

Errors related to MCP communication.

Examples:

- Invalid JSON
- Unknown protocol method
- Invalid request structure
- Unsupported operation

## Tool Execution Errors

Errors occurring during the execution of a tool.

Examples:

- Division by zero
- Database connection failure
- Missing document
- External API timeout

Client-side handling:

```python
try:

    result = await session.call_tool(
        "divide",
        {"a": 10, "b": 0}
    )

    if result.isError:
        print("Tool execution failed")
        print(result.content)

    else:
        print(result.content)

except Exception as error:

    print("Communication failure:", error)
```

## Timeout Handling

```python
try:

    result = await asyncio.wait_for(
        session.call_tool(
            "add",
            {"a": 10, "b": 20}
        ),
        timeout=10
    )

except asyncio.TimeoutError:

    print("Operation timed out")
```

Retries should be limited. Operations with side effects require duplicate prevention before retrying.

# 14. Streamable HTTP Server

Streamable HTTP enables MCP servers to operate as network-accessible services.

## Server Implementation

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP(
    "RemoteMathServer",
    host="127.0.0.1",
    port=8000
)

@mcp.tool()
def square(number: float) -> float:
    """Calculate the square of a number."""

    return number ** 2


if __name__ == "__main__":

    mcp.run(transport="streamable-http")
```

Default MCP endpoint:

```text
http://127.0.0.1:8000/mcp
```

## HTTP Client Implementation

```python
import asyncio

from mcp import ClientSession

from mcp.client.streamable_http import (
    streamablehttp_client
)


async def main():

    url = "http://127.0.0.1:8000/mcp"

    async with streamablehttp_client(
        url
    ) as (read, write, _):

        async with ClientSession(
            read, write
        ) as session:

            await session.initialize()

            result = await session.call_tool(
                "square",
                arguments={"number": 12}
            )

            print(result.content)


asyncio.run(main())
```

Unlike STDIO, the HTTP server runs independently and must be started before the client connects.

# 15. MCP Inspector

MCP Inspector is a development and debugging tool for testing MCP servers without connecting an LLM.

## Running MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

For the Python SDK development environment:

```bash
mcp dev server.py
```

## Testing Capabilities

| Feature | Purpose |
|---|---|
| Tools | Discover and execute functions |
| Resources | Retrieve resource content |
| Prompts | Inspect prompt templates |
| Notifications | Monitor server notifications |
| Request history | Inspect protocol messages |
| Metadata | Inspect server capabilities |

MCP Inspector helps isolate protocol and server problems before introducing AI model behaviour.

# 16. Gradio MCP Integration

Gradio enables developers to expose Python functions through both a graphical web interface and an MCP server.

A single function can serve human users and AI applications.

```bash
pip install "gradio[mcp]"
```

```python
import gradio as gr

def letter_counter(
    text: str,
    letter: str
) -> int:
    """Count occurrences of a letter in text."""

    if len(letter) != 1:
        raise ValueError("Enter one letter")

    return text.lower().count(letter.lower())


demo = gr.Interface(
    fn=letter_counter,
    inputs=["text", "text"],
    outputs="number",
    title="Letter Counter"
)

demo.launch(mcp_server=True)
```

The important configuration is:

```python
mcp_server=True
```

Gradio automatically:

- Creates a web interface.
- Converts the function into an MCP tool.
- Generates input schemas.
- Exposes an MCP endpoint.
- Handles protocol communication.

## Gradio vs FastMCP

| Feature | FastMCP | Gradio MCP |
|---|---|---|
| Primary purpose | MCP application development | Interactive AI applications |
| Built-in web interface | No | Yes |
| Tools | Supported | Supported |
| Custom resources and prompts | Direct support | More limited |
| Protocol customization | Greater control | Simplified integration |
| Best suited for | Custom MCP services | AI demos and model serving |

# 17. Hugging Face Course Project — Sentiment Analysis MCP Server

Sentiment analysis identifies the emotional orientation of text.

The Hugging Face MCP course demonstrates how to expose a sentiment analysis function through Gradio and MCP.

## Sentiment Metrics

| Metric | Range | Meaning |
|---|---|---|
| Polarity | -1 to 1 | Negative to positive |
| Subjectivity | 0 to 1 | Objective to subjective |

## Installation

```bash
pip install "gradio[mcp]" textblob
```

## Complete Implementation

File: app.py

```python
import json
import gradio as gr

from textblob import TextBlob


def sentiment_analysis(text: str) -> str:
    """
    Analyze the sentiment of English text.

    Args:
        text: Customer feedback or other English text.

    Returns:
        JSON containing polarity, subjectivity
        and sentiment classification.
    """

    if not text.strip():
        raise ValueError("Text cannot be empty")

    sentiment = TextBlob(text).sentiment

    polarity = sentiment.polarity

    if polarity > 0:
        assessment = "Positive"

    elif polarity < 0:
        assessment = "Negative"

    else:
        assessment = "Neutral"

    return json.dumps({
        "polarity": round(polarity, 3),
        "subjectivity": round(
            sentiment.subjectivity, 3
        ),
        "assessment": assessment
    })


demo = gr.Interface(
    fn=sentiment_analysis,
    inputs=gr.Textbox(
        label="Enter customer feedback"
    ),
    outputs=gr.Textbox(
        label="Sentiment result"
    ),
    title="Sentiment Analysis MCP Server",
    api_name="sentiment_analysis"
)


if __name__ == "__main__":

    demo.launch(mcp_server=True)
```

Run:

```bash
python app.py
```

Web interface:

```text
http://127.0.0.1:7860
```

Streamable HTTP endpoint in compatible Gradio versions:

```text
http://127.0.0.1:7860/gradio_api/mcp/
```

Legacy SSE endpoint used in the original course:

```text
http://127.0.0.1:7860/gradio_api/mcp/sse
```

Use the endpoint and transport supported by the installed Gradio version.

Example input:

```text
I love this product.
```

Illustrative output:

```json
{
    "polarity": 0.5,
    "subjectivity": 0.6,
    "assessment": "Positive"
}
```

TextBlob provides a lightweight sentiment baseline. Transformer-based sentiment models can improve performance on suitable datasets.

# 18. Connecting MCP with Hugging Face smolagents

smolagents is a Hugging Face framework for building AI agents.

Its MCP integration allows agents to discover and use externally hosted tools.

## Installation

```bash
pip install "smolagents[mcp]"
```

## Discover Available Tools

```python
from smolagents import MCPClient

server = {
    "url": "http://127.0.0.1:7860/gradio_api/mcp/",
    "transport": "streamable-http"
}

with MCPClient(server) as tools:

    for tool in tools:

        print(tool.name)

        print(tool.description)
```

## Connect an LLM

```python
import os

from smolagents import (
    MCPClient,
    InferenceClientModel,
    ToolCallingAgent
)

model = InferenceClientModel(
    model_id="Qwen/Qwen2.5-72B-Instruct",
    token=os.environ["HF_TOKEN"]
)

server = {
    "url": "http://127.0.0.1:7860/gradio_api/mcp/",
    "transport": "streamable-http"
}

with MCPClient(server) as tools:

    agent = ToolCallingAgent(
        tools=list(tools),
        model=model,
        max_steps=4
    )

    result = agent.run(
        "Use the sentiment analysis tool to "
        "analyze this review: "
        "The product is excellent."
    )

    print(result)
```

This example requires a Hugging Face token and an available inference provider supporting the selected model and tool calling. Hosted inference may incur charges.

## Execution Workflow

1. MCPClient connects to the sentiment server.
2. The client discovers available tools.
3. Tool definitions are supplied to the LLM.
4. The LLM selects a sentiment analysis tool.
5. MCP executes the tool.
6. The result returns to the agent.
7. The LLM generates the final explanation.

# 19. Direct MCP Client vs LLM-Based MCP Client

| Feature | Direct MCP Client | LLM-Based Client |
|---|---|---|
| Tool selection | Developer-defined | Model-selected |
| Arguments | Programmatically supplied | Model-generated |
| Natural-language reasoning | No | Yes |
| Execution predictability | Higher | Variable |
| LLM inference cost | None | Depends on model |
| Suitable for | Fixed workflows | Dynamic AI agents |

A direct client is suitable when the required operation is already known.

An LLM-based client is useful when the application must interpret user intent and dynamically select tools.

# 20. Connecting Multiple MCP Servers

A single AI application can consume tools from multiple MCP servers.

```python
from smolagents import MCPClient

servers = [
    {
        "url": "http://127.0.0.1:8000/mcp",
        "transport": "streamable-http"
    },
    {
        "url": "http://127.0.0.1:7860/gradio_api/mcp/",
        "transport": "streamable-http"
    }
]

with MCPClient(servers) as tools:

    for tool in tools:
        print(tool.name)
```

A production application may combine:

- GitHub MCP Server
- Database MCP Server
- RAG MCP Server
- Web Search MCP Server
- Sentiment Analysis MCP Server

Each server can be developed, deployed and maintained independently.

# 21. Integrating an Existing RAG Application with MCP

An existing RAG retrieval engine can be exposed through an MCP server.

```python
from mcp.server.fastmcp import FastMCP

from rag_engine import AdvancedRAG

mcp = FastMCP("KnowledgeAssistant")

documents = [
    "Employees receive 24 annual paid leaves.",
    "Health insurance begins after 90 days.",
    "Employees can work remotely twice a week."
]

rag = AdvancedRAG(documents)


@mcp.tool()
def search_documents(query: str) -> list[dict]:
    """Retrieve relevant company documents."""

    return rag.retrieve(query)


@mcp.tool()
def answer_question(question: str) -> dict:
    """Answer a question using company documents."""

    return rag.ask(question)


if __name__ == "__main__":

    mcp.run(transport="stdio")
```

This example reuses the AdvancedRAG class from the RAG learning series.

Two integration strategies are possible.

| Strategy | Responsibility |
|---|---|
| Retrieval-only tool | MCP returns passages and the host LLM generates the answer |
| Complete RAG tool | MCP server retrieves documents and generates the answer |

Retrieval-only integration can avoid unnecessary additional LLM calls when the host already has a capable language model.

# 22. MCP Development Best Practices

| Technique | Benefit |
|---|---|
| Descriptive tool names | Better tool selection |
| Clear docstrings | Improved model understanding |
| Type annotations | Automatic schema generation |
| Pydantic validation | Reliable arguments |
| Structured outputs | Predictable processing |
| Async functions | Efficient I/O operations |
| Timeouts | Prevent indefinite execution |
| Limited retries | Control repeated failures |
| Connection cleanup | Prevent resource leaks |
| Access control | Protect sensitive information |
| Logging | Simplify debugging |
| Tool descriptions with limitations | Reduce incorrect usage |

# 23. Important Interview Questions

### 1. What is FastMCP?

FastMCP is a high-level framework that simplifies MCP server development using Python functions, decorators and type annotations.

### 2. How does an MCP server generate tool schemas?

It uses function signatures, parameter names, type annotations, validation constraints and docstrings.

### 3. What does ClientSession do?

It manages initialization, protocol communication, capability discovery and operation execution between the client and server.

### 4. Why is asynchronous programming used in MCP?

It enables efficient handling of concurrent network requests, database operations and external tool calls.

### 5. What is the difference between list_tools() and call_tool()?

list_tools() discovers available tools. call_tool() executes a selected tool with supplied arguments.

### 6. How does an LLM select an MCP tool?

The host provides tool definitions to the language model. The model interprets the user request and proposes an appropriate tool with structured arguments.

### 7. What is MCP Inspector?

A debugging application used to inspect MCP capabilities, execute tools and analyze communication without requiring an LLM.

### 8. Can MCP work without an LLM?

Yes. A direct MCP client can discover and execute tools programmatically.

### 9. How does Gradio support MCP?

Gradio automatically exposes compatible application functions as MCP tools when MCP server support is enabled.

### 10. What is the difference between STDIO and Streamable HTTP clients?

STDIO clients typically launch local server processes. Streamable HTTP clients connect to independently running HTTP services.

### 11. How do you handle MCP tool failures?

Use input validation, structured errors, exception handling, timeouts, bounded retries and logging.

### 12. How can multiple MCP servers be connected to one agent?

Create separate server connections, discover their tools and provide the authorized tools to the agent.

### 13. What is the purpose of structured tool outputs?

They provide predictable, machine-readable results that simplify validation and downstream processing.

### 14. Can an existing machine learning model become an MCP tool?

Yes. Its inference function can be registered using FastMCP or exposed through Gradio MCP integration.

### 15. How would you integrate MCP into an existing AI application?

Identify external capabilities, expose them through MCP servers, connect clients, discover tools, integrate them with the LLM and enforce validation, permissions and execution monitoring.