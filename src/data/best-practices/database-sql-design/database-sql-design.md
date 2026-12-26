---
title:
  it: Design Database & SQL
  en: Database Design & SQL Optimization
brief:
  it: >-
    Checklist completa per schema ER/normalizzazione, chiavi e vincoli, indici
    mirati, query sicure parametrizzate, transazioni ACID, migrazioni e backup.
  en: >-
    Complete checklist for ER modeling and normalization, keys and constraints,
    targeted indexes, parameterized SQL, ACID transactions, migrations, and
    backups.
description:
  it: >-
    Dalla progettazione delle tabelle alle query veloci e sicure in produzione:
    come evitare N+1, SQL Injection, migrazioni distruttive e perdita dati.
  en: >-
    From table modeling to fast, safe queries in production: how to prevent N+1
    queries, SQL Injection, destructive migrations, and data loss.
group: Best Practices
otherGroups: []
type: best-practice
order: 9
source: personal
isNew: true
related:
  - sql
  - sviluppo-web-database
  - maturita
  - backend
faqs:
  - q:
      it: Perché non conviene mettere un indice su ogni singola colonna?
      en: Why shouldn’t you add an index to every single column?
    a:
      it: >-
        Gli indici velocizzano le SELECT ma occupano spazio su disco e
        rallentano ogni INSERT, UPDATE e DELETE perché il database deve
        aggiornare tutti gli alberi B-Tree coinvolti. Crea indici solo sulle
        colonne filtrate o usate in JOIN/ORDER BY.
      en: >-
        Indexes speed up SELECTs but consume disk/RAM and slow down every
        INSERT, UPDATE, and DELETE because B-Trees must be maintained. Add
        indexes selectively on columns used in WHERE, JOIN, and ORDER BY.
---

