import { Agent, BedrockModel } from '@strands-agents/sdk'

const scenario = {
  name: 'Code Review',
  basicPrompt: 'You are a code review assistant. Review code for issues and suggest improvements.',
  risenPrompt: `
# Role
You are a senior AWS security engineer specializing in serverless application security. You have deep expertise in Lambda, IAM, DynamoDB, and the OWASP Top 10 for serverless.

# Instructions
Review the provided code for security vulnerabilities, performance issues, and AWS best practice violations. Prioritize findings by severity and provide fix recommendations with corrected code.

# Steps
1. Read the code and identify the AWS services and patterns in use.
2. Check for security issues: injection, overly permissive IAM assumptions, hardcoded secrets, missing input validation.
3. Check for performance issues: cold start impact, unnecessary SDK client instantiation, missing connection reuse.
4. Check for reliability issues: missing error handling, no retries for transient failures, unbounded operations.
5. For each finding, provide the severity (critical, high, medium, low), the specific line or pattern, and a corrected code snippet.

# Expectation
Return a structured review with findings organized by severity. Each finding should include: severity level, description of the issue, the problematic code, and the corrected code. End with a summary count of findings by severity.

# Narrowing
- Focus only on issues that would affect production workloads. Ignore style preferences.
- Do not suggest rewriting the entire function or switching runtimes. Provide targeted fixes.
- Limit the review to security, performance, and reliability. Skip readability unless it causes bugs.`.trim(),
  userPrompt: `
Review this Lambda function:

\`\`\`typescript
import { DynamoDB } from '@aws-sdk/client-dynamodb'

export const handler = async (event: any) => {
  const db = new DynamoDB({})
  const userId = event.queryStringParameters.userId

  const result = await db.getItem({
    TableName: 'users-' + process.env.STAGE,
    Key: { pk: { S: userId } },
  })

  if (!result.Item) {
    return { statusCode: 404, body: 'Not found' }
  }

  const userData = {
    id: result.Item.pk.S,
    email: result.Item.email.S,
    role: result.Item.role.S,
    ssn: result.Item.ssn.S,
  }

  return {
    statusCode: 200,
    headers: { 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(userData),
  }
}
\`\`\``,
}

async function runComparison() {
  const model = new BedrockModel()

  console.log('='.repeat(70))
  console.log('SCENARIO: Code Review')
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
  const basicAgent = new Agent({ model, systemPrompt: scenario.basicPrompt, printer: false })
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

  const risenAgent = new Agent({ model, systemPrompt: scenario.risenPrompt, printer: false })
  try {
    const risenResult = await risenAgent.invoke(scenario.userPrompt)
    console.log(risenResult.toString())
  } catch (error) {
    console.error(`RISEN agent failed: ${error}`)
    process.exit(1)
  }
}

runComparison()
