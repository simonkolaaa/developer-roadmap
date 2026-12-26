---
title:
  it: Clean Code & Architettura
  en: Clean Code & Architecture
brief:
  it: >-
    Checklist concreta per codice leggibile, principi SOLID/KISS/YAGNI,
    separazione UI/Logica/Dati, gestione errori pulita e refactoring sicuro.
  en: >-
    Concrete checklist for readable code, SOLID/KISS/YAGNI principles,
    UI/Logic/Data separation, clean error handling, and safe refactoring.
description:
  it: >-
    Regole pratiche per mantenere un progetto veloce da capire e facile da
    estendere nel tempo senza cadere nella sovra-ingegneria.
  en: >-
    Pragmatic rules for keeping codebases effortless to read and extend over
    time without falling into over-engineering.
group: Best Practices
otherGroups: []
type: best-practice
order: 7
source: personal
isNew: true
related:
  - programmazione-oggetti
  - software-architect
  - come-iniziare-un-progetto
faqs:
  - q:
      it: Quando l’astrazione diventa dannosa (sovra-ingegneria)?
      en: When does abstraction become harmful (over-engineering)?
    a:
      it: >-
        Quando crei interfacce, factory o livelli extra per un solo caso d’uso
        ipotetico futuro. Applica la Rule of Three: un po’ di duplicazione
        chiara è preferibile a un’astrazione sbagliata.
      en: >-
        When you introduce factories, interfaces, or extra layers for a single
        hypothetical future case. Follow the Rule of Three: a little clear
        duplication beats the wrong abstraction.
---

