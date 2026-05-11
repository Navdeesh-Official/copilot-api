import {
  type AnthropicResponse,
  type AnthropicStreamEventData,
} from "./anthropic-types"

export function mapOpenAIStopReasonToAnthropic(
  finishReason: "stop" | "length" | "tool_calls" | "content_filter" | null,
): AnthropicResponse["stop_reason"] {
  if (finishReason === null) {
    return null
  }
  const stopReasonMap = {
    stop: "end_turn",
    length: "max_tokens",
    tool_calls: "tool_use",
    content_filter: "end_turn",
  } as const
  return stopReasonMap[finishReason]
}

export const MAX_CONSECUTIVE_FUNCTION_CALL_WHITESPACE = 20

export class FunctionCallArgumentsValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "FunctionCallArgumentsValidationError"
  }
}

export const updateWhitespaceRunState = (
  previousCount: number,
  chunk: string,
): {
  nextCount: number
  exceeded: boolean
} => {
  let count = previousCount

  for (const char of chunk) {
    if (char === "\r" || char === "\n" || char === "\t") {
      count += 1
      if (count > MAX_CONSECUTIVE_FUNCTION_CALL_WHITESPACE) {
        return { nextCount: count, exceeded: true }
      }
      continue
    }

    if (char !== " ") {
      count = 0
    }
  }

  return { nextCount: count, exceeded: false }
}

export const buildErrorEvent = (message: string): AnthropicStreamEventData => ({
  type: "error",
  error: {
    type: "api_error",
    message,
  },
})
