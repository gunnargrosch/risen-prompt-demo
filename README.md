# RISEN Prompt Demo

Compare basic one-liner system prompts against RISEN-structured prompts across three scenarios. Same model, same input, different guidance.

RISEN is a structured framework for writing system prompts: **R**ole, **I**nstructions, **S**teps, **E**xpectation, **N**arrowing. Each scenario runs both prompts so you can see the difference in output quality, structure, and focus.

Read the full walkthrough: [Writing System Prompts That Actually Work: The RISEN Framework for AI Agents](https://dev.to/gunnargrosch/writing-system-prompts-that-actually-work-the-risen-framework-for-ai-agents-4p94)

## Scenarios

| Scenario | Basic prompt | RISEN prompt | Run |
| --- | --- | --- | --- |
| **Incident Response** | "Help diagnose and resolve AWS issues" | SRE with ranked root causes, CLI commands, effort estimates | `npm run incident` |
| **Architecture Decision** | "Help design cloud architectures" | Principal SA with trade-off tables, SAM template, cost estimate | `npm run architecture` |
| **Code Review** | "Review code for issues" | Security engineer with severity-organized findings, targeted fixes | `npm run code-review` |

The architecture scenario connects to the [AWS MCP server](https://docs.aws.amazon.com/aws-mcp/latest/userguide/what-is-mcp-server.html) to show how RISEN prompts can guide tool usage. Both agents get the same tools, but the RISEN prompt tells the agent when to use them (Steps) and what not to do with them (Narrowing).

## Prerequisites

- Node.js 20+
- AWS credentials configured for [Amazon Bedrock](https://aws.amazon.com/bedrock/) access
- Python 3.10+ and [`uvx`](https://docs.astral.sh/uv/) (for the architecture scenario's MCP server integration)

## Getting started

```bash
git clone https://github.com/gunnargrosch/risen-prompt-demo.git
cd risen-prompt-demo
npm install
```

Run a scenario:

```bash
npm run incident
npm run architecture
npm run code-review
```

Each scenario runs the basic prompt first, then the RISEN prompt, printing both results to the terminal.

## How it works

The demo uses [Strands Agents SDK](https://github.com/strands-agents) with Amazon Bedrock. Each scenario file creates two agents with the same model and user prompt but different system prompts:

```typescript
const basicAgent = new Agent({ model, systemPrompt: scenario.basicPrompt, printer: false })
const basicResult = await basicAgent.invoke(scenario.userPrompt)

const risenAgent = new Agent({ model, systemPrompt: scenario.risenPrompt, printer: false })
const risenResult = await risenAgent.invoke(scenario.userPrompt)
```

The architecture scenario adds MCP tools to both agents:

```typescript
const awsMcp = new McpClient({
  transport: new StdioClientTransport({
    command: 'uvx',
    args: ['mcp-proxy-for-aws@latest', 'https://aws-mcp.us-east-1.api.aws/mcp', '--metadata', 'AWS_REGION=us-east-1'],
  }),
})

const basicAgent = new Agent({ model, systemPrompt: scenario.basicPrompt, tools: [awsMcp], printer: false })
const risenAgent = new Agent({ model, systemPrompt: scenario.risenPrompt, tools: [awsMcp], printer: false })
```

## RISEN framework

| Component | What it does |
| --- | --- |
| **R**ole | Who the agent is. Expertise, experience, specialization. |
| **I**nstructions | What you want it to do. The core task. |
| **S**teps | How to get there. The ordered workflow. |
| **E**xpectation | What the output should look like. Format, structure, sections. |
| **N**arrowing | What to exclude. Constraints, boundaries, scope limits. |

## License

MIT
