---
title:
  it: TPSIT — Sistemi Distribuiti
  en: TPSIT — Distributed Systems
brief:
  it: >-
    Architetture distribuite, concorrenza e thread, socket TCP/UDP, XML/XSD,
    JSON, REST API, web app Flask, Git e pipeline CI/CD dagli appunti di TPSIT.
  en: >-
    Distributed architectures, concurrency and threads, TCP/UDP sockets,
    XML/XSD, JSON, REST APIs, Flask web apps, Git, and CI/CD pipelines from my
    TPSIT notes.
description:
  it: >-
    Percorso completo dai miei appunti di TPSIT: sistemi distribuiti,
    classificazione di Flynn, client-server e middleware, programmazione con
    socket, validazione XML/XSD e JSON, API REST, backend Flask con Repository
    Pattern, Git e DevOps/SRE.
  en: >-
    Complete study track distilled from my TPSIT notes: distributed systems,
    Flynn taxonomy, client-server and middleware, socket programming, XML/XSD
    validation and JSON, REST APIs, Flask backend with Repository Pattern, Git,
    and DevOps/SRE.
group: Web Development
otherGroups:
  - Percorsi Personali
  - Computer Science
type: role
order: 16
source: personal
isNew: true
related:
  - sistemi-e-reti
  - sviluppo-web-database
  - maturita
  - api-design
faqs:
  - q:
      it: Qual è la differenza tra XML ben formato e XML valido?
      en: What is the difference between well-formed XML and valid XML?
    a:
      it: >-
        Un XML è ben formato quando rispetta le regole sintattiche base (un solo
        root, tag chiusi e nidificati correttamente, attributi tra virgolette).
        È valido quando, oltre a essere ben formato, rispetta la struttura e i
        tipi definiti da uno schema XSD o DTD.
      en: >-
        XML is well-formed when it follows core syntax rules (single root
        element, properly nested and closed tags, quoted attributes). It is
        valid when it also conforms to the structure and data types declared in
        an XSD or DTD schema.
  - q:
      it: >-
        Perché in JavaScript non si deve mai usare eval() per fare il parsing di
        JSON?
      en: Why should you never use eval() to parse JSON in JavaScript?
    a:
      it: >-
        eval() esegue codice JavaScript arbitrario aprendo vulnerabilità
        critiche di Code Injection / XSS. Usa sempre JSON.parse() per leggere
        stringhe JSON in modo sicuro.
      en: >-
        eval() executes arbitrary JavaScript, creating severe Code Injection /
        XSS vulnerabilities. Always use JSON.parse() to parse JSON strings
        safely.
  - q:
      it: Cosa distingue DevOps da SRE (Site Reliability Engineering)?
      en: What distinguishes DevOps from SRE (Site Reliability Engineering)?
    a:
      it: >-
        DevOps è la cultura e l’insieme di pratiche che unisce sviluppo e
        operations con automazione CI/CD. SRE applica principi di ingegneria del
        software all’affidabilità misurandola con SLI, SLO ed Error Budget.
      en: >-
        DevOps is the culture and practice unifying development and operations
        through CI/CD automation. SRE applies software engineering principles to
        reliability using measurable SLIs, SLOs, and Error Budgets.
---

