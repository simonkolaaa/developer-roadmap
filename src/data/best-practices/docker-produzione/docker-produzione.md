---
title:
  it: Docker & Container in Produzione
  en: Docker & Production Containers
brief:
  it: >-
    Checklist operativa per Dockerfile multi-stage leggeri, utente non-root,
    .dockerignore, caching dei layer, volumi persistenti, healthcheck e Compose.
  en: >-
    Operational checklist for slim multi-stage Dockerfiles, non-root users,
    .dockerignore, layer caching, persistent volumes, healthchecks, and Compose.
description:
  it: >-
    Come portare container veloci, piccoli e sicuri dal proprio PC alla
    produzione senza esporre segreti o perdere dati al riavvio.
  en: >-
    How to ship fast, lean, secure containers from your laptop to production
    without leaking secrets or losing state on restarts.
group: Best Practices
otherGroups: []
type: best-practice
order: 8
source: personal
isNew: true
related:
  - devops
  - linux
  - come-iniziare-un-progetto
faqs:
  - q:
      it: >-
        Perché non bisognerebbe mai far girare il processo principale come root
        dentro un container?
      en: Why should you avoid running the main container process as root?
    a:
      it: >-
        Se un attaccante sfrutta una vulnerabilità dell’applicazione, un
        processo non-root limita drasticamente i permessi sul filesystem e
        riduce il rischio di container escape verso l’host.
      en: >-
        If an attacker compromises the app, running as a non-root user restricts
        filesystem access and lowers the blast radius of any container escape
        attempt.
---

