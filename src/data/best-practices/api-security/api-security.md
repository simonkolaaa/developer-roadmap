---
title:
  it: "Sicurezza API"
  en: "API Security"
brief:
  it: "Checklist essenziale per proteggere endpoint REST/GraphQL, autenticazione e rate limiting."
  en: "Essential checklist to secure REST/GraphQL endpoints, authentication, and rate limiting."
description:
  it: "Checklist essenziale per proteggere endpoint REST/GraphQL, autenticazione e rate limiting."
  en: "Essential checklist to secure REST/GraphQL endpoints, authentication, and rate limiting."
group: "Best Practices"
otherGroups: []
type: "best-practice"
order: 1
source: "community"
isNew: false
related: ["api-design","cybersecurity"]
faqs:
  - q:
      it: "Perché dovrei evitare l'autenticazione Basic nelle API moderne?"
      en: "Why should I avoid Basic Authentication in modern APIs?"
    a:
      it: "L'autenticazione Basic invia le credenziali in chiaro a ogni richiesta, rendendole vulnerabili se non correttamente protette da TLS. Si raccomanda l'uso di standard come OAuth2 o JWT per una maggiore sicurezza."
      en: "Basic Authentication sends credentials in cleartext with every request, making them vulnerable if not properly secured by TLS. Using standards like OAuth2 or JWT is recommended for better security."
  - q:
      it: "Come posso prevenire attacchi di tipo injection tramite l'input dell'utente?"
      en: "How can I prevent injection attacks through user input?"
    a:
      it: "È fondamentale validare sempre l'input lato server, utilizzare query parametrizzate per i database e implementare una rigorosa validazione del Content-Type per prevenire l'esecuzione di script malevoli."
      en: "It is crucial to always validate input server-side, use parameterized queries for databases, and implement strict Content-Type validation to prevent the execution of malicious scripts."
---
