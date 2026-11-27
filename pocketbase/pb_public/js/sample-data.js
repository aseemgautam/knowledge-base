// Static data from the mock-up. Replaced by PocketBase records in phase 3.

export const categories = [
    { id: "orchestration", name: "Orchestration", color: "blue", sort_order: 1, is_system: false },
    { id: "memory", name: "Context & Memory", color: "purple", sort_order: 2, is_system: false },
    { id: "skills", name: "Skills", color: "green", sort_order: 3, is_system: false },
    { id: "practices", name: "Best Practices", color: "orange", sort_order: 4, is_system: false },
    { id: "uncategorised", name: "Uncategorised", color: "grey", sort_order: 5, is_system: true },
]

export const links = [
    {
        id: "1", kind: "github", category: "orchestration", title: "agent-router",
        url: "https://github.com/example-org/agent-router",
        summary: "Sample card: routes tasks between agents and tools.",
        description: "Sample description: a longer explanation of what this link is and when it is worth using.",
        notes: "Sample note: your own thoughts, ideas to try, or caveats.",
    },
    {
        id: "2", kind: "web", category: "orchestration", title: "Multi-agent patterns",
        url: "https://example.com/blog/multi-agent-patterns",
        summary: "Sample card: article on coordinating several agents.",
    },
    {
        id: "3", kind: "github", category: "memory", title: "memory-store",
        url: "https://github.com/example-org/memory-store",
        summary: "Sample card: persistent memory layer for agents.",
        notes: "Sample note: compare with the other memory options before choosing.",
    },
    {
        id: "4", kind: "web", category: "memory", title: "Managing long context",
        url: "https://docs.example.com/managing-long-context",
        summary: "Sample card: docs page on context windows.",
    },
    {
        id: "5", kind: "github", category: "skills", title: "skill-pack",
        url: "https://github.com/example-org/skill-pack",
        summary: "Sample card: reusable skill folders for agents.",
    },
    {
        id: "6", kind: "web", category: "practices", title: "Prompting guide",
        url: "https://example.com/prompting-guide",
        summary: "Sample card: practical tips for writing prompts.",
    },
    {
        id: "7", kind: "github", category: "practices", title: "agent-eval-checklist",
        url: "https://github.com/example-org/agent-eval-checklist",
        summary: "Sample card: checklist for evaluating agents.",
    },
    {
        id: "8", kind: "web", category: "uncategorised", title: "Interesting read",
        url: "https://example.com/interesting-read",
        summary: "Sample card: saved now, filed later.",
    },
]
