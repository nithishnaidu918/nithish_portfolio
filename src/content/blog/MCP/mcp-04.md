---
title: "Advanced MCP — Workflow Automation, Security, Evaluation and Production Deployment"
description: "Apply MCP to workflow automation, security, evaluation, and production deployment."
category: "MCP"
tags: ["MCP", "Automation", "Production"]
---

## 1. Advanced MCP Workflows

Advanced MCP applications combine multiple tools, resources, prompts and external services to automate complex workflows.

Consider an AI-powered software development assistant.

Its responsibilities include:

- Analyze Git repository changes.
- Select an appropriate pull request template.
- Monitor GitHub Actions.
- Identify failed tests.
- Generate deployment summaries.
- Notify team members through Slack.

Each operation can be implemented as a separate MCP capability.

| Component | Technology |
|---|---|
| AI Host | Claude Code |
| MCP Server | FastMCP |
| Source Control | Git and GitHub |
| CI/CD | GitHub Actions |
| Event Processing | Webhooks |
| Local Connectivity | Cloudflare Tunnel |
| Communication | Slack |
| Storage | JSON or PostgreSQL |

# 2. MCP with Claude Code

Claude Code is an AI coding assistant that can interact with external development tools through MCP.

Common integrations include:

- GitHub repositories
- Development documentation
- Database systems
- Testing frameworks
- Project management tools
- CI/CD pipelines

Claude Code acts as the MCP host, discovers available tools and requests their execution.

## Registering an MCP Server

```bash
claude mcp add pr-agent -- python /absolute/path/server.py
```

List configured servers:

```bash
claude mcp list
```

Inspect a server:

```bash
claude mcp get pr-agent
```

Remove a server:

```bash
claude mcp remove pr-agent
```

Use the absolute path to the virtual environment's Python executable when dependencies are installed inside a virtual environment.

# 3. Hugging Face Project — Pull Request Agent

A Pull Request (PR) Agent analyzes code changes and recommends appropriate pull request descriptions.

The Hugging Face course introduces three important tools.

| Tool | Responsibility |
|---|---|
| analyze_file_changes | Retrieve changed files and Git information |
| get_pr_templates | Retrieve available PR templates |
| suggest_template | Return a selected template |

## Implementation

```python
import subprocess

from pathlib import Path

from mcp.server.fastmcp import FastMCP

mcp = FastMCP("PR-Agent")

REPO = Path(__file__).resolve().parent

templates = {
    "feature": "Summary, new functionality, tests",
    "bugfix": "Problem, root cause, fix, tests",
    "documentation": "Documentation changes",
    "refactor": "Changes, reason, compatibility",
    "performance": "Optimization and benchmarks"
}


@mcp.tool()
def analyze_file_changes() -> dict:
    """Analyze tracked changes since the latest commit."""

    result = subprocess.run(
        ["git", "diff", "--stat", "HEAD"],
        cwd=REPO,
        capture_output=True,
        text=True,
        check=True,
        timeout=15
    )

    return {"changes": result.stdout}


@mcp.tool()
def get_pr_templates() -> dict:
    """Return available pull request templates."""

    return templates


@mcp.tool()
def suggest_template(change_type: str) -> str:
    """Return the template for a change category."""

    return templates.get(
        change_type.lower(),
        "General pull request"
    )


if __name__ == "__main__":
    mcp.run(transport="stdio")
```

This simplified server examines tracked, uncommitted changes in the repository containing the script.

For committed feature branches, compare the branch against its merge base using a command such as `git diff origin/main...HEAD`.

## Working Process

1. Claude calls analyze_file_changes.
2. The server retrieves Git statistics.
3. Claude retrieves available templates.
4. Claude determines the likely change category.
5. The selected template guides PR generation.

Detailed code analysis requires authorized access to the relevant diff content because file statistics alone cannot establish implementation details.

# 4. MCP with GitHub Actions

GitHub Actions is a CI/CD platform that automates software development processes.

## Continuous Integration (CI)

Automatically validates code changes through:

- Unit testing
- Integration testing
- Code quality checks
- Build verification

## Continuous Delivery and Deployment (CD)

Automates software preparation, release and deployment.

MCP can expose CI/CD information to AI applications for monitoring and analysis.

## Example GitHub Actions Workflow

File: .github/workflows/tests.yml

```yaml
name: Python Tests

on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"

      - run: pip install -r requirements.txt

      - run: pip install pytest

      - run: python -m pytest
```

