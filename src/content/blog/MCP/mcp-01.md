---
title: "Model Context Protocol (MCP) — Fundamentals and Architecture"
description: "Learn MCP fundamentals, architecture, protocol primitives, and security."
category: "MCP"
tags: ["MCP", "AI Agents", "Protocols"]
---

## 1. What Is MCP?

Model Context Protocol (MCP) is an open standard introduced by Anthropic in November 2024 that enables AI applications to communicate with external tools, data sources and services through a standardized interface.

MCP is commonly described as the USB-C of AI applications.

It allows AI applications to interact with:

- Databases
- File systems
- GitHub repositories
- External APIs
- Web search engines
- Vector databases
- Gmail and Slack
- Enterprise applications

Example:

User — "Find the latest GitHub issues, summarize them and create a report."

An MCP-enabled application can discover the available tools, retrieve GitHub issues, process the information using an LLM and create the report.

MCP provides the communication standard connecting these components.

# 2. Why Do We Need MCP?

## The M × N Integration Problem

Consider three AI applications connecting to five external services.

AI applications:

- Claude
- Cursor
- Custom AI Agent

External services:

- GitHub
- Gmail
- PostgreSQL
- Slack
- Google Drive

Without a shared integration standard, each application may require a separate integration with every service.

3 × 5 = 15 potential integrations.

With MCP, each application implements MCP client support and each service exposes an MCP server.

3 + 5 = 8 standardized implementations.

This is known as transforming the M × N integration problem into an M + N integration model.

## Benefits of MCP

- Standardized communication
- Reusable integrations
- Dynamic tool discovery
- Language-independent implementation
- Reduced integration complexity
- Interoperability between AI applications
- Modular application development
- Extensibility

Service-specific authentication and business logic are still required.

# 3. MCP Architecture

MCP follows a client-server architecture consisting of three primary components.

1. MCP Host
2. MCP Client
3. MCP Server

## 3.1 MCP Host

The host is the AI application that manages user interactions, language models and external connections.

Responsibilities:

- Process user requests
- Manage LLM interactions
- Create MCP clients
- Manage permissions
- Coordinate tool execution
- Generate final responses

Examples:

- Claude Desktop
- Claude Code
- Cursor
- VS Code with MCP support
- Custom LangChain applications
- Custom AI agents

## 3.2 MCP Client

The MCP client is a component inside the host that communicates with a specific MCP server.

Responsibilities:

- Establish connections
- Negotiate protocol capabilities
- Discover available tools
- Send requests
- Receive responses
- Manage communication errors

Each MCP client maintains a dedicated connection with one MCP server.

A host can manage multiple MCP clients simultaneously.

## 3.3 MCP Server

An MCP server is a program that exposes external capabilities through the MCP protocol.

Responsibilities:

- Expose tools
- Provide resources
- Provide reusable prompts
- Validate inputs
- Execute operations
- Return results
- Enforce access restrictions

Examples:

| MCP Server | Functionality |
|---|---|
| GitHub Server | Access repositories and issues |
| PostgreSQL Server | Retrieve database information |
| File System Server | Access authorized files |
| Weather Server | Retrieve weather information |
| RAG Server | Search document collections |
| Slack Server | Interact with authorized channels |

## 3.4 Complete Architecture

```mermaid
flowchart TD
    U[User] --> H[MCP Host]
    H <--> L[Large Language Model]
    H --> C1[MCP Client 1]
    H --> C2[MCP Client 2]
    H --> C3[MCP Client 3]
    C1 <--> S1[GitHub MCP Server]
    C2 <--> S2[Database MCP Server]
    C3 <--> S3[File System MCP Server]
    S1 <--> G[GitHub API]
    S2 <--> D[PostgreSQL]
    S3 <--> F[Local Files]
```

The LLM determines which capabilities may help solve the task. The host controls whether and how those capabilities are executed.

# 4. Core MCP Primitives

MCP servers expose three fundamental primitives.

- Tools
- Resources
- Prompts

## 4.1 Tools

Tools are executable functions that allow AI applications to perform operations.

Examples:

- Search documents
- Retrieve weather
- Perform calculations
- Create GitHub issues
- Query databases
- Send authorized messages

Tools are generally model-controlled. The model proposes which tool to use and its arguments, while the host manages execution and permissions.

Example:

```python
def calculate_salary(
    basic_salary: float,
    bonus: float
) -> float:

    return basic_salary + bonus
```

The MCP server can expose this function as a discoverable tool.

### Tool Schema

A tool schema describes the function, its purpose and accepted arguments.

```json
{
    "name": "calculate_salary",
    "description": "Calculate salary including bonus",
    "inputSchema": {
        "type": "object",
        "properties": {
            "basic_salary": {
                "type": "number"
            },
            "bonus": {
                "type": "number"
            }
        },
        "required": [
            "basic_salary",
            "bonus"
        ]
    }
}
```

The model uses this information to understand when and how to request the tool.

## 4.2 Resources

Resources provide readable information that an AI application can use as context.

Examples:

- PDF documents
- Database records
- Configuration files
- Research papers
- Meeting transcripts
- Application documentation

Resources are generally application-controlled.

Each resource is identified using a URI.

```text
file:///documents/report.pdf

company://policies/leave

meeting://transcripts/101
```

A resource can return textual or binary information with an associated MIME type.

## 4.3 Resource Templates

Resource templates enable dynamic resource access using parameterized URIs.

```text
employee://records/{employee_id}
```

Example:

```text
employee://records/101
```

The server retrieves the corresponding authorized employee record.

## 4.4 Prompts

Prompts are reusable templates that guide interactions between users, language models and external capabilities.

Prompts are generally user-controlled.

Examples:

- Summarize a document
- Review source code
- Analyze financial reports
- Generate meeting minutes
- Review a pull request

```python
def summarize_document(document: str):

    return f"""
    Summarize the following document.

    Include key findings, important facts
    and actionable recommendations.

    Document:
    {document}
    """
```

MCP prompts enable applications to reuse standardized workflows.

## 4.5 Tools vs Resources vs Prompts

| Feature | Tools | Resources | Prompts |
|---|---|---|---|
| Purpose | Execute operations | Provide context | Guide interactions |
| Typical control | Model | Application | User |
| Input | Function arguments | URI | Prompt arguments |
| Output | Execution result | Resource content | Prompt messages |
| Example | Search database | Read document | Summarize document |
| Side effects | Possible | Read-only access | No direct execution |

# 5. MCP Client Capabilities

MCP also supports capabilities provided by the client to the server.

## 5.1 Sampling

Sampling allows an MCP server to request an LLM generation through the connected client and host.

Example:

1. Server retrieves a research document.
2. Server requests a summary through sampling.
3. Host evaluates the request.
4. Host invokes an available language model.
5. Generated content returns to the server.

Benefits:

- Server can use host-managed model access.
- Server does not require its own LLM credentials.
- Host controls model usage and permissions.
- Supports multi-step AI workflows.

MCP method:

```text
sampling/createMessage
```

## 5.2 Roots

Roots specify filesystem locations that a client makes available as relevant working directories.

Example:

```text
file:///home/user/project
```

Roots help the server understand the intended workspace.

Actual filesystem restrictions must be enforced independently through permissions and application security.

MCP method:

```text
roots/list
```

## 5.3 Elicitation

Elicitation allows a server to request additional information from the user through the client.

Example:

User — "Book a meeting."

Required information:

- Meeting date
- Meeting time
- Participants
- Duration

The server can request missing information through the host.

MCP method:

```text
elicitation/create
```

These client capabilities are optional and depend on negotiated support.

# 6. MCP Communication Protocol

MCP uses JSON-RPC 2.0 for exchanging structured messages between clients and servers.

JSON-RPC is a lightweight remote procedure call protocol that uses JSON to represent operations and responses.

It supports three major message types.

## 6.1 Requests

A request initiates an operation and expects a response.

```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
        "name": "calculate_salary",
        "arguments": {
            "basic_salary": 50000,
            "bonus": 10000
        }
    }
}
```

| Field | Purpose |
|---|---|
| jsonrpc | Protocol format version |
| id | Request identifier |
| method | Operation to execute |
| params | Operation parameters |

