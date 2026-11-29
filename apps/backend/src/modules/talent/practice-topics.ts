type Question = { prompt: string; choices: string[]; answer: number; explanation: string };
type Topic = { id: string; name: string; description: string; questions: Question[] };

export const practiceTopics: Topic[] = [
  {
    id: "javascript", name: "JavaScript", description: "Closures, the event loop, and async patterns",
    questions: [
      { prompt: "What does a closure retain after its outer function returns?", choices: ["Only the returned value", "Access to its surrounding lexical bindings", "A snapshot of the global scope"], answer: 1, explanation: "A closure keeps access to the lexical bindings from the scope in which it was created." },
      { prompt: "Which callback normally runs first after the current stack clears?", choices: ["A callback scheduled with setTimeout(..., 0)", "Both callbacks run together", "A callback queued with Promise.resolve().then(...)"], answer: 2, explanation: "Promise callbacks run as microtasks, before the next timer task." },
    ],
  },
  {
    id: "react", name: "React", description: "Hooks, rendering, and state updates",
    questions: [
      { prompt: "When does React run an effect's cleanup if its dependencies change?", choices: ["Before running the replacement effect", "Only when the page reloads", "After running the replacement effect"], answer: 0, explanation: "React cleans up the previous effect before setting up the effect for the new dependencies." },
      { prompt: "Which state update safely increments a count from its pending value?", choices: ["count += 1", "setCount(previous => previous + 1)", "setCount(count++)"], answer: 1, explanation: "A functional updater receives the pending state and can be queued with other updates." },
    ],
  },
  {
    id: "sql", name: "SQL", description: "Joins, aggregates, and query plans",
    questions: [
      { prompt: "Which join keeps customers who have placed no orders?", choices: ["INNER JOIN orders", "CROSS JOIN orders", "LEFT JOIN orders from customers"], answer: 2, explanation: "A left join keeps unmatched rows from the left table. The order columns for those rows are NULL." },
      { prompt: "After that left join, what counts only rows with an order ID?", choices: ["COUNT(orders.id)", "COUNT(*)", "COUNT(customers.id)"], answer: 0, explanation: "COUNT(orders.id) skips NULL order IDs, so unmatched customers can have a count of zero." },
    ],
  },
  {
    id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps",
    questions: [
      { prompt: "Which data structure processes elements in first-in, first-out order?", choices: ["Stack", "Queue", "Set"], answer: 1, explanation: "A queue removes the earliest element added among those still present." },
      { prompt: "Which structure exposes the minimum element at its root?", choices: ["A hash set", "An unsorted array", "A min heap"], answer: 2, explanation: "Each parent in a min heap is no greater than its children, so the root holds a minimum." },
    ],
  },
  {
    id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity",
    questions: [
      { prompt: "What does standard binary search require of the array?", choices: ["Its values are sorted", "It contains only distinct numbers", "It has an even length"], answer: 0, explanation: "Sorted order lets each comparison discard half of the remaining interval." },
      { prompt: "Which traversal finds shortest paths by edge count in an unweighted graph?", choices: ["Depth-first search", "Breadth-first search", "In-order traversal"], answer: 1, explanation: "Breadth-first search visits vertices in increasing distance from the start vertex." },
    ],
  },
];