Whenever code is pushed or a pull request triggers the workflow, GitHub Actions runs the configured tests.

# 5. Webhooks

A webhook allows an external application to send event information automatically when a specific event occurs.

Example:

A GitHub Actions workflow completes.

GitHub sends an HTTP POST request containing the workflow status to the configured webhook endpoint.

## Polling vs Webhooks

| Feature | Polling | Webhooks |
|---|---|---|
| Communication | Repeated requests | Event-driven delivery |
| Latency | Depends on polling interval | Usually low |
| Resource usage | Repeated network operations | Event-dependent |
| Implementation | Simple | Requires receiving endpoint |
| Suitable for | Periodic checks | Real-time events |

## Important GitHub Webhook Events

| Event | Purpose |
|---|---|
| push | Code pushed |
| pull_request | Pull request activity |
| issues | Issue activity |
| workflow_run | Workflow execution status |
| workflow_job | Individual job status |
| deployment_status | Deployment status updates |

## Example Webhook Payload

```json
{
    "action": "completed",
    "workflow_run": {
        "id": 101,
        "name": "Python Tests",
        "status": "completed",
        "conclusion": "failure",
        "head_branch": "main"
    }
}
```

The status indicates execution progress.

The conclusion indicates the final outcome.

A completed workflow can still have failed.

# 6. Building a GitHub Webhook Receiver

The MCP server communicates with the AI host.

A separate HTTP webhook receiver accepts external GitHub events.

## Installation

```bash
pip install fastapi uvicorn
```

## Implementation

File: webhook_server.py

```python
import os
import hmac
import hashlib
import json

from pathlib import Path

from fastapi import FastAPI, Request, HTTPException

app = FastAPI()

SECRET = os.environ["GITHUB_WEBHOOK_SECRET"].encode()

EVENTS_FILE = Path(__file__).with_name(
    "github_events.jsonl"
)


@app.post("/github/webhook")
async def receive_event(request: Request):

    body = await request.body()

    signature = request.headers.get(
        "X-Hub-Signature-256", ""
    )

    expected = "sha256=" + hmac.new(
        SECRET,
        body,
        hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(signature, expected):

        raise HTTPException(
            status_code=401,
            detail="Invalid signature"
        )

    event_type = request.headers.get(
        "X-GitHub-Event"
    )

    if event_type != "workflow_run":
        return {"status": "ignored"}

    payload = await request.json()

    if payload.get("action") != "completed":
        return {"status": "ignored"}

    run = payload["workflow_run"]

    event = {
        "id": run["id"],
        "name": run["name"],
        "branch": run["head_branch"],
        "conclusion": run["conclusion"],
        "url": run["html_url"]
    }

    with EVENTS_FILE.open(
        "a",
        encoding="utf-8"
    ) as file:

        file.write(json.dumps(event) + "\n")

    return {"status": "received"}
```

Run after configuring the webhook secret:

```bash
python -m uvicorn webhook_server:app --port 8080
```

The receiver validates GitHub's webhook signature before storing workflow information.

Production implementations should additionally validate repository identity, limit request sizes and prevent duplicate event processing.

# 7. Cloudflare Tunnel

Cloudflare Tunnel allows an external service to reach an application running on a local machine through an outbound connection.

GitHub cannot directly deliver webhooks to a developer's localhost address.

A temporary tunnel can provide a public HTTPS endpoint for local development.

```bash
cloudflared tunnel --url http://localhost:8080
```

Example generated URL:

```text
https://example.trycloudflare.com
```

GitHub webhook endpoint:

```text
https://example.trycloudflare.com/github/webhook
```

## Configuration

1. Open the GitHub repository settings.
2. Select Webhooks.
3. Add the tunnel webhook URL.
4. Select application/json.
5. Configure the matching webhook secret.
6. Select workflow run events.

Quick Tunnels are suitable for development and testing. Production services require stable endpoints, controlled access and reliable hosting.

# 8. Reading GitHub Events Through MCP

Add the following tool to the PR Agent before its startup block.

```python
import json

from collections import deque

from pathlib import Path

EVENTS_FILE = Path(__file__).with_name(
    "github_events.jsonl"
)


@mcp.tool()
def get_recent_actions_events(
    limit: int = 5
) -> list[dict]:
    """Retrieve recent completed CI/CD workflows."""

    if not 1 <= limit <= 100:
        raise ValueError("Invalid limit")

    if not EVENTS_FILE.exists():
        return []

    with EVENTS_FILE.open(
        encoding="utf-8"
    ) as file:

        lines = deque(file, maxlen=limit)

    return [
        json.loads(line)
        for line in reversed(lines)
    ]
```

