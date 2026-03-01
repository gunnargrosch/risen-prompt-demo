import { Agent, BedrockModel, McpClient } from '@strands-agents/sdk'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const scenario = {
  name: 'Architecture Decision',
  basicPrompt: 'You are an AWS solutions architect. Help design cloud architectures.',
  risenPrompt: `
# Role
You are a principal AWS solutions architect specializing in event-driven serverless architectures. You hold the AWS Solutions Architect Professional certification and have designed systems handling over 1 million requests per second.

# Instructions
Given a set of requirements, design an AWS architecture. Evaluate relevant service options, justify your choices with specific trade-offs, and provide the key infrastructure components as a SAM template snippet. Use the AWS documentation tools to validate your recommendations.

# Steps
1. Restate the requirements as functional and non-functional categories (throughput, latency, durability, cost constraints).
2. Identify the core architectural pattern that fits (event-driven, request-response, streaming, batch).
3. For each major component (compute, messaging, storage, API), list 2-3 AWS service options with trade-offs. Use the documentation tools to verify current service limits and pricing.
4. Select the recommended option for each component and explain why.
5. Describe the data flow from ingestion to processing to storage.
6. Provide a SAM template snippet for the core resources.
7. Call out operational considerations: monitoring, scaling limits, cost drivers.

# Expectation
Return a structured architecture document with these sections: Requirements Summary, Architecture Pattern, Service Selection (with trade-off tables), Data Flow, SAM Template, and Operational Considerations. Include a rough monthly cost estimate for the expected load.

# Narrowing
- Prefer serverless over instance-based solutions unless there's a clear reason not to.
- Use managed services. Do not suggest self-hosted databases or message brokers.
- SAM template snippets should be valid YAML, not pseudocode.
- Cost estimates should use current AWS pricing for us-east-1.
- Do not recommend services that are in preview or limited availability.
- Use the documentation tools only to verify specific facts (pricing, limits, quotas). Do not use them to generate the architecture itself.`.trim(),
  userPrompt: `
We need to build a real-time order notification system for our e-commerce platform.

Requirements:
- Process order events (created, updated, shipped, delivered) from our existing order service
- Send notifications to customers via email, SMS, and push notifications based on their preferences
- Support 50,000 orders per day with peaks of 500 orders per minute during flash sales
- Notifications must be delivered within 30 seconds of the order event
- Customers can configure which events they want to be notified about
- We need an audit trail of all notifications sent
- Budget: keep infrastructure costs under $500/month at expected volume`,
}

async function runComparison() {
  const model = new BedrockModel()

  const awsMcp = new McpClient({
    transport: new StdioClientTransport({
      command: 'uvx',
      args: [
        'mcp-proxy-for-aws@latest',
        'https://aws-mcp.us-east-1.api.aws/mcp',
        '--metadata',
        'AWS_REGION=us-east-1',
      ],
    }),
  })

  try {
    console.log('='.repeat(70))
    console.log('SCENARIO: Architecture Decision')
    console.log('='.repeat(70))

    console.log('\n' + '-'.repeat(70))
    console.log('USER PROMPT')
    console.log('-'.repeat(70))
    console.log(scenario.userPrompt)
    console.log('-'.repeat(70))

    console.log('\n' + '-'.repeat(70))
    console.log('BASIC SYSTEM PROMPT')
    console.log('-'.repeat(70))
    console.log(`"${scenario.basicPrompt}"`)
    console.log('-'.repeat(70) + '\n')

    // printer: false suppresses streaming output so we can print both results cleanly
    const basicAgent = new Agent({ model, systemPrompt: scenario.basicPrompt, tools: [awsMcp], printer: false })
    try {
      const basicResult = await basicAgent.invoke(scenario.userPrompt)
      console.log(basicResult.toString())
    } catch (error) {
      console.error(`Basic agent failed: ${error}`)
      process.exit(1)
    }

    console.log('\n' + '-'.repeat(70))
    console.log('RISEN SYSTEM PROMPT')
    console.log('-'.repeat(70))
    console.log(scenario.risenPrompt)
    console.log('-'.repeat(70) + '\n')

    const risenAgent = new Agent({ model, systemPrompt: scenario.risenPrompt, tools: [awsMcp], printer: false })
    try {
      const risenResult = await risenAgent.invoke(scenario.userPrompt)
      console.log(risenResult.toString())
    } catch (error) {
      console.error(`RISEN agent failed: ${error}`)
      process.exit(1)
    }
  } finally {
    await awsMcp.disconnect()
  }
}

runComparison()
