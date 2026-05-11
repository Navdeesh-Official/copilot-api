import { describe, expect, mock, test } from "bun:test"

// Mock consola before any imports that use it
await mock.module("consola", () => ({
  default: {
    info: mock(() => {}),
    warn: mock(() => {}),
    error: mock(() => {}),
    debug: mock(() => {}),
  },
}))

const {
  createResponsesStreamState,
  translateResponsesStreamEvent,
} = await import("~/routes/messages/responses-stream-translation")

describe("Whitespace validation in Responses API stream", () => {
  test("terminates stream on excessive whitespace in delta", () => {
    const state = createResponsesStreamState()

    // Add function call
    translateResponsesStreamEvent({
      type: "response.output_item.added",
      sequence_number: 1,
      output_index: 1,
      item: {
        id: "item-1",
        type: "function_call",
        call_id: "call-1",
        name: "test_func",
        arguments: "",
        status: "in_progress",
      },
    }, state)

    // Send excessive whitespace in delta
    const events = translateResponsesStreamEvent({
      type: "response.function_call_arguments.delta",
      item_id: "item-1",
      output_index: 1,
      sequence_number: 2,
      delta: "\n".repeat(21),
    }, state)

    expect(state.messageCompleted).toBe(true)
    const errorEvent = events.find(e => e.type === "error")
    expect(errorEvent).toBeDefined()
    if (errorEvent?.type === "error") {
      expect(errorEvent.error.message).toContain("20 consecutive whitespace")
    }
  })

  test("terminates stream on excessive whitespace in initialArguments", () => {
    const state = createResponsesStreamState()

    // Add function call with excessive whitespace in initial arguments
    const events = translateResponsesStreamEvent({
      type: "response.output_item.added",
      sequence_number: 1,
      output_index: 1,
      item: {
        id: "item-1",
        type: "function_call",
        call_id: "call-1",
        name: "test_func",
        arguments: "\n".repeat(21),
        status: "in_progress",
      },
    }, state)

    expect(state.messageCompleted).toBe(true)
    const errorEvent = events.find(e => e.type === "error")
    expect(errorEvent).toBeDefined()
    if (errorEvent?.type === "error") {
      expect(errorEvent.error.message).toContain("initial")
    }
  })

  test("terminates stream on excessive whitespace in finalArguments (done)", () => {
    const state = createResponsesStreamState()

    // Add function call
    translateResponsesStreamEvent({
      type: "response.output_item.added",
      sequence_number: 1,
      output_index: 1,
      item: {
        id: "item-1",
        type: "function_call",
        call_id: "call-1",
        name: "test_func",
        arguments: "",
        status: "in_progress",
      },
    }, state)

    // Send excessive whitespace in done event
    const events = translateResponsesStreamEvent({
      type: "response.function_call_arguments.done",
      item_id: "item-1",
      name: "test_func",
      output_index: 1,
      sequence_number: 2,
      arguments: "\n".repeat(21),
    }, state)

    expect(state.messageCompleted).toBe(true)
    const errorEvent = events.find(e => e.type === "error")
    expect(errorEvent).toBeDefined()
    if (errorEvent?.type === "error") {
      expect(errorEvent.error.message).toContain("final")
    }
  })
})