Claude can now retrieve recent workflow events.

Example user request:

"Check the latest GitHub Actions workflows and identify failed builds."

The webhook receiver collects events independently. An agent request or an automation trigger is still required to analyze them.

# 9. MCP Prompts for Workflow Automation

MCP prompts standardize recurring AI workflows.

## CI/CD Analysis Prompt

```python
@mcp.prompt()
def analyze_ci_results() -> str:
    """Analyze recent CI/CD results."""

    return """
    Retrieve recent workflow events.

    Identify:
    - Successful workflows
    - Failed workflows
    - Affected branches
    - Available evidence
    - Recommended next actions

    Do not invent failure causes.
    Request logs when additional evidence is needed.
    """
```

## Pull Request Review Prompt

```python
@mcp.prompt()
def review_pull_request() -> str:

    return """
    Analyze the current code changes.

    Retrieve available PR templates.
    Select the most appropriate template.

    Summarize:
    - Changes
    - Potential impact
    - Testing status
    - Review requirements
    """
```

## Deployment Summary Prompt

```python
@mcp.prompt()
def deployment_summary() -> str:

    return """
    Review available deployment evidence.

    Include:
    - Application name
    - Deployment environment
    - Verified deployment status
    - Failed operations
    - Recommended actions
    """
```

Prompts provide reusable instructions. Tools perform the actual operations.

# 10. Slack Integration with MCP

Slack Incoming Webhooks allow applications to send messages to a configured Slack channel.

The webhook URL is a secret and must be stored securely.

## Implementation

```bash
pip install httpx
```

```python
import os
import httpx


@mcp.tool()
async def send_slack_notification(
    message: str
) -> str:
    """Send an approved message to the configured channel."""

    webhook_url = os.environ["SLACK_WEBHOOK_URL"]

    if not message.strip() or len(message) > 3000:
        raise ValueError("Invalid message")

    async with httpx.AsyncClient(
        timeout=15
    ) as client:

        response = await client.post(
            webhook_url,
            json={"text": message}
        )

        response.raise_for_status()

    return "Notification delivered"
```

The host should enforce approval before executing this tool for external communication.

## Example Notification

```text
CI Failure Alert

Workflow: Python Tests
Branch: main
Status: Failed

Review the workflow logs before merging.
```

A successful test workflow should only be described as a successful deployment when deployment-specific evidence exists.

# 11. Complete MCP Automation Architecture

```mermaid
flowchart TD
    A[Developer Pushes Code] --> B[GitHub Actions]
    B --> C[GitHub Webhook]
    C --> D[Cloudflare Tunnel]
    D --> E[Webhook Receiver]
    E --> F[Event Storage]
    F --> G[MCP Server]
    G <--> H[Claude Code]
    H --> I[Analyze CI Results]
    I --> J[Prepare Notification]
    J --> K{Approved?}
    K -->|Yes| L[Slack Tool]
    K -->|No| M[Keep Draft]
```

This architecture combines:

- Event-driven communication
- External API integration
- MCP tools
- MCP prompts
- AI-based analysis
- Human approval
- Workflow automation

# 12. MCP Authentication and Authorization

Authentication verifies identity.

Authorization determines which operations an authenticated identity can perform.

| Authentication Method | Use Case |
|---|---|
| API Keys | Service authentication |
| OAuth 2.1 | Delegated access |
| Access Tokens | Authorized API requests |
| JWT | Structured token representation |
| Service Accounts | Application-to-application access |

## OAuth 2.1 in MCP

OAuth enables an MCP client to obtain authorized access to protected remote MCP services without collecting the user's password.

Important components:

| Component | Responsibility |
|---|---|
| Resource Owner | User granting access |
| MCP Client | Requests access |
| Authorization Server | Authenticates and issues tokens |
| Resource Server | Protected MCP service |
| Access Token | Represents granted authorization |
| Scope | Defines permitted operations |
| PKCE | Protects authorization code exchange |

## OAuth Authorization Flow

