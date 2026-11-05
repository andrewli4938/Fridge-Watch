# FridgeWatch

## Frontend setup

The React + TypeScript frontend lives in `frontend/`. Use Node.js 22.12 or newer:

```bash
cd frontend
npm ci
npm run dev
```

The app intentionally renders a blank page until feature work begins. See
[the frontend README](frontend/README.md) for the setup explanation, checks, and
instructions for adding shadcn/ui components.

## Contributors
- **Rin Kaur**
- **Andrew Li**
- **Donovan Thomas**
- **Jennifer Wolfe**
- **Israel Tellez**

**Course:** CSE115A - Intro to Software Engineering

**Folders:**
Fridge-Watch/
├── agent-files/                  # Everything for AI coding agents
│   ├── .specify/                 # Spec-driven development workspace (Spec Kit)
│   │   ├── memory/               # Persistent project context agents read each session
│   │   └── specs/                # Feature specs and plans agents build from
│   └── roles/                    # Role prompts that define how an agent behaves
│       ├── planner.md            # Breaks features into small, ordered tasks
│       ├── reviewer.md           # Reviews code against the team rules and checklist
│       └── test-writer.md        # Writes pytest tests for endpoints and pure functions
│
├── docs/                         # Planning documents
│   ├── release-plan.txt          # Overall release goals and milestones
│   └── sprint2-plan.txt          # Sprint 2 tasks, owners, and deadlines
│
├── guidelines/                   # Rules everyone follows, human or agent
│   ├── code-rules/
│   │   ├── code-style.md         # Naming conventions, type hints, export style
│   │   └── testing.md            # What must be tested and how
│   └── team-rules/
│       ├── constitution.md       # Core team principles: learning, review, contract-first
│       ├── CONTRACT.md           # API endpoints, request/response shapes, DB schema
│       └── DEFINITION_OF_DONE.md # Checklist a task must meet before it can be merged
│
└── README.md                     # Project overview and setup