## 6.2 Responses

A response returns the result associated with a request.

```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "result": {
        "content": [
            {
                "type": "text",
                "text": "60000"
            }
        ]
    }
}
```

The response ID matches the original request ID.

## 6.3 Error Responses

Protocol-level errors return an error object.

```json
{
    "jsonrpc": "2.0",
    "id": 1,
    "error": {
        "code": -32602,
        "message": "Invalid parameters"
    }
}
```

Common JSON-RPC error codes:

| Code | Meaning |
|---|---|
| -32700 | Parse error |
| -32600 | Invalid request |
| -32601 | Method not found |
| -32602 | Invalid parameters |
| -32603 | Internal error |

Tool execution failures can also be returned through an MCP tool result containing `isError: true`.

## 6.4 Notifications

Notifications are one-way messages that do not require a response.

Example:

```json
{
    "jsonrpc": "2.0",
    "method": "notifications/tools/list_changed"
}
```

This notification informs the client that the available tools have changed.

Notifications do not contain a request ID.

# 7. MCP Transport Mechanisms

A transport determines how MCP messages travel between clients and servers.

## 7.1 STDIO

STDIO stands for Standard Input and Standard Output.

The client launches an MCP server as a local subprocess.

- stdin receives protocol messages.
- stdout sends protocol messages.
- stderr can be used for diagnostic logs.

Example:

```python
mcp.run(transport="stdio")
```

Suitable for:

- Local AI agents
- Local file access
- Development tools
- Desktop applications
- Local Python scripts

Advantages:

- Simple configuration
- No network port required
- Direct communication

A local MCP server inherits operating system permissions. STDIO does not automatically isolate or sandbox it.

## 7.2 Streamable HTTP

Streamable HTTP enables MCP communication through HTTP endpoints.

It supports normal HTTP responses and optional Server-Sent Events for streaming messages.

Example:

```text
https://example.com/mcp
```

Suitable for:

- Remote MCP servers
- Cloud applications
- Shared AI services
- Enterprise integrations
- Distributed systems

Remote deployments require authentication, authorization and secure network configuration.

## 7.3 HTTP + SSE

SSE stands for Server-Sent Events.

The older MCP HTTP transport used separate communication mechanisms for client requests and server events.

Streamable HTTP replaced the older HTTP + SSE transport in newer MCP specifications.

Legacy SSE remains relevant for compatibility with older implementations.

## Transport Comparison

| Feature | STDIO | Streamable HTTP |
|---|---|---|
| Communication | Process streams | HTTP |
| Typical environment | Local | Remote or local |
| Server startup | Client launches process | Independently running service |
| Network required | No | Yes |
| Shared deployment | Limited | Supported |
| Typical use | Desktop integrations | Production services |

# 8. MCP Connection Lifecycle

An MCP connection generally follows three phases.

## 8.1 Initialization

The client sends an `initialize` request containing:

- Supported protocol version
- Client information
- Client capabilities

The server responds with:

- Negotiated protocol version
- Server information
- Supported server capabilities

The client then sends:

```text
notifications/initialized
```

This process is known as capability negotiation.

## 8.2 Operation

After initialization, the client can discover and use supported capabilities.

Important MCP methods:

| Method | Purpose |
|---|---|
| initialize | Establish protocol compatibility |
| tools/list | Discover tools |
| tools/call | Execute a tool |
| resources/list | Discover resources |
| resources/read | Read resource content |
| resources/templates/list | Discover resource templates |
| resources/subscribe | Subscribe to resource changes |
| prompts/list | Discover prompts |
| prompts/get | Retrieve a prompt |
| sampling/createMessage | Request LLM generation |
| roots/list | Retrieve workspace roots |
| elicitation/create | Request user information |
| ping | Check connection availability |

## 8.3 Shutdown

The client and server close their communication channel and release allocated resources.

The exact termination procedure depends on the transport.

# 9. Dynamic Tool Discovery

Dynamic tool discovery allows an AI application to identify available tools without manually hardcoding every function into the application.

The client sends:

```json
{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/list"
}
```

The server returns:

```json
{
    "jsonrpc": "2.0",
    "id": 2,
    "result": {
        "tools": [
            {
                "name": "search_documents",
                "description": "Search company documents",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string"
                        }
                    },
                    "required": ["query"]
                }
            }
        ]
    }
}
```

The host can provide these tool definitions to the language model for tool selection.

Dynamic discovery enables reusable and extensible integrations.

# 10. Complete MCP Working Process

Consider a user asking:

"What is the current leave policy of my company?"

The application has access to a company document MCP server.

```mermaid
sequenceDiagram
    participant U as User
    participant H as Host
    participant L as LLM
    participant C as MCP Client
    participant S as MCP Server

    U->>H: Ask about leave policy
    H->>C: Discover tools
    C->>S: tools/list
    S-->>C: Available tools
    C-->>H: Tool definitions
    H->>L: Question and tools
    L-->>H: Request document search
    H->>C: Authorize search
    C->>S: tools/call
    S-->>C: Relevant documents
    C-->>H: Search results
    H->>L: Question and evidence
    L-->>H: Generated answer
    H-->>U: Answer with sources
```

The server retrieves information, the client handles communication, the host coordinates execution and the LLM generates the response.

# 11. Basic MCP Server Implementation

The official Python MCP SDK provides FastMCP for defining tools, resources and prompts using Python decorators.

## Installation

```bash
pip install "mcp[cli]>=1.9,<2"
```

## Server Implementation

File: server.py

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("CompanyAssistant")


@mcp.tool()
def calculate_salary(
    basic_salary: float,
    bonus: float
) -> float:
    """Calculate salary including bonus."""

    return basic_salary + bonus


@mcp.resource("company://policies/leave")
def leave_policy() -> str:
    """Return the company leave policy."""

    return "Employees receive 24 paid leaves annually."


@mcp.prompt()
def summarize_policy(policy: str) -> str:
    """Create a policy summarization prompt."""

    return f"""
    Summarize the following company policy.
    Include eligibility and important conditions.

    {policy}
    """


if __name__ == "__main__":

    mcp.run(transport="stdio")
```

## Understanding the Code

| Component | Responsibility |
|---|---|
| FastMCP | Creates an MCP server |
| @mcp.tool() | Registers an executable function |
| @mcp.resource() | Registers readable information |
| @mcp.prompt() | Registers a reusable prompt |
| Type hints | Define argument types and schemas |
| Docstrings | Describe functionality |
| mcp.run() | Starts the server |

The SDK handles protocol communication, capability registration and message serialization.

## Testing with MCP Inspector

```bash
mcp dev server.py
```

MCP Inspector provides an interface for:

- Discovering tools
- Executing functions
- Reading resources
- Testing prompts
- Inspecting protocol messages
- Debugging errors

The development command requires compatible Node.js and npm tooling.

# 12. MCP vs REST API

| Feature | REST API | MCP |
|---|---|---|
| Purpose | General application communication | AI application integration |
| Communication | HTTP methods and endpoints | JSON-RPC messages |
| Discovery | Documentation or OpenAPI | Built-in capability discovery |
| Tool schemas | API-specific definitions | Standardized tool definitions |
| Prompts | Custom implementation | Native primitive |
| Resources | HTTP resources | MCP resources |
| Transport | HTTP | STDIO or HTTP |

MCP servers frequently use existing REST APIs internally.

For example, a GitHub MCP server can expose a `list_issues` tool that internally calls the GitHub REST API.

# 13. MCP vs Function Calling

Function calling allows an LLM to request execution of a function through structured arguments.

MCP standardizes how external capabilities are discovered, accessed and executed across AI applications.

| Feature | Function Calling | MCP |
|---|---|---|
| Primary purpose | Model tool selection | External capability integration |
| Tool discovery | Application-defined | Protocol-supported |
| Function execution | Application-managed | MCP server execution |
| Model dependency | Provider-specific interfaces | Model-independent protocol |
| Resources and prompts | Custom implementation | Built-in primitives |

Both technologies can work together.

The MCP client discovers tools, the host converts them into the model's function-calling format, and the model selects a tool.

# 14. MCP vs RAG vs AI Agents vs A2A

| Technology | Primary Responsibility |
|---|---|
| RAG | Retrieve knowledge and generate grounded answers |
| MCP | Connect AI applications with external capabilities |
| AI Agents | Plan, make decisions and execute tasks |
| A2A | Enable communication and collaboration between agents |

## Combining RAG and MCP

A RAG application can expose document retrieval as an MCP tool.

```python
@mcp.tool()
def search_knowledge_base(query: str) -> list:
    """Retrieve relevant company documents."""

    return rag.retrieve(query)