1. Client requests a protected MCP resource.
2. Server indicates that authorization is required.
3. Client discovers the authorization server.
4. User authenticates and grants permission.
5. Client receives an authorization code.
6. Client exchanges the code using PKCE.
7. Authorization server issues an access token.
8. Client supplies the token to the MCP server.
9. Server validates the token and permissions.

Example HTTP header:

```http
Authorization: Bearer <access_token>
```

The server must validate token validity, intended audience, issuer and required permissions.

Tokens intended for another service must not be accepted or blindly forwarded.

# 13. MCP Security Risks and Prevention

## 13.1 Prompt Injection

Untrusted information attempts to manipulate AI behaviour.

Prevention:

- Separate trusted instructions from external data.
- Validate tool arguments.
- Restrict privileges.
- Require approval for sensitive actions.

## 13.2 Tool Poisoning

Malicious or misleading tool descriptions influence an agent's decisions.

Prevention:

- Use trusted MCP servers.
- Review tool descriptions.
- Maintain tool allowlists.
- Monitor tool definition changes.

## 13.3 Excessive Permissions

An MCP server receives permissions beyond its required responsibilities.

Apply the principle of least privilege.

| Agent | Appropriate Permission |
|---|---|
| Research agent | Read documents |
| Database analyst | Read authorized records |
| Code reviewer | Read repository changes |
| Notification agent | Send approved notifications |

## 13.4 Data Exfiltration

Sensitive information may be transferred to unauthorized external services.

Prevention:

- Restrict outbound destinations.
- Apply data classification.
- Remove sensitive information.
- Validate tool outputs.
- Require appropriate authorization.

## 13.5 Confused Deputy Problem

A privileged application performs an operation on behalf of a requester who lacks the necessary permission.

Prevention:

- Validate the requesting identity.
- Enforce resource-level authorization.
- Verify token audiences.
- Bind permissions to the correct user and operation.

## 13.6 Supply Chain Risks

Untrusted MCP packages may introduce unsafe dependencies or unwanted behaviour.

Prevention:

- Verify package ownership.
- Review source code where appropriate.
- Pin dependency versions.
- Use isolated environments.
- Monitor dependency updates.

# 14. Human-in-the-Loop (HITL)

Human-in-the-Loop introduces approval or review stages into AI workflows.

Example approval policy:

| Operation | Approval Strategy |
|---|---|
| Calculate a value | Automatic |
| Read public documentation | Automatic |
| Read private files | Permission-controlled |
| Send email | Explicit approval |
| Delete files | Explicit approval |
| Update database records | Policy-based approval |
| Deploy production code | Explicit approval |

A typical approval workflow contains:

1. Agent proposes an action.
2. Application displays the operation and arguments.
3. User approves or rejects the action.
4. Application validates authorization.
5. Approved operation executes.
6. Result is recorded.

LangGraph supports such workflows through interrupts and checkpoints.

# 15. MCP Server Lifecycle Management

Production servers require controlled startup, resource initialization and shutdown.

FastMCP supports lifespan management.

```python
from contextlib import asynccontextmanager

from mcp.server.fastmcp import FastMCP

import httpx


@asynccontextmanager
async def lifespan(server: FastMCP):

    async with httpx.AsyncClient(
        timeout=15
    ) as client:

        yield {"http_client": client}


mcp = FastMCP(
    "ProductionServer",
    lifespan=lifespan
)
```

Useful applications include:

- Database connection pools
- Shared HTTP clients
- Loading embedding models
- Cache initialization
- Resource cleanup

Initializing expensive resources once can reduce repeated processing overhead.

# 16. Stateful and Stateless MCP Servers

## Stateful Servers

Maintain session-specific information between requests.

Examples:

- Long-running workflows
- Interactive operations
- Server-side subscriptions

## Stateless Servers

Process requests independently without relying on retained MCP session state.

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP(
    "ScalableServer",
    stateless_http=True,
    json_response=True
)
```

| Feature | Stateful | Stateless |
|---|---|---|
| Session state | Maintained | Independent requests |
| Horizontal scaling | More complex | Simpler |
| Session management | Required | Reduced |
| Suitable for | Interactive workflows | Independent API operations |

Stateless servers can still use external databases and persistent storage.

# 17. MCP Testing

## 17.1 Unit Testing

Tests individual business functions.

```python
def add(a, b):
    return a + b


def test_add():
    assert add(10, 20) == 30
```

## 17.2 Integration Testing

Tests communication between MCP clients and servers.

```python
import sys
import pytest

