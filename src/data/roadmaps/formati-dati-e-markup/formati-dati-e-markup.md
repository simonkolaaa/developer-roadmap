---
title:
  it: 'Formati Dati, Config & Markup'
  en: 'Data, Config & Markup Formats'
brief:
  it: >-
    Guida pratica a Markdown, HTML/XML, JSON, Zod, CSV, YAML, TOML, .env,
    Protobuf e sicurezza nel parsing — con esempi reali e matrice decisionale.
  en: >-
    Practical guide to Markdown, HTML/XML, JSON, Zod, CSV, YAML, TOML, .env,
    Protobuf, and safe parsing — with real examples and a decision matrix.
description:
  it: >-
    Padroneggia tutti i formati che uno sviluppatore tocca ogni giorno: dal
    markup editoriale (Markdown, HTML, XML, Mermaid, LaTeX) ai dati strutturati
    (JSON, JSON Schema, Zod, CSV), dai file di configurazione (YAML, TOML, .env,
    INI) fino ai formati binari e alla difesa dagli errori di parsing.
  en: >-
    Master every format engineers work with daily: editorial markup (Markdown,
    HTML, XML, Mermaid, LaTeX), structured data (JSON, JSON Schema, Zod, CSV),
    configuration files (YAML, TOML, .env, INI), binary protocols, and safe
    parsing practices.
group: Computer Science
otherGroups:
  - Percorsi Personali
  - Web Development
type: skill
order: 18
source: personal
isNew: true
related:
  - gerarchia-linguaggi
  - tpsit
  - api-design
  - come-iniziare-un-progetto
faqs:
  - q:
      it: >-
        Quando conviene scegliere TOML invece di YAML o JSON per un file di
        configurazione?
      en: When should I choose TOML over YAML or JSON for a config file?
    a:
      it: >-
        TOML è ideale per configurazioni scritte da umani come pyproject.toml o
        Cargo.toml: supporta commenti (assenti in JSON) ed evita le trappole di
        indentazione e coercizione implicita tipiche di YAML.
      en: >-
        TOML shines for human-edited configs like pyproject.toml or Cargo.toml:
        it supports comments (unlike JSON) while avoiding YAML indentation
        pitfalls and implicit type coercion.
  - q:
      it: Qual è la trappola più famosa di YAML (il cosiddetto Norway Problem)?
      en: What is YAML’s most famous pitfall (the Norway Problem)?
    a:
      it: >-
        In YAML 1.1 parole non quotate come NO (codice ISO della Norvegia), yes,
        off o on vengono interpretate come booleani (false/true) invece che
        stringhe. Metti sempre tra virgolette codici, versioni e stringhe
        ambigue.
      en: >-
        In YAML 1.1 unquoted scalars such as NO (Norway’s country code), yes,
        off, or on are parsed as booleans (false/true) instead of strings.
        Always quote ambiguous codes and version strings.
  - q:
      it: Quando ha senso passare da JSON a un formato binario come Protobuf?
      en: >-
        When does switching from JSON to a binary format like Protobuf make
        sense?
    a:
      it: >-
        Solo quando misuri un vero collo di bottiglia su banda, latenza o CPU
        tra microservizi ad alto traffico (es. gRPC): per API web pubbliche e
        debugging quotidiano JSON rimane più semplice e ispezionabile.
      en: >-
        Only when you measure a genuine bandwidth, latency, or CPU bottleneck in
        high-throughput microservice links (e.g. gRPC): for public web APIs and
        daily debugging JSON remains simpler and easier to inspect.
---

