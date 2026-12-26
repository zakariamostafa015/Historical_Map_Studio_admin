---
name: integration-architecture
description: Design or review Historical Map Studio integration boundaries, Admin extraction, shared GIS ownership and published-read interfaces.
---

# Integration Architecture

Compare JSON and test adapters for the same task and state. Trace static, dynamic, alias, type-only and re-export edges from both roots. Log actual tools and the full path of any violation. A needed schema or API change requires old/new versions, defaults, compatibility, migration tests, recovery and separate owner approval. See [UX approvals](../../../docs/product-reimagining/APPROVALS.md) and [adapter tests](../../../docs/product-reimagining/FRONTEND_ARCHITECTURE.md).

Use when a proposed change crosses the Admin, public, application or persistence boundary. Classify the actual symbols and their callers before choosing a shared location. A map directory contains both reusable rendering and visitor navigation.

Read the [dependency matrix and measured edges](../../../docs/platform-integration/ADMIN_EXTRACTION.md) and [contract inventory](../../../docs/platform-integration/ARCHITECTURE.md). Trace from both route entry points, including lazy imports and type-only dependencies. Put concrete adapters at composition roots. Keep the public reader published-only and pass preview values from the Admin session.

Run the documented import probe, inspect transitive reachability and demonstrate an isolated Admin mount and a public mount without write capabilities. Record blocked edges and their phase owners.

Avoid importing a public page to reuse a card, passing Admin state to the public route, or creating a new package to conceal a cycle. A physical split, dependency pin or backend needs separate approval.
