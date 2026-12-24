---
title: "Integrating MCP with AI Agents and Multi-Agent Systems"
description: "Connect MCP to AI agents, agent frameworks, memory, and multi-agent workflows."
category: "MCP"
tags: ["MCP", "AI Agents", "Hugging Face"]
---

## 1. MCP with AI Agents

An AI agent uses a language model to understand goals, make decisions, select tools and execute tasks.

MCP provides standardized access to the external capabilities required by the agent.

| Component | Responsibility |
|---|---|
| LLM | Reasoning and decision-making |
| AI Agent | Planning and task execution |
| MCP Client | Communication with servers |
| MCP Server | Exposing external capabilities |
| Memory | Preserving relevant information |
| Evaluator | Verifying results |

Example:

User — "Analyze customer reviews, calculate average sentiment and generate a report."

The agent can use:

- Database MCP Server — Retrieve reviews.
- Sentiment MCP Server — Analyze sentiment.
- Calculator MCP Server — Calculate averages.
- File System MCP Server — Save the report.

The agent coordinates these operations according to the user's goal and permissions.

# 2. MCP Agent Execution Loop

An MCP-enabled agent commonly follows an iterative execution loop.

1. Receive the user request.
2. Discover available MCP tools.
3. Provide tool definitions to the LLM.
4. Select an appropriate tool.
5. Validate arguments and permissions.
6. Execute the tool.
7. Return the result to the LLM.
8. Determine whether additional operations are required.
9. Generate the final response.

This resembles the ReAct architecture.

## ReAct — Reasoning and Acting

ReAct combines decision-making, action execution and observations.

| Stage | Purpose |
|---|---|
| Reasoning | Determine the next required operation |
| Action | Select and invoke a tool |
| Observation | Process the tool result |
| Iteration | Continue until the goal is achieved |

MCP standardizes communication during the action and observation stages.

# 3. Tool Selection and Tool Calling

When connected to multiple MCP servers, the agent receives tool definitions containing:

- Tool name
- Description
- Input schema
- Required arguments
- Optional output schema

Example model-generated tool request:

```json
{
    "name": "sentiment_analysis",
    "arguments": {
        "text": "The product is excellent."
    }
}
```

The host converts this request into an MCP operation.

```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
        "name": "sentiment_analysis",
        "arguments": {
            "text": "The product is excellent."
        }
    }
}
```

The MCP server executes the function and returns the result.

## Improving Tool Selection

- Use descriptive tool names.
- Provide precise docstrings.
- Define explicit argument types.
- Avoid overlapping tool responsibilities.
- Expose only relevant and authorized tools.
- Provide clear error messages.

Poor tool descriptions can cause incorrect tool selection even when the underlying function works correctly.

# 4. MCP with LangChain

LangChain provides abstractions for connecting language models, external tools and AI agents.

MCP integration converts discoverable MCP tools into LangChain-compatible tools.

## Installation

```bash
pip install "langchain[mcp]" langchain-ollama
```

## Connecting a Remote MCP Server

This example uses the sentiment analysis server developed in Blog 2.

```python
import asyncio

from langchain.agents import create_agent
from langchain.mcp import MCPAdapter
from langchain_ollama import ChatOllama


async def main():

    model = ChatOllama(
        model="llama3.2:3b",
        temperature=0
    )

    url = "http://127.0.0.1:7860/gradio_api/mcp/"

    async with MCPAdapter(url) as adapter:

        tools = await adapter.list_tools()

        agent = create_agent(
            model=model,
            tools=tools
        )

        result = await agent.ainvoke({
            "messages": [
                {
                    "role": "user",
                    "content": (
                        "Use the sentiment tool to analyze: "
                        "This product is excellent."
                    )
                }
            ]
        })

        print(result["messages"][-1].content)


asyncio.run(main())
```

The Gradio server and local Ollama service must be running. The selected model must support tool calling.

## LangChain MCP Components

| Component | Purpose |
|---|---|
| MCPAdapter | Connect MCP servers |
| list_tools() | Discover available tools |
| ChatOllama | Connect a local LLM |
| create_agent() | Create a tool-calling agent |
| ainvoke() | Execute the agent asynchronously |

Older implementations commonly use the separate langchain-mcp-adapters package and MultiServerMCPClient. Newer LangChain releases provide MCPAdapter directly.

# 5. Multi-Server MCP Integration

Multi-server integration allows an AI agent to access multiple independent services through one application.

Example configuration:

```python
import sys

from pathlib import Path

from langchain.mcp import MCPAdapter

config = {
    "mcpServers": {
        "calculator": {
            "command": sys.executable,
            "args": [
                str(Path("server.py").resolve())
            ]
        },
        "sentiment": {
            "url": (
                "http://127.0.0.1:7860/"
                "gradio_api/mcp/"
            )
        }
    }
}
```

Discover tools from both servers:

```python
async def discover_tools():

    async with MCPAdapter(config) as adapter:

        tools = await adapter.list_tools()

        for tool in tools:

            print(tool.name)
            print(tool.description)
```

The calculator server uses STDIO, while the sentiment server uses Streamable HTTP.

Server-specific prefixes help prevent naming conflicts between tools.

## Multi-Server Use Cases

| Application | MCP Servers |
|---|---|
| Research assistant | Search, RAG, document storage |
| Coding assistant | GitHub, documentation, testing |
| Business analyst | SQL, spreadsheets, reporting |
| Personal assistant | Calendar, email, task management |
| Enterprise AI | CRM, ERP, knowledge base |

# 6. MCP with LangGraph

LangGraph is a framework for building stateful, conditional and iterative AI workflows.

It is useful when an agent requires controlled execution instead of unrestricted tool selection.

## Core Components

| Component | Meaning |
|---|---|
| State | Shared workflow information |
| Node | Individual processing operation |
| Edge | Connection between operations |
| Conditional Edge | Decision-based execution path |
| ToolNode | Executes requested tools |
| Checkpointer | Saves workflow state |
| Interrupt | Pauses execution for external input |
| START | Workflow entry point |
| END | Workflow termination |

## MCP Agent Architecture

```mermaid
flowchart TD
    A[User Request] --> B[LLM Agent]
    B --> C{Tool required?}
    C -->|Yes| D[MCP Tool Execution]
    D --> E[Tool Result]
    E --> B
    C -->|No| F[Final Response]
```

## Implementation

```bash
pip install langgraph "langchain[mcp]" langchain-ollama
```

```python
import asyncio

from langgraph.graph import (
    StateGraph,
    MessagesState,
    START
)

from langgraph.prebuilt import (
    ToolNode,
    tools_condition
)

from langchain.mcp import MCPAdapter

from langchain_ollama import ChatOllama


async def main():

    model = ChatOllama(
        model="llama3.2:3b",
        temperature=0
    )

    url = "http://127.0.0.1:7860/gradio_api/mcp/"

    async with MCPAdapter(url) as adapter:

        tools = await adapter.list_tools()

        model_with_tools = model.bind_tools(tools)

        async def agent(state: MessagesState):

            response = await model_with_tools.ainvoke(
                state["messages"]
            )

            return {"messages": [response]}

        graph = StateGraph(MessagesState)

        graph.add_node("agent", agent)

        graph.add_node("tools", ToolNode(tools))

        graph.add_edge(START, "agent")

        graph.add_conditional_edges(
            "agent",
            tools_condition
        )

        graph.add_edge("tools", "agent")

        app = graph.compile()

        result = await app.ainvoke(
            {
                "messages": [
                    (
                        "user",
                        "Use the sentiment tool to analyze: "
                        "The service was disappointing."
                    )
                ]
            },
            config={"recursion_limit": 10}
        )

        print(result["messages"][-1].content)


asyncio.run(main())
```

## Understanding the Execution

- bind_tools() provides tool definitions to the model.
- MessagesState maintains conversation messages.
- tools_condition checks whether a tool was requested.
- ToolNode executes requested tools.
- The result returns to the agent.
- The workflow terminates when no additional tool is requested.
- recursion_limit prevents indefinitely repeating graph steps.

# 7. LangChain vs LangGraph vs smolagents

| Feature | LangChain | LangGraph | smolagents |
|---|---|---|---|
| Main purpose | LLM application development | Stateful workflows | Lightweight agents |
| MCP integration | Supported | Through compatible tools | Supported |
| Conditional execution | Supported | Strong control | Agent-driven |
| Persistent state | Supported through underlying components | Core capability | Custom integrations |
| Multi-agent workflows | Supported | Highly customizable | Supported |
| Human approval | Supported | Interrupts | Custom handling |
| Best suited for | Standard AI applications | Complex agentic systems | Lightweight AI agents |

For learning, understand direct MCP clients first, followed by smolagents, LangChain and LangGraph.

# 8. MCP with Hugging Face smolagents

Hugging Face provides two important agent implementations.

## ToolCallingAgent

Uses structured tool calls to execute registered functions.

```python
from smolagents import (
    MCPClient,
    ToolCallingAgent,
    InferenceClientModel
)

import os

model = InferenceClientModel(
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
        max_steps=5
    )

    result = agent.run(
        "Use the sentiment tool to analyze "
        "the text: I love this application."
    )

    print(result)
```

