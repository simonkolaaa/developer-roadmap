---
title:
  it: Git & Workflow Collaborativo
  en: Git & Collaborative Workflow
brief:
  it: >-
    Checklist pratica per commit atomici, Conventional Commits, branching
    pulito, Pull Request efficaci, protezione di main e sicurezza dei segreti.
  en: >-
    Practical checklist for atomic commits, Conventional Commits, clean
    branching, effective Pull Requests, protected main branches, and secret
    hygiene.
description:
  it: >-
    Standard operativi per lavorare con Git in solitaria o in team senza mai
    sporcare la cronologia, perdere codice o esporre credenziali.
  en: >-
    Operational standards for using Git solo or in teams without mangling
    history, losing work, or leaking credentials.
group: Best Practices
otherGroups: []
type: best-practice
order: 6
source: personal
isNew: true
related:
  - git-github
  - come-iniziare-un-progetto
  - tpsit
faqs:
  - q:
      it: 'Quando usare Merge Commit, Squash Merge o Rebase?'
      en: 'When should I use Merge Commit, Squash Merge, or Rebase?'
    a:
      it: >-
        Usa Squash Merge sulle Pull Request di feature per mantenere main
        lineare e leggibile (1 PR = 1 commit), Rebase solo sui tuoi branch
        locali non condivisi per aggiornarli, e mai force-push su main.
      en: >-
        Use Squash Merge on feature PRs for a crisp linear main history (1 PR =
        1 commit), Rebase only on private local branches to stay current, and
        never force-push main.
---

