import type { Difficulty, ResourceKind } from "../src/generated/prisma/enums";

export interface StarterOption {
  text: string;
  isCorrect: boolean;
}

export interface StarterQuestion {
  categorySlug: string;
  prompt: string;
  explanation: string;
  difficulty: Difficulty;
  options: StarterOption[];
}

export interface StarterResource {
  categorySlug: string;
  slug: string;
  title: string;
  kind: ResourceKind;
  bodyMarkdown: string;
}

export const starterQuestions: StarterQuestion[] = [
  // =========================================================================
  // Category: databases-sql (Databases & SQL)
  // =========================================================================
  {
    categorySlug: "databases-sql",
    prompt:
      "Which ACID property guarantees that once a transaction commits, its changes survive power loss or system crashes?",
    explanation:
      "Durability ensures committed transaction changes are persisted to non-volatile storage (typically via write-ahead logging) so they are not lost on crash.",
    difficulty: "EASY",
    options: [
      { text: "Atomicity", isCorrect: false },
      { text: "Consistency", isCorrect: false },
      { text: "Isolation", isCorrect: false },
      { text: "Durability", isCorrect: true },
    ],
  },
  {
    categorySlug: "databases-sql",
    prompt:
      "Which concurrency anomaly occurs when a transaction re-executes a range query and sees newly inserted rows committed by another transaction?",
    explanation:
      "A phantom read happens when another transaction inserts or deletes rows matching a search condition between two executions of the same range query within one transaction.",
    difficulty: "MEDIUM",
    options: [
      { text: "Dirty read", isCorrect: false },
      { text: "Phantom read", isCorrect: true },
      { text: "Lost update", isCorrect: false },
      { text: "Write skew on a single row", isCorrect: false },
    ],
  },
  {
    categorySlug: "databases-sql",
    prompt:
      "Why are B+ trees preferred over plain binary search trees for disk-based database indexes?",
    explanation:
      "B+ trees have high branching factors that fit disk page sizes, keeping tree height very shallow and storing all values in linked leaf nodes for fast sequential range scans.",
    difficulty: "HARD",
    options: [
      {
        text: "B+ trees keep all data in memory and never touch disk pages",
        isCorrect: false,
      },
      {
        text: "High fan-out reduces disk I/O depth and linked leaves accelerate range scans",
        isCorrect: true,
      },
      {
        text: "B+ trees do not require rebalancing after deletions",
        isCorrect: false,
      },
      {
        text: "B+ trees support only equality lookups and skip sorting keys",
        isCorrect: false,
      },
    ],
  },

  // =========================================================================
  // Category: operating-systems (Operating Systems)
  // =========================================================================
  {
    categorySlug: "operating-systems",
    prompt:
      "Which of the following is NOT one of the four Coffman conditions required for a deadlock to occur?",
    explanation:
      "Deadlock requires mutual exclusion, hold and wait, no preemption, and circular wait. Preemptive scheduling allows the OS to interrupt CPU execution and does not cause deadlock.",
    difficulty: "EASY",
    options: [
      { text: "Mutual exclusion", isCorrect: false },
      { text: "Circular wait", isCorrect: false },
      { text: "Hold and wait", isCorrect: false },
      { text: "Preemptive scheduling", isCorrect: true },
    ],
  },
  {
    categorySlug: "operating-systems",
    prompt:
      "What is the primary distinction between a process and a thread within the same process?",
    explanation:
      "Threads within the same process share virtual address space, heap, and open file descriptors, whereas separate processes have isolated address spaces.",
    difficulty: "MEDIUM",
    options: [
      {
        text: "Threads share the process address space and heap while maintaining separate stacks and registers",
        isCorrect: true,
      },
      {
        text: "Processes share the same call stack while threads have isolated memory maps",
        isCorrect: false,
      },
      {
        text: "Threads cannot run concurrently on multi-core processors",
        isCorrect: false,
      },
      {
        text: "Context switching between processes is faster than between threads",
        isCorrect: false,
      },
    ],
  },
  {
    categorySlug: "operating-systems",
    prompt:
      "What causes thrashing in a virtual memory system using demand paging?",
    explanation:
      "Thrashing happens when the combined working sets of active processes exceed physical RAM, causing the OS to spend more time swapping pages in and out than executing instructions.",
    difficulty: "HARD",
    options: [
      {
        text: "A process allocates memory exclusively on the call stack",
        isCorrect: false,
      },
      {
        text: "Active working sets exceed physical frames, leading to continuous page faults",
        isCorrect: true,
      },
      {
        text: "The Translation Lookaside Buffer (TLB) caches too many entries",
        isCorrect: false,
      },
      {
        text: "Hardware interrupts are disabled during user-space system calls",
        isCorrect: false,
      },
    ],
  },

  // =========================================================================
  // Category: dsa (Data Structures & Algorithms)
  // =========================================================================
  {
    categorySlug: "dsa",
    prompt:
      "What is the worst-case time complexity of binary search on a sorted array of n elements?",
    explanation:
      "Binary search halves the remaining search interval on every comparison, requiring at most floor(log2 n) + 1 steps.",
    difficulty: "EASY",
    options: [
      { text: "O(1)", isCorrect: false },
      { text: "O(log n)", isCorrect: true },
      { text: "O(n)", isCorrect: false },
      { text: "O(n log n)", isCorrect: false },
    ],
  },
  {
    categorySlug: "dsa",
    prompt:
      "Which data structure is used to implement Breadth-First Search (BFS) on an unweighted graph?",
    explanation:
      "BFS explores vertices level by level in First-In, First-Out (FIFO) order, which requires a queue.",
    difficulty: "MEDIUM",
    options: [
      { text: "Stack", isCorrect: false },
      { text: "Queue", isCorrect: true },
      { text: "Min-heap", isCorrect: false },
      { text: "Disjoint-set union", isCorrect: false },
    ],
  },
  {
    categorySlug: "dsa",
    prompt:
      "Why does Quick Sort degrade to O(n^2) time complexity on already-sorted input when choosing the first or last element as pivot?",
    explanation:
      "Picking an extreme element on sorted input produces partitions of size 0 and n - 1 at every step, resulting in n recursive levels doing O(n) work each.",
    difficulty: "HARD",
    options: [
      {
        text: "Each partition splits the array into sizes 0 and n - 1, creating n recursive levels",
        isCorrect: true,
      },
      {
        text: "Swapping adjacent elements requires O(n) auxiliary memory per call",
        isCorrect: false,
      },
      {
        text: "The pivot comparison overflows the call stack after log n steps",
        isCorrect: false,
      },
      {
        text: "Sorted inputs prevent in-place partitioning from terminating",
        isCorrect: false,
      },
    ],
  },

  // =========================================================================
  // Category: system-design (System Design)
  // =========================================================================
  {
    categorySlug: "system-design",
    prompt:
      "What is the primary purpose of a reverse proxy in front of web application servers?",
    explanation:
      "A reverse proxy sits in front of backend servers to handle TLS termination, load balancing, caching, and request routing while hiding internal server topology.",
    difficulty: "EASY",
    options: [
      {
        text: "To route client requests to backend servers while handling TLS termination, caching, and load balancing",
        isCorrect: true,
      },
      {
        text: "To hide client IP addresses from external public websites on behalf of users",
        isCorrect: false,
      },
      {
        text: "To replace relational databases with in-memory key-value storage",
        isCorrect: false,
      },
      {
        text: "To compile frontend TypeScript bundles at runtime",
        isCorrect: false,
      },
    ],
  },
  {
    categorySlug: "system-design",
    prompt:
      "How does consistent hashing improve distributed caching compared to modulo hashing (hash(key) % N)?",
    explanation:
      "Consistent hashing maps both keys and nodes onto a hash ring so adding or removing a node only remaps approximately 1/N of keys instead of nearly all keys.",
    difficulty: "MEDIUM",
    options: [
      {
        text: "It eliminates network partitions between cache replicas",
        isCorrect: false,
      },
      {
        text: "Adding or removing a node remaps only a small fraction (~1/N) of keys rather than almost all keys",
        isCorrect: true,
      },
      {
        text: "It guarantees strong consistency without replication lag",
        isCorrect: false,
      },
      {
        text: "It stores every key on all nodes simultaneously for O(1) writes",
        isCorrect: false,
      },
    ],
  },
  {
    categorySlug: "system-design",
    prompt:
      "In a write-heavy distributed system using a cache-aside strategy, what is the 'thundering herd' (cache stampede) problem?",
    explanation:
      "When a popular cached key expires, many concurrent requests miss the cache simultaneously and hit the backing database at once, causing latency spikes or outages.",
    difficulty: "HARD",
    options: [
      {
        text: "Replicas fall behind the primary database during bulk schema migrations",
        isCorrect: false,
      },
      {
        text: "Many concurrent requests miss an expired hot key simultaneously and overwhelm the database",
        isCorrect: true,
      },
      {
        text: "A load balancer sends all traffic to a single healthy node after a health check passes",
        isCorrect: false,
      },
      {
        text: "Background garbage collection pauses all cache nodes at the exact same millisecond",
        isCorrect: false,
      },
    ],
  },
];

