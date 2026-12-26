---
title:
  it: "Esame di Maturità"
  en: "State Exam — Full-Stack Web Lifecycle"
brief:
  it: "Ripasso completo e interattivo per l'esame: Architetture Rete, Database, SQL, Python, Flask e Sicurezza."
  en: "Complete interactive review: Network architectures, Databases, SQL, Python, Flask, and Security."
description:
  it: "Ripasso completo e interattivo per l'esame: Architetture Rete, Database, SQL, Python, Flask e Sicurezza."
  en: "Complete interactive review: Network architectures, Databases, SQL, Python, Flask, and Security."
group: "Percorsi Personali"
otherGroups: ["Web Development","Databases"]
type: "role"
order: 13
source: "personal"
isNew: false
related: ["sviluppo-web-database","python","fondamenti-programmazione"]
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
