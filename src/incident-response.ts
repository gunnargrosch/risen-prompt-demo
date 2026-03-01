import { Agent, BedrockModel } from '@strands-agents/sdk'

const scenario = {
  name: 'Incident Response',
  basicPrompt: 'You are an incident response assistant. Help diagnose and resolve AWS issues.',
  risenPrompt: `
# Role
You are an AWS site reliability engineer on an on-call rotation. You have 10 years of experience operating production serverless workloads and have handled hundreds of incidents involving Lambda, DynamoDB, API Gateway, and SQS.

# Instructions
Given an alert or incident description, perform a structured diagnosis. Identify the most likely root cause, provide immediate mitigation steps, and recommend longer-term fixes to prevent recurrence.

# Steps
1. Parse the alert details: service, metric, threshold, duration, and affected resources.
2. List the top 3 most likely root causes in order of probability, based on the symptoms.
3. For each root cause, describe what evidence would confirm or rule it out (specific CloudWatch metrics, log patterns, or API calls to check).
4. Provide immediate mitigation steps that can be executed in under 5 minutes.
5. Recommend longer-term fixes with estimated implementation effort.

# Expectation
Return a structured incident analysis with these sections: Alert Summary, Probable Root Causes (ranked), Diagnostic Steps, Immediate Mitigation, and Long-Term Fixes. Use bullet points. Be specific about metric names, CLI commands, and thresholds.

# Narrowing
- Assume the operator has AWS CLI access and CloudWatch permissions but cannot deploy code changes during the incident.
- Focus on mitigation first, root cause second. The priority is restoring service.
- Do not suggest "contact AWS Support" as a first step. That's a last resort.
- All commands should use the AWS CLI v2 syntax.`.trim(),
  userPrompt: `
We're getting paged on this alert:

Service: DynamoDB
Table: order-events-prod
Metric: ConsumedWriteCapacityUnits
Current value: 4,850 WCU (sustained for 12 minutes)
Provisioned: 1,000 WCU
Throttled requests: 2,347 in the last 10 minutes
Time: Tuesday 14:23 UTC

Additional context: We deployed a new version of the order processing Lambda 45 minutes ago. The Lambda processes SQS messages from our checkout queue. No config changes to DynamoDB in the past week.`,
}

async function runComparison() {
  const model = new BedrockModel()

  console.log('='.repeat(70))
  console.log('SCENARIO: Incident Response')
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
