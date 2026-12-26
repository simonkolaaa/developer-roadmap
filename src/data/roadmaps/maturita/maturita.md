---
title:
  it: "Esame di Maturità"
  en: "State Exam — Full-Stack Web Lifecycle"
brief:
  it: "L'esame è ormai un bel ricordo: grazie a questi schemi e mappe mi sono diplomato in Informatica con 80/100. Li lascio online come guida pratica per chi deve affrontarlo."
  en: "The state exam is now behind me: thanks to these maps and study notes I graduated in Computer Science with 80/100. Leaving them online as a practical guide for anyone preparing for it."
description:
  it: "L'Esame di Maturità è ormai un ricordo: proprio grazie a questi schemi, mappe concettuali e ripassi pratici mi sono diplomato in Informatica con 80/100. Li tengo online come guida concreta su Reti, Database, SQL, Python, Flask e Sicurezza per chi lo deve affrontare."
  en: "The State Exam is now a great memory: thanks to these diagrams, concept maps, and hands-on summaries I graduated in Computer Science with 80/100. I keep them online as a practical guide covering Networking, Databases, SQL, Python, Flask, and Security for students preparing for it."
group: "Percorsi Personali"
otherGroups: ["Web Development","Databases"]
type: "role"
order: 13
source: "personal"
isNew: false
related: ["sistemi-e-reti","tpsit","gpoi","sviluppo-web-database","python"]
faqs:
  - q:
      it: "Qual e la differenza tra autenticazione basata su Sessioni e quella basata su JWT?"
      en: "What is the difference between Session-based authentication and JWT authentication?"
    a:
      it: "Le sessioni salvano lo stato dell'utente sul server (in memoria o database) e usano un cookie con un ID univoco. I JWT sono token stateless contenenti payload firmati crittograficamente, convalidabili direttamente da qualsiasi server senza consultare una sessione condivisa."
      en: "Session authentication keeps user state on the server (in memory or database) linked to a client cookie ID. JWTs are stateless cryptographically signed tokens verified independently by receiving servers without central storage lookup."
  - q:
      it: "Perche si adotta il Repository Pattern invece di scrivere query SQL direttamente nelle route Flask?"
      en: "Why should we adopt the Repository Pattern rather than executing raw SQL in Flask routes?"
    a:
      it: "Il Repository Pattern separa nettamente la gestione della persistenza dati dalla logica web. Questo approccio migliora la leggibilita, evita duplicazioni di query identiche e consente di testare il codice con maggiore facilita."
      en: "The Repository Pattern decouples persistence access routines from web controller logic. This improves code maintainability, avoids query repetition, and makes automated unit testing significantly simpler."
  - q:
      it: "Perche un database SQLite locale non e adatto per il deploy gratuito su piattaforme come Render o Heroku?"
      en: "Why is local SQLite unsuitable for deployment on free cloud platforms such as Render or Heroku?"
    a:
      it: "Molte piattaforme cloud utilizzano dischi effimeri che si ripristinano ad ogni riavvio o ridistribuzione del container, cancellando il file SQLite locale. In produzione e necessario connettere un DBMS esterno persistente come PostgreSQL."
      en: "Free cloud platforms use ephemeral containers whose local disks are reset upon redeploying or sleeping, erasing SQLite files. Production web applications must connect to a remote persistent database service like PostgreSQL."
---