## CodeAgent

Generates Python code to coordinate available tools and process intermediate results.

```python
from smolagents import CodeAgent

with MCPClient(server) as tools:

    agent = CodeAgent(
        tools=list(tools),
        model=model,
        max_steps=5
    )

    result = agent.run(
        "Analyze two reviews and compare "
        "their sentiment scores."
    )

    print(result)
```

Code-generating agents require controlled execution environments and restricted permissions.

## ToolCallingAgent vs CodeAgent

| Feature | ToolCallingAgent | CodeAgent |
|---|---|---|
| Action format | Structured arguments | Generated Python |
| Execution | Registered tools | Python execution environment |
| Flexibility | Defined operations | Custom computational logic |
| Security management | Relatively simpler | Requires stronger isolation |
| Suitable for | API workflows | Data processing and calculations |

# 9. Hugging Face.js and MCP

Hugging Face.js enables JavaScript and TypeScript applications to interact with AI models and MCP services.

Important packages:

| Package | Purpose |
|---|---|
| @huggingface/inference | Model inference |
| @huggingface/mcp-client | Hugging Face MCP integration |
| @modelcontextprotocol/sdk | Official MCP TypeScript SDK |

## JavaScript MCP Client

Install the official SDK:

```bash
npm install @modelcontextprotocol/sdk@1
```

File: client.mjs

```javascript
import { Client } from
  "@modelcontextprotocol/sdk/client/index.js";

import { StreamableHTTPClientTransport } from
  "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({
    name: "sentiment-client",
    version: "1.0.0"
});

const transport = new StreamableHTTPClientTransport(
    new URL(
        "http://127.0.0.1:7860/gradio_api/mcp/"
    )
);

await client.connect(transport);

try {
    const result = await client.listTools();

    console.log(result.tools);

    const tool = result.tools.find(
        t => t.name === "sentiment_analysis"
    );

    if (!tool) {
        throw new Error("Sentiment tool unavailable");
    }

    const response = await client.callTool({
        name: tool.name,
        arguments: {
            text: "This application is excellent."
        }
    });

    console.log(response.content);

} finally {
    await client.close();
}
```

Run:

```bash
node client.mjs
```

This demonstrates MCP interoperability.

A server implemented in Python can communicate with a client implemented in JavaScript through the same protocol.

The discovered tool name must match the name exposed by the Gradio server.

# 10. MCP with Agentic RAG

Traditional RAG follows a predefined retrieval and generation pipeline.

Agentic RAG allows an agent to decide:

- Whether retrieval is necessary.
- Which knowledge base to search.
- Which retrieval technique to use.
- Whether available evidence is sufficient.
- Whether additional retrieval is required.

MCP allows retrieval systems to be exposed as independent tools.

## Implementation

```python
from mcp.server.fastmcp import FastMCP

from rag_engine import AdvancedRAG

mcp = FastMCP("RAGServer")

documents = [
    "Employees receive 24 paid leaves annually.",
    "Insurance begins after 90 days.",
    "Remote work is allowed twice a week."
]

rag = AdvancedRAG(documents)


@mcp.tool()
def retrieve_documents(
    query: str
) -> list[dict]:
    """Retrieve relevant company policy passages."""

    return rag.retrieve(query)


@mcp.tool()
def answer_from_documents(
    question: str
) -> dict:
    """Generate an answer using company documents."""

    return rag.ask(question)


if __name__ == "__main__":

    mcp.run(transport="stdio")
```

This example reuses the AdvancedRAG class from the RAG series.

## Agentic RAG Workflow

```mermaid
flowchart TD
    A[Question] --> B[Query Analysis]
    B --> C[Select MCP Retriever]
    C --> D[Retrieve Evidence]
    D --> E{Evidence sufficient?}
    E -->|Yes| F[Generate Answer]
    E -->|No| G[Rewrite Query]
    G --> H{Retry available?}
    H -->|Yes| C
    H -->|No| I[Report Missing Evidence]
    F --> J[Verify Citations]
```

MCP makes the same retrieval engine reusable across multiple AI applications.

# 11. MCP with Multi-Agent Systems

A multi-agent system contains specialized agents that collaborate to achieve a common objective.

Each agent can access different MCP tools according to its responsibilities.

## Example — AI Research System

| Agent | Responsibility | MCP Tools |
|---|---|---|
| Planner | Divide the objective | Workflow tools |
| Research Agent | Collect information | Search and research APIs |
| RAG Agent | Retrieve supporting evidence | Vector database |
| Analyst | Analyze information | SQL and calculators |
| Critic | Verify claims | Evidence verification |
| Writer | Generate reports | Document creation |

