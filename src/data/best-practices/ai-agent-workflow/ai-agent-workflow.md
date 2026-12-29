---
title:
  it: AI Agent Workflow (Paperclip & Specs)
  en: AI Agent Workflow (Paperclip & Specs)
brief:
  it: >-
    Guida operativa da AI-native System Architect: partire dalle specifiche
    Markdown e UML/ER, pattern Paperclip multi-agente, regole modulari e quality
    gate automatici obbligatori.
  en: >-
    Operational guide for AI-native System Architects: Markdown specs and UML/ER
    before code, Paperclip multi-agent slicing, modular rules, and mandatory
    automated quality gates.
description:
  it: >-
    Come guidare agenti AI in modo ingegneristico e prevedibile: specifiche
    chiare prima del codice, isolamento del contesto con pattern Paperclip,
    regole modulari e gate automatici (schema, Vitest, Playwright desktop/mobile
    e build) prima di ogni commit.
  en: >-
    How to orchestrate AI coding agents reliably: clear Markdown specs before
    code, context isolation via the Paperclip pattern, modular rule files, and
    automated gates (schema, Vitest, desktop/mobile Playwright, and build)
    before every commit.
group: Best Practices
otherGroups: []
type: best-practice
order: 10
source: personal
isNew: true
related:
  - ai-e-utilizzo-pratico
  - clean-code-architettura
  - npm-playwright-e2e
faqs:
  - q:
      it: >-
        Perché scrivere una specifica Markdown prima di chiedere codice a un
        agente AI?
      en: Why write a Markdown spec before asking an AI agent to write code?
    a:
      it: >-
        Senza vincoli espliciti (schema dati, comportamenti attesi, limiti
        responsive e sicurezza) l’agente riempie le ambiguità con ipotesi
        arbitrarie che generano riscritture costose. Una specifica breve di
        15–30 righe fissa la rotta fin dal primo turno.
      en: >-
        Without explicit constraints (data schemas, edge cases, responsive and
        security rules), agents fill ambiguity with arbitrary guesses that
        trigger expensive rewrites. A crisp 15–30 line spec locks direction from
        turn one.
  - q:
      it: Cos’è il pattern Paperclip nell’orchestrazione di agenti AI?
      en: What is the Paperclip pattern in AI agent orchestration?
    a:
      it: >-
        È la disciplina di spezzare un progetto complesso in piccoli anelli/fasi
        chiuse e verificabili (Spec → Plan → Edit mirato → Test/Build),
        collegando ogni fase alla successiva solo dopo aver superato il gate
        automatico e mantenendo il contesto pulito.
      en: >-
        It is the discipline of breaking complex engineering goals into small,
        self-contained verifiable loops (Spec → Plan → Focused Edit →
        Test/Build), linking one phase to the next only after automated gates
        pass with a clean context.
---

