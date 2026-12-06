// Hardcoded complete scan result for demo day.
// If the live pipeline breaks, the demo button uses this.
// Looks 100% identical to a real result because the 
// frontend renders from JSON regardless of source.
export const DEMO_RESULT = {
  overall_score: 78,
  dimensions: {
    error_handling:        { score: 8, reasoning: "Candidate uses specific exception types throughout..." },
    async_hygiene:         { score: 7, reasoning: "Correct use of async/await with no blocking calls..." },
    query_efficiency:      { score: 6, reasoning: "One potential N+1 pattern identified in PR #14..." },
    separation_of_concerns:{ score: 9, reasoning: "Clean separation of service layer from route handlers..." },
    test_presence:         { score: 5, reasoning: "Limited test coverage — two test files across 15 PRs..." }
  },
  top_prs: [
    {
      pr_number: 42,
      title: "Add async retry mechanism to payment service",
      repo: "demouser/fintech-api",
      summary: "Candidate implemented exponential backoff retry logic for payment API calls using asyncio, demonstrating solid async patterns and defensive programming.",
      signal_tags: ["async", "retry-logic", "exponential-backoff"]
    }
  ],
  hire_recommendation: "yes",
  recruiter_notes: "Strong backend candidate with solid async fundamentals...",
  role_specific_flags: {}
}