## Multi-Agent Architectures

### Supervisor Architecture

A central supervisor assigns tasks to specialized agents and combines their results.

### Sequential Architecture

Agents execute tasks in a predefined order.

### Parallel Architecture

Independent agents execute simultaneously.

### Hierarchical Architecture

A top-level agent delegates work to specialized teams containing additional agents.

### Decentralized Architecture

Agents coordinate through direct communication and shared protocols.

MCP provides access to tools within these architectures.

# 12. MCP and A2A Integration

A2A stands for Agent-to-Agent Protocol.

It enables independent agents to discover one another, exchange messages, delegate tasks and return results.

## Core A2A Components

| Component | Purpose |
|---|---|
| Agent Card | Describes agent identity and capabilities |
| Skills | Defines supported operations |
| Task | Represents delegated work |
| Message | Exchanges information |
| Artifact | Represents generated output |
| Task Status | Tracks execution progress |

## MCP vs A2A

| Feature | MCP | A2A |
|---|---|---|
| Communication | Application to capability provider | Agent to agent |
| Main purpose | Tool and context access | Agent collaboration |
| Discovery | Tools, resources and prompts | Agent cards and skills |
| Execution | Tool invocation | Task delegation |
| Output | Tool results and context | Messages and artifacts |

## Combined Architecture

```mermaid
flowchart TD
    U[User] --> S[Supervisor Agent]
    S -->|A2A| R[Research Agent]
    S -->|A2A| A[Analysis Agent]
    S -->|A2A| W[Writing Agent]
    R -->|MCP| M1[Search Server]
    A -->|MCP| M2[Database Server]
    W -->|MCP| M3[Document Server]
```

A2A manages collaboration between agents.

MCP connects each agent to its required external capabilities.

# 13. MCP with Memory Systems

AI agents commonly use three categories of memory.

| Memory | Purpose | Storage |
|---|---|---|
| Short-term | Current conversation and execution state | RAM or checkpoints |
| Long-term | Persistent experiences and knowledge | Vector database or SQL |
| Episodic | Previous tasks, decisions and outcomes | Structured experience records |

An MCP server can expose persistent memory operations.

```python
@mcp.tool()
def retrieve_experience(query: str) -> list:
    """Retrieve relevant previous experiences."""

    return memory.search(query)


@mcp.tool()
def store_experience(
    task: str,
    result: str,
    feedback: str
) -> str:
    """Store an evaluated task experience."""

    memory.save({
        "task": task,
        "result": result,
        "feedback": feedback
    })

    return "Experience stored"
```

Here, `memory` represents an existing storage implementation.

Useful memory records include:

- Original task
- Selected strategy
- Tools used
- Execution results
- Evaluation scores
- Identified failures
- Verified improvements

Persistent memory can improve future workflows through experience retrieval. It does not automatically modify the underlying model's weights.

# 14. Self-Improving AI Agents with MCP

A self-improving agent uses evaluation and stored feedback to improve future task execution.

Consider a research agent that repeatedly retrieves unreliable information.

The system can:

1. Execute research using MCP tools.
2. Evaluate source quality and correctness.
3. Identify unsupported claims.
4. Store verified failure information.
5. Retrieve relevant experience during future tasks.
6. Select an improved retrieval strategy.
7. Compare the new result against previous performance.

Experimental configurations:

| Configuration | Purpose |
|---|---|
| Single agent | Establish baseline performance |
| Multi-agent without memory | Measure collaboration benefits |
| Multi-agent with memory | Measure experience-based improvement |

Use identical models, tasks and total token budgets.

Compare:

- Answer accuracy
- Citation support
- Task completion rate
- Retry count
- Execution time
- Token consumption

This architecture is applicable to self-improving multi-agent projects such as Evo.

# 15. MCP Server Deployment Using Hugging Face Spaces

Hugging Face Spaces allows developers to host interactive AI applications and expose remote MCP services.

Use the sentiment analysis application developed in Blog 2.

## Project Structure

```text
mcp-sentiment/
├── app.py
├── requirements.txt
└── README.md
```

## Step 1 — Create requirements.txt

```text
gradio[mcp]
textblob
```

## Step 2 — Configure README.md

```yaml
---
title: MCP Sentiment Analyzer
sdk: gradio
app_file: app.py
---
```

## Step 3 — Enable MCP

The application must launch with:

```python
if __name__ == "__main__":
    demo.launch(mcp_server=True)
```

## Step 4 — Create a Hugging Face Space

1. Open https://huggingface.co/new-space
2. Enter the Space name.
3. Select Gradio SDK.
4. Select available hardware and review pricing.
5. Create the Space.
6. Upload the project files.
7. Wait for the build to complete.

## Step 5 — Access the Deployed MCP Server

Example application URL:

```text
https://username-mcp-sentiment.hf.space
```

Streamable HTTP endpoint:

```text
https://username-mcp-sentiment.hf.space/gradio_api/mcp/
```

Legacy SSE endpoint:

```text
https://username-mcp-sentiment.hf.space/gradio_api/mcp/sse
```

Use the actual URL and supported transport displayed by the deployed application.

## Step 6 — Connect the Deployed Server

```python
from smolagents import MCPClient

server = {
    "url": (
        "https://username-mcp-sentiment.hf.space/"
        "gradio_api/mcp/"
    ),
    "transport": "streamable-http"
}

with MCPClient(server) as tools:

    for tool in tools:
        print(tool.name)
```

The MCP server can now be accessed remotely by compatible authorized applications.

# 16. Connecting MCP Servers to IDEs

AI-powered IDEs can use MCP servers to extend coding capabilities.

## Local Server Configuration

Example configuration for hosts supporting `mcpServers`:

```json
{
    "mcpServers": {
        "calculator": {
            "command": "python",
            "args": [
                "C:\\Projects\\MCP\\server.py"
            ]
        }
    }
}
```

## Remote Server Configuration

```json
{
    "mcpServers": {
        "sentiment": {
            "url": "https://username-mcp-sentiment.hf.space/gradio_api/mcp/"
        }
    }
}
```

Configuration formats vary between Claude Desktop, Cursor, VS Code and other MCP hosts.

Use a trusted server and the correct Python interpreter for local integrations.

# 17. MCP Agent Optimization

| Problem | Optimization |
|---|---|
| Incorrect tool selection | Improve tool descriptions |
| Too many available tools | Dynamic tool filtering |
| High token consumption | Reduce unnecessary schemas |
| Slow independent operations | Concurrent execution |
| Repeated requests | Permission-aware caching |
| Infinite execution loops | Maximum step limits |
| Invalid arguments | Pydantic validation |
| Unavailable servers | Timeouts and controlled retries |
| Large tool responses | Pagination and filtering |
| Incorrect final answers | Evidence verification |
| Sensitive operations | Human approval |
| Duplicate tool names | Server-specific namespaces |

# 18. Important Interview Questions

### 1. How does MCP work with AI agents?

MCP exposes external capabilities through standardized servers. Agents discover these capabilities and select appropriate tools to execute tasks.

### 2. How does LangChain integrate MCP?

LangChain adapters discover MCP tools and convert them into compatible tools that can be supplied to language models and agents.

### 3. Why use LangGraph with MCP?

LangGraph provides explicit control over state, conditional execution, retries, human approval and multi-step workflows.

### 4. What is ToolNode?

ToolNode is a LangGraph component that executes tool calls requested by a language model and returns their results to the workflow.

### 5. What is bind_tools()?

It supplies tool definitions to a compatible language model, enabling structured tool-call generation.

### 6. Can one agent connect to multiple MCP servers?

Yes. Each server can provide specialized capabilities through separate client connections.

### 7. What is the difference between ToolCallingAgent and CodeAgent?

ToolCallingAgent generates structured tool requests. CodeAgent generates executable Python code to coordinate tools and calculations.

### 8. How does MCP enable Agentic RAG?

It exposes retrieval engines as discoverable tools that agents can select, invoke, evaluate and reuse dynamically.

### 9. What is the difference between MCP and A2A?

MCP connects AI applications with external capabilities. A2A enables independent agents to communicate and delegate tasks.

### 10. How can MCP support self-improving agents?

MCP can expose memory, evaluation and feedback services that agents use to retrieve previous experiences and improve future decisions.

### 11. Does MCP provide persistent memory?

MCP can expose external memory systems. Persistent storage and memory management must be implemented separately.

### 12. How do you prevent infinite agent loops?

Use execution limits, retry budgets, token limits, explicit termination conditions and workflow monitoring.

### 13. How do you deploy an MCP server remotely?

Host a compatible MCP server using a network transport such as Streamable HTTP, configure authentication and connect authorized clients using its endpoint.

### 14. How do you reduce MCP agent latency?

Use concurrent independent operations, caching, efficient tool selection, connection reuse and smaller tool responses.

### 15. How would you design an MCP-based multi-agent system?

Use specialized agents managed through an orchestration framework, provide each agent with authorized MCP tools, maintain shared workflow state, evaluate intermediate results and verify final outputs.