from mcp import ClientSession
from mcp import StdioServerParameters
from mcp.client.stdio import stdio_client


@pytest.mark.asyncio
async def test_available_tools():

    config = StdioServerParameters(
        command=sys.executable,
        args=["server.py"]
    )

    async with stdio_client(config) as (read, write):

        async with ClientSession(
            read, write
        ) as session:

            await session.initialize()

            result = await session.list_tools()

            names = [
                tool.name
                for tool in result.tools
            ]

            assert "analyze_file_changes" in names
```

Installation and execution:

```bash
pip install pytest pytest-asyncio
python -m pytest
```

## 17.3 End-to-End Testing

Validates the complete workflow from user request to final output.

## 17.4 Security Testing

Validates authentication, permissions, input handling, secret protection and unauthorized access prevention.

## 17.5 Failure Testing

Verifies behaviour during:

- Server disconnection
- Invalid parameters
- Request timeout
- Database unavailability
- External API failure
- Duplicate webhook delivery
- Missing permissions

# 18. MCP Evaluation Metrics

MCP applications should be evaluated at both the protocol and agent levels.

| Metric | Measures |
|---|---|
| Tool Selection Accuracy | Correct tool selected |
| Argument Accuracy | Correct arguments generated |
| Tool Execution Success Rate | Successful tool operations |
| Task Completion Rate | Successfully completed user goals |
| Tool Call Precision | Proportion of necessary calls |
| Tool Call Recall | Required operations successfully selected |
| Average Tool Calls | Execution efficiency |
| Retry Rate | Frequency of repeated attempts |
| P95 Latency | Response speed under typical high latency |
| Token Consumption | LLM resource usage |
| Cost per Task | Total execution cost |
| Unauthorized Action Rate | Security violations |

## Python Evaluation Example

```python
def evaluate_agent(results):

    total = len(results)

    if total == 0:
        return {}

    correct_tools = sum(
        item["correct_tool"]
        for item in results
    )

    successful_tasks = sum(
        item["task_completed"]
        for item in results
    )

    average_latency = sum(
        item["latency"]
        for item in results
    ) / total

    return {
        "tool_accuracy": correct_tools / total,
        "task_success": successful_tasks / total,
        "average_latency": average_latency
    }


results = [
    {
        "correct_tool": True,
        "task_completed": True,
        "latency": 1.2
    },
    {
        "correct_tool": True,
        "task_completed": False,
        "latency": 2.4
    }
]

print(evaluate_agent(results))
```

Expected output:

```python
{
    "tool_accuracy": 1.0,
    "task_success": 0.5,
    "average_latency": 1.8
}
```

Correct tool selection alone does not guarantee successful task completion.

# 19. MCP Performance Optimization

| Technique | Benefit |
|---|---|
| Connection pooling | Reduce connection overhead |
| Asynchronous execution | Improve I/O concurrency |
| Parallel tool calls | Reduce independent operation latency |
| Caching | Avoid repeated computation |
| Dynamic tool filtering | Reduce unnecessary tool schemas |
| Pagination | Manage large responses |
| Request batching where supported | Reduce application overhead |
| Rate limiting | Prevent excessive usage |
| Timeouts | Control stalled operations |
| Retry backoff | Handle temporary failures |
| Circuit breakers | Prevent repeated failing requests |
| Load balancing | Distribute traffic |

## Circuit Breaker

A circuit breaker temporarily prevents calls to a repeatedly failing service.

Three common states:

- Closed — Normal requests are allowed.
- Open — Requests are temporarily blocked.
- Half-open — Limited requests test recovery.

## Idempotency

An idempotent operation can be repeated without introducing additional unintended effects.

For example, duplicate webhook deliveries should not produce duplicate Slack notifications.

Store processed event identifiers and enforce uniqueness before executing external actions.

# 20. MCP Monitoring and Observability

Observability helps developers understand agent behaviour and diagnose failures.

Important information to monitor:

- Request ID
- Server name
- Tool name
- Execution duration
- Authorization decisions
- Tool execution status
- Error category
- Retry count
- Token usage
- Task completion

Avoid recording credentials, access tokens and unnecessary private information.

| Technology | Purpose |
|---|---|
| OpenTelemetry | Distributed tracing |
| Prometheus | Performance metrics |
| Grafana | Monitoring dashboards |
| LangSmith | Agent tracing |
| Langfuse | LLM observability |
| Sentry | Application error tracking |
| MLflow | AI experiment tracking |

# 21. Production MCP Architecture

```mermaid
flowchart TD
    U[User] --> H[AI Host]
    H --> A[Agent Orchestrator]
    A --> P[Authorization and Approval]
    P --> C[MCP Clients]
    C --> S1[RAG Server]
    C --> S2[GitHub Server]
    C --> S3[Database Server]
    C --> S4[Notification Server]
    S1 --> V[Vector Database]
    S2 --> G[GitHub API]
    S3 --> D[PostgreSQL]
    S4 --> N[Slack]
    A --> M[Monitoring and Evaluation]