export const starterResources: StarterResource[] = [
  {
    categorySlug: "dsa",
    slug: "big-o-complexity-table",
    title: "Big-O Time & Space Complexity Reference",
    kind: "TABLE",
    bodyMarkdown: `# Big-O Complexity Reference

## Common Data Structure Operations

| Data Structure | Access | Search | Insertion | Deletion | Space |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Array | O(1) | O(n) | O(n) | O(n) | O(n) |
| Hash Table | N/A | O(1) avg | O(1) avg | O(1) avg | O(n) |
| Binary Search Tree (Balanced) | O(log n) | O(log n) | O(log n) | O(log n) | O(n) |
| Binary Heap | O(1) min/max | O(n) | O(log n) | O(log n) | O(n) |
| Doubly Linked List | O(n) | O(n) | O(1) | O(1) | O(n) |

## Sorting Algorithms

| Algorithm | Best | Average | Worst | Extra Space |
| :--- | :--- | :--- | :--- | :--- |
| Merge Sort | O(n log n) | O(n log n) | O(n log n) | O(n) |
| Quick Sort | O(n log n) | O(n log n) | O(n^2) | O(log n) |
| Heap Sort | O(n log n) | O(n log n) | O(n log n) | O(1) |
| Binary Search (on sorted array) | O(1) | O(log n) | O(log n) | O(1) |

## Quick Rules of Thumb

- Drop constant factors and lower-order terms when comparing asymptotic growth.
- Nested loops over the same input typically indicate **O(n^2)** time.
- Halving the search space on each iteration indicates **O(log n)** time.
`,
  },
  {
    categorySlug: "system-design",
    slug: "cap-theorem-cheatsheet",
    title: "CAP Theorem & Consistency Cheat Sheet",
    kind: "CHEATSHEET",
    bodyMarkdown: `# CAP Theorem Cheat Sheet

## Core Guarantees

The CAP theorem states that in the presence of a **network partition**, a distributed data store can provide at most two of the following three properties:

- **Consistency (C):** Every read receives the most recent write or an error.
- **Availability (A):** Every request receives a non-error response, without guaranteeing it contains the most recent write.
- **Partition Tolerance (P):** The system continues operating despite dropped or delayed messages between network nodes.

## Trade-Offs During a Partition

| Mode | Behavior Under Partition | Typical Examples | Best Fit |
| :--- | :--- | :--- | :--- |
| CP | Rejects or blocks writes/reads on the minority side to preserve linearizability | ZooKeeper, etcd, HBase | Distributed locks, leader election, financial balances |
| AP | Accepts reads and writes on all reachable nodes and reconciles conflicts later | Cassandra, DynamoDB (eventual mode) | Shopping carts, activity feeds, telemetry |

## Practical Notes

- Network partitions are unavoidable in distributed systems, so real-world choices are between **CP** and **AP** during failure.
- **PACELC** extends CAP: even when there is no partition (**E**), systems still trade off **L**atency against **C**onsistency.
`,
  },
];
