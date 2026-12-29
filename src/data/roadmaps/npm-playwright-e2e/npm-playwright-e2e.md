---
title:
  it: NPM CLI & Playwright E2E Testing
  en: NPM CLI & Playwright E2E Testing
brief:
  it: >-
    Padronanza completa dei comandi NPM, SemVer e lockfile unita al testing
    End-to-End reale con Playwright: locatori resilienti, anti-overflow mobile
    390×844, Trace Viewer e CI/CD.
  en: >-
    Complete mastery of NPM CLI, SemVer, and lockfiles combined with real
    End-to-End testing in Playwright: resilient locators, mobile 390×844
    anti-overflow checks, Trace Viewer, and CI/CD.
description:
  it: >-
    Dalla gestione pulita di package.json, dependencies e npm ci fino alla
    scrittura di test End-to-End affidabili con Playwright su desktop (1366×768)
    e mobile (390×844), debugging con Trace Viewer, network mocking e pipeline
    GitHub Actions.
  en: >-
    From clean package.json, dependency scopes, and npm ci to reliable
    End-to-End testing with Playwright on desktop (1366×768) and mobile
    (390×844), Trace Viewer debugging, network mocking, and GitHub Actions
    pipelines.
group: Web Development
otherGroups:
  - Percorsi Personali
  - DevOps
type: skill
order: 21
source: personal
isNew: true
related:
  - anatomia-progetto-moderno
  - come-iniziare-un-progetto
  - git-github
  - typescript
faqs:
  - q:
      it: Perché in CI si usa npm ci invece di npm install?
      en: Why should CI pipelines run npm ci instead of npm install?
    a:
      it: >-
        npm ci (Clean Install) cancella node_modules/ e installa esattamente le
        versioni bloccate in package-lock.json senza modificarlo: è più veloce,
        deterministico e fallisce subito se package.json e package-lock.json
        sono disallineati.
      en: >-
        npm ci (Clean Install) wipes node_modules/ and installs the exact
        versions pinned in package-lock.json without mutating it: it is faster,
        deterministic, and fails immediately if package.json and
        package-lock.json drift out of sync.
  - q:
      it: Perché waitForTimeout() è considerato un anti-pattern in Playwright?
      en: Why is waitForTimeout() considered an anti-pattern in Playwright?
    a:
      it: >-
        Le pause fisse rallentano inutilmente la suite quando la pagina è veloce
        e causano test instabili (flaky) quando la CI è sotto carico. Usa sempre
        web-first assertions come expect(locator).toBeVisible() che attendono
        automaticamente la condizione reale.
      en: >-
        Hardcoded sleeps slow tests down when the app is fast and create flaky
        failures under CI load. Always rely on web-first assertions like
        expect(locator).toBeVisible() that auto-wait for the real DOM condition.
  - q:
      it: Quali locatori Playwright sono più resistenti ai cambi di grafica?
      en: Which Playwright locators are most resilient to UI refactors?
    a:
      it: >-
        Dai priorità a getByRole() e getByLabel() (che testano anche
        l’accessibilità reale), e usa data-testid con getByTestId() per elementi
        dinamici o multilingua, evitando selettori fragili su classi Tailwind o
        XPath profondi.
      en: >-
        Prioritize getByRole() and getByLabel() (which also verify real
        accessibility), and use data-testid via getByTestId() for dynamic or
        localized elements instead of brittle CSS classes or deep XPath
        expressions.
---