```

Here, `rag` represents the existing retrieval engine.

Multiple MCP-compatible applications can reuse the same knowledge base.

## Combining MCP and AI Agents

An AI agent can use MCP servers to:

- Retrieve documents
- Search external sources
- Query databases
- Access development tools
- Perform authorized actions

The agent manages decision-making. MCP provides standardized access to capabilities.

## Combining MCP and A2A

Consider a multi-agent system containing:

- Research Agent
- Analysis Agent
- Report Generation Agent

Each agent can access external tools through MCP and communicate with other agents using A2A.

# 15. MCP Security Fundamentals

| Risk | Prevention |
|---|---|
| Unauthorized access | Authentication and authorization |
| Malicious tool descriptions | Trusted servers and tool review |
| Prompt injection | Treat external content as untrusted |
| Sensitive data exposure | Permission filtering and data minimization |
| Dangerous actions | User approval and least privilege |
| Invalid arguments | Schema validation |
| Excessive tool execution | Rate limits and execution budgets |
| Untrusted local servers | Isolation and dependency verification |

MCP standardizes communication. Application developers remain responsible for enforcing security.

# 16. Important Interview Questions

### 1. What is MCP?

MCP is an open protocol that standardizes how AI applications discover and interact with external tools, data sources and reusable prompts.

### 2. Who introduced MCP?

Anthropic introduced MCP in November 2024.

### 3. What problem does MCP solve?

It reduces the complexity of maintaining separate integrations between multiple AI applications and external services.

### 4. What are the three architectural components of MCP?

Host, client and server.

### 5. What are the three server primitives?

Tools, resources and prompts.

### 6. What is the difference between an MCP host and client?

The host manages the AI application and coordinates interactions. The client manages protocol communication with a particular server.

### 7. Can a host connect to multiple MCP servers?

Yes. A host can maintain multiple dedicated MCP clients, each connected to a separate server.

### 8. Which communication protocol does MCP use?

JSON-RPC 2.0.

### 9. What are the main MCP transports?

STDIO and Streamable HTTP.

### 10. What is capability negotiation?

The process through which the client and server communicate their supported features and establish protocol compatibility during initialization.

### 11. What is MCP sampling?

A capability that allows an MCP server to request language model generation through the client and host.

### 12. What is elicitation?

A capability that allows the server to request additional information from the user through the client.

### 13. What is dynamic tool discovery?

The ability to discover available server tools and their input schemas at runtime using `tools/list`.

### 14. Does an MCP server require an LLM?

No. An MCP server can expose ordinary Python functions, databases and APIs without running a language model.

### 15. Can MCP replace RAG?

No. MCP provides external connectivity, while RAG provides knowledge retrieval and grounded generation. They can be integrated together.

### 16. Is MCP an AI agent framework?

No. MCP is a communication protocol. Agent frameworks such as LangGraph and smolagents can use MCP.

### 17. Does MCP require LangChain?

No. MCP can be implemented directly through official SDKs.

### 18. What is the difference between MCP and A2A?

MCP focuses on connecting AI applications to tools and context. A2A focuses on communication between independent agents.

### 19. Can MCP servers communicate with different programming languages?

Yes. JSON-RPC communication allows clients and servers implemented in different programming languages to interoperate.

### 20. How would you explain MCP in an AI engineer interview?

MCP is a standardized integration protocol that enables AI applications to discover and use external tools, resources and prompts. It follows a host-client-server architecture, communicates through JSON-RPC 2.0 and supports local and remote transports. It simplifies building extensible AI agents and applications that interact with external systems.