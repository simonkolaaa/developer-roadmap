---
title:
  it: Anatomia di un Progetto Moderno
  en: Modern Project Anatomy
brief:
  it: >-
    Guida chiara a ogni cartella e file di un repository moderno: root, .env,
    .gitignore, src/, public/ vs src/assets/, tests/, scripts/, docs/, CI/CD e
    dist/.
  en: >-
    Clear guide to every folder and file in a modern repository: root config,
    .env, .gitignore, src/, public/ vs src/assets/, tests/, scripts/, docs/,
    CI/CD, and dist/.
description:
  it: >-
    Capire al primo sguardo come è organizzato un progetto software
    professionale: configurazioni root, gestione sicura di segreti e Git
    hygiene, architettura di src/ (per tipo vs feature-based), differenza tra
    public/ e src/assets/, test, script, ADR in docs/ e pipeline di build verso
    dist/.
  en: >-
    Understand how a professional software repository is structured at a glance:
    root configuration files, secret and Git hygiene, src/ layout (file-type vs
    feature-based), public/ vs src/assets/, testing, scripts, ADRs in docs/, and
    CI/CD build pipelines into dist/.
group: Computer Science
otherGroups:
  - Percorsi Personali
  - Web Development
type: skill
order: 20
source: personal
isNew: true
related:
  - come-iniziare-un-progetto
  - npm-playwright-e2e
  - git-github
  - formati-dati-e-markup
faqs:
  - q:
      it: Quando conviene mettere un file in public/ invece che in src/assets/?
      en: When should a file go in public/ instead of src/assets/?
    a:
      it: >-
        Metti in public/ solo i file che devono mantenere un URL fisso immutato
        (favicon.svg, robots.txt, manifest, modelli .glb o JSON statici). Metti
        in src/assets/ immagini e risorse da importare nel codice così il
        bundler le comprime, aggiunge hash di cache e rimuove i file
        inutilizzati.
      en: >-
        Place files in public/ only when they require a fixed untouched URL
        (favicon.svg, robots.txt, web manifests, .glb models, or static JSON).
        Put imported images and media in src/assets/ so the bundler optimizes
        them, adds content hashes, and tree-shakes unused files.
  - q:
      it: >-
        Perché node_modules/, dist/ e .env non devono mai essere committati su
        Git?
      en: 'Why should node_modules/, dist/, and .env never be committed to Git?'
    a:
      it: >-
        node_modules/ contiene migliaia di file rigenerabili dal lockfile, dist/
        è un artefatto generato dalla build che genera conflitti inutili, e .env
        contiene segreti privati che verrebbero esposti permanentemente nella
        cronologia Git.
      en: >-
        node_modules/ holds thousands of files reproducible from the lockfile,
        dist/ is a derived build artifact that creates noisy conflicts, and .env
        holds private secrets that would leak permanently into Git history.
  - q:
      it: Meglio organizzare src/ per tipo di file o per feature?
      en: Should src/ be organized by file type or by feature?
    a:
      it: >-
        Su progetti piccoli o medi l’organizzazione per tipo (components/,
        pages/, lib/) è immediata e chiara. Quando il progetto cresce oltre
        30–50 file, raggruppare per dominio/feature (features/auth/,
        features/checkout/) riduce i salti tra cartelle e mantiene il codice
        correlato vicino.
      en: >-
        For small-to-medium apps, organizing by file type (components/, pages/,
        lib/) is simple and familiar. Beyond 30–50 files, feature-based grouping
        (features/auth/, features/checkout/) keeps related code together and
        makes refactoring safer.
---

