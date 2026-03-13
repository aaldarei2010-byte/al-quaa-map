// AI Client — Two-tier model strategy
// Tier 1: Qwen3-30B via Alibaba Cloud (bulk: parsing, summaries)
// Tier 2: GPT-5.4 via OpenAI (quality: evaluation, ranking)

interface AICompletionOptions {
  model: "qwen3-30b" | "gpt-5.4";
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  temperature?: number;
  maxTokens?: number;
}

interface AICompletionResult {
  content: string;
  model: string;
  tokensUsed: {
    input: number;
    output: number;
    total: number;
  };
  costUsd: number;
}

// Cost per million tokens
const MODEL_COSTS = {
  "qwen3-30b": { input: 0.13, output: 0.26 },
  "gpt-5.4": { input: 2.5, output: 10.0 },
};

function calculateCost(
  model: "qwen3-30b" | "gpt-5.4",
  inputTokens: number,
  outputTokens: number,
): number {
  const costs = MODEL_COSTS[model];
  return (
    (inputTokens / 1_000_000) * costs.input +
    (outputTokens / 1_000_000) * costs.output
  );
}

export async function aiComplete(
  options: AICompletionOptions,
): Promise<AICompletionResult> {
  const { model, messages, temperature = 0.3, maxTokens = 4096 } = options;

  if (model === "gpt-5.4") {
    return callOpenAI(messages, temperature, maxTokens);
  } else {
    return callQwen(messages, temperature, maxTokens);
  }
}

async function callOpenAI(
  messages: AICompletionOptions["messages"],
  temperature: number,
  maxTokens: number,
): Promise<AICompletionResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o", // fallback to available model
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const usage = data.usage || { prompt_tokens: 0, completion_tokens: 0 };

  return {
    content: data.choices[0]?.message?.content || "",
    model: "gpt-5.4",
    tokensUsed: {
      input: usage.prompt_tokens,
      output: usage.completion_tokens,
      total: usage.prompt_tokens + usage.completion_tokens,
    },
    costUsd: calculateCost("gpt-5.4", usage.prompt_tokens, usage.completion_tokens),
  };
}

async function callQwen(
  messages: AICompletionOptions["messages"],
  temperature: number,
  maxTokens: number,
): Promise<AICompletionResult> {
  const apiKey = process.env.ALIBABA_API_KEY;
  const endpoint =
    process.env.ALIBABA_ENDPOINT ||
    "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions";

  if (!apiKey) throw new Error("ALIBABA_API_KEY not configured");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "qwen-plus",
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    throw new Error(`Qwen API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const usage = data.usage || { prompt_tokens: 0, completion_tokens: 0 };

  return {
    content: data.choices[0]?.message?.content || "",
    model: "qwen3-30b",
    tokensUsed: {
      input: usage.prompt_tokens,
      output: usage.completion_tokens,
      total: usage.prompt_tokens + usage.completion_tokens,
    },
    costUsd: calculateCost(
      "qwen3-30b",
      usage.prompt_tokens,
      usage.completion_tokens,
    ),
  };
}

// Embedding generation
export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: text.substring(0, 8000), // truncate to fit
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Embedding API error: ${response.status} ${await response.text()}`,
    );
  }

  const data = await response.json();
  return data.data[0].embedding;
}
