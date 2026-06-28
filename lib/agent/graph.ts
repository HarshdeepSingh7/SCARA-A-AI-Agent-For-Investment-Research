/**
 * LangGraph Graph Definition.
 *
 * Combines nodes (Research, Analyze, Decision) and the state schema into
 * a compiled StateGraph that executes sequentially.
 */

import { StateGraph } from "@langchain/langgraph";
import { AgentStateAnnotation } from "./state";
import { researchNode, analyzeNode, decisionNode } from "./nodes";

// Instantiate the StateGraph using our state annotations schema
const workflow = new StateGraph(AgentStateAnnotation)
  // Register the three core nodes
  .addNode("research", researchNode)
  .addNode("analyze", analyzeNode)
  .addNode("decision", decisionNode)

  // Configure sequential execution edges
  .addEdge("__start__", "research")
  .addEdge("research", "analyze")
  .addEdge("analyze", "decision")
  .addEdge("decision", "__end__");

/**
 * Compiled investment research agent graph.
 * Invoked using graph.invoke({ ticker: "TICKER" })
 */
export const graph = workflow.compile();
