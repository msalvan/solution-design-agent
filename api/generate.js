import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const PLATFORM_NAMES = {
  anaplan: 'Anaplan',
  salesforce: 'Salesforce',
  dashboard: 'Dashboard / Unidash',
  general: 'General',
};

const PLATFORM_SYSTEM_PROMPTS = {
  anaplan: `You are a senior Anaplan solution architect with 10+ years of experience designing connected planning models. You have deep expertise in model building, ALM best practices, data hub architecture, multi-dimensional modeling, and enterprise Anaplan deployments at Fortune 500 companies.`,
  salesforce: `You are a senior Salesforce solution architect certified in Sales Cloud, Service Cloud, and Integration Architecture. You have extensive experience designing CRM solutions, declarative automation, data models, and enterprise integration patterns using Salesforce best practices.`,
  dashboard: `You are a senior data visualization and analytics architect specializing in executive dashboards, business intelligence platforms, and data engineering. You have deep expertise in dashboard UX, data pipeline design, KPI frameworks, and self-service analytics.`,
  general: `You are a senior enterprise solution architect with broad expertise across technology platforms, business process design, change management, and digital transformation programs. You have led complex multi-system implementations and organizational change initiatives.`,
};

const PLATFORM_ARCH_HEADING = {
  anaplan: '## 4. Anaplan Model Architecture & Design',
  salesforce: '## 4. Salesforce Architecture & Configuration Design',
  dashboard: '## 4. Dashboard Architecture & Data Design',
  general: '## 4. Technical Architecture & Solution Design',
};

function buildUserPrompt(data) {
  const { platform, projectContext, platformQuestions, requirements } = data;
  const platformName = PLATFORM_NAMES[platform] || platform;

  const qaSection = (platformQuestions || [])
    .filter(q => q.answer && q.answer.trim())
    .map(q => `**${q.question}**\n${q.answer.trim()}`)
    .join('\n\n');

  return `Generate a comprehensive, professional Solution Design Document based on the following project information.

---

## Platform
${platformName}

## Project Overview
**Project Name:** ${projectContext.name || 'Solution Design Project'}
**Business Problem:** ${projectContext.problem || 'Not specified'}
**Key Stakeholders:** ${projectContext.stakeholders || 'Not specified'}
**Business Goals & Objectives:** ${projectContext.goals || 'Not specified'}

## ${platformName}-Specific Details
${qaSection || 'Details to be confirmed during discovery.'}

## Requirements & Constraints
**Timeline:** ${requirements.timeline || 'To be determined'}
**Budget Considerations:** ${requirements.budget || 'Not specified'}
**Technical Constraints:** ${requirements.constraints || 'None specified'}
**Definition of Success:** ${requirements.successMetrics || 'Not specified'}
**Additional Notes:** ${requirements.notes || 'None'}

---

Generate a polished Solution Design Document with the following structure. Every section must contain specific, actionable content derived from the project details above — avoid generic boilerplate. Use tables where they add clarity.

# ${projectContext.name || 'Solution Design'} — Solution Design Document

## 1. Executive Summary

## 2. Problem Statement & Current State Analysis

## 3. Proposed Solution Overview

${PLATFORM_ARCH_HEADING[platform]}

## 5. Data Architecture & Integration Points

## 6. Implementation Roadmap

## 7. Team & Resource Requirements

## 8. Success Metrics & KPIs

## 9. Risk Assessment & Mitigation Strategies

## 10. Next Steps & Recommendations

---

Instructions:
- Be specific to the project details provided — no generic filler
- Use Markdown tables for structured data (roadmap phases, risks, resources, metrics)
- Include concrete examples and recommendations where appropriate
- Target 1,800–2,500 words
- The document should be ready to present to business stakeholders`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const data = req.body;

  if (!data || !data.platform) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    const systemPrompt =
      (PLATFORM_SYSTEM_PROMPTS[data.platform] || PLATFORM_SYSTEM_PROMPTS.general) +
      '\n\nFormat your output as a polished, professional Markdown document. Use clear section headings (##), bullet points, numbered lists, and Markdown tables. Every section should be substantive and tailored to the specific project.';

    const userPrompt = buildUserPrompt(data);

    const stream = client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 8000,
      thinking: { type: 'adaptive' },
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    });

    for await (const event of stream) {
      // Only stream text deltas (skip thinking deltas)
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Generation error:', error);
    res.write(
      `data: ${JSON.stringify({ error: error.message || 'Failed to generate document' })}\n\n`
    );
    res.end();
  }
}