```

## Recommended Technical Stack

| Component | Technology |
|---|---|
| Programming | Python, TypeScript |
| MCP Development | FastMCP, MCP SDK |
| Agent Development | LangChain, smolagents |
| Workflow Orchestration | LangGraph |
| Model Inference | Ollama, vLLM |
| Backend | FastAPI |
| Vector Database | Qdrant, pgvector |
| Database | PostgreSQL |
| Caching | Redis |
| Authentication | OAuth 2.1 |
| Event Integration | Webhooks |
| Background Jobs | Celery |
| Testing | Pytest |
| Monitoring | OpenTelemetry, Grafana |
| Deployment | Docker, Kubernetes |
| CI/CD | GitHub Actions |

# 22. Important Interview Questions

### 1. How do you build a production MCP application?

Develop scoped MCP capabilities, implement authentication and authorization, connect authorized clients, validate arguments, handle failures, monitor execution and evaluate task completion.

### 2. How does MCP integrate with GitHub Actions?

A webhook receiver collects workflow events. MCP tools expose verified event information to an AI host for analysis and reporting.

### 3. What is the difference between MCP and webhooks?

MCP standardizes communication between AI applications and external capabilities. Webhooks deliver event information when specific external events occur.

### 4. Why use Cloudflare Tunnel?

It provides an HTTPS endpoint through which external services can reach a locally running webhook receiver during development.

### 5. What is OAuth in MCP?

OAuth provides delegated authorization for protected remote MCP servers using access tokens and permissions.

### 6. What is tool poisoning?

Tool poisoning occurs when manipulated tool definitions or descriptions influence an AI agent to perform unintended operations.

### 7. What is the confused deputy problem?

It occurs when a privileged application is manipulated into performing operations that the original requester is unauthorized to perform.

### 8. How do you prevent unauthorized MCP tool execution?

Use trusted identity information, server-side authorization, least privilege, tool allowlists, input validation and approval policies.

### 9. What is Human-in-the-Loop?

Human-in-the-Loop introduces human review or approval before selected AI operations execute.

### 10. How do you prevent duplicate MCP operations?

Use idempotency keys, unique event identifiers, transactional processing and controlled retries.

### 11. How do you evaluate MCP applications?

Measure tool selection accuracy, argument correctness, execution success, task completion, latency, cost and unauthorized actions.

### 12. What is the difference between stateful and stateless MCP servers?

Stateful servers retain session information between operations. Stateless servers process individual requests independently.

### 13. How do you handle an unavailable MCP server?

Use timeouts, bounded retries, exponential backoff, circuit breakers and appropriate fallback behaviour.

### 14. How do you optimize MCP performance?

Use asynchronous operations, connection reuse, caching, dynamic tool selection, pagination and concurrent independent operations.

### 15. How does MCP support enterprise AI applications?

MCP provides standardized access to enterprise systems such as databases, knowledge bases, communication platforms and development infrastructure.

### 16. Can MCP replace traditional APIs?

MCP servers frequently wrap traditional APIs. The existing APIs continue to provide underlying business functionality.

### 17. Can MCP servers operate independently of AI agents?

Yes. Any compatible MCP client can discover and execute server capabilities programmatically.

### 18. How do you distinguish an MCP failure from an LLM failure?

Inspect protocol requests, selected tools, generated arguments, tool responses and final model output independently.

### 19. How would you secure an MCP-enabled multi-agent system?

Assign role-specific tools, isolate credentials, validate delegated operations, enforce authorization boundaries and monitor agent activity.

### 20. Explain a real-world MCP project.

I would build an AI development assistant that analyzes Git changes, recommends pull request templates, monitors GitHub Actions through webhooks and prepares Slack notifications. MCP exposes the required capabilities, while an AI host coordinates execution with authorization, verification and human approval.