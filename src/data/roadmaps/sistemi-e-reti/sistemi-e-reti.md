---
title:
  it: Sistemi e Reti
  en: Systems & Networking
brief:
  it: >-
    Percorso completo dai miei appunti di Sistemi e Reti: ISO/OSI, IPv4/VLSM,
    IPv6, VLAN/STP, Routing, TCP/UDP, DHCP/DNS, Crittografia, Firewall e DMZ.
  en: >-
    Complete track distilled from my Systems & Networking notes: ISO/OSI,
    IPv4/VLSM, IPv6, VLAN/STP, Routing, TCP/UDP, DHCP/DNS, Cryptography,
    Firewalls, and DMZ.
description:
  it: >-
    Dalla pila ISO/OSI e il subnetting pratico fino a VLAN 802.1Q, Three-Way
    Handshake TCP, DHCP DORA, DNS, crittografia moderna, firma digitale,
    firewall e sicurezza Wi-Fi. Estratto e ripulito dagli appunti reali con cui
    ho preparato l’esame.
  en: >-
    From ISO/OSI and hands-on subnetting to 802.1Q VLANs, TCP Three-Way
    Handshake, DHCP DORA, DNS, modern cryptography, digital signatures,
    firewalls, and Wi-Fi security. Distilled directly from my exam study notes.
group: Sistemi & Reti
otherGroups:
  - Percorsi Personali
  - Cyber Security
type: role
order: 15
source: personal
isNew: true
related:
  - cybersecurity
  - tpsit
  - maturita
  - linux
faqs:
  - q:
      it: Qual è la differenza tra CIDR e VLSM nel subnetting?
      en: What is the difference between CIDR and VLSM in subnetting?
    a:
      it: >-
        CIDR elimina le classi fisse A/B/C usando la notazione /n per la
        maschera. VLSM (Variable Length Subnet Masking) usa maschere di
        lunghezza diversa dentro la stessa rete per assegnare a ogni sottorete
        solo gli indirizzi necessari senza sprechi.
      en: >-
        CIDR replaces fixed A/B/C classes with /n prefix notation. VLSM
        (Variable Length Subnet Masking) applies different mask lengths inside
        the same network so each subnet receives only the host addresses it
        needs.
  - q:
      it: Perché si usa sia crittografia asimmetrica sia simmetrica in HTTPS/TLS?
      en: Why does HTTPS/TLS combine both asymmetric and symmetric cryptography?
    a:
      it: >-
        La crittografia asimmetrica (RSA/ECDH) risolve lo scambio sicuro della
        chiave iniziale e autentica il server tramite certificato, mentre la
        crittografia simmetrica (AES-GCM/ChaCha20) cifra il traffico dati perché
        è enormemente più veloce.
      en: >-
        Asymmetric cryptography (RSA/ECDH) solves initial key exchange and
        authenticates the server via certificates, while symmetric cryptography
        (AES-GCM/ChaCha20) encrypts the bulk traffic because it is orders of
        magnitude faster.
  - q:
      it: A cosa serve una DMZ (Demilitarized Zone) in una rete aziendale?
      en: >-
        What is the purpose of a DMZ (Demilitarized Zone) in a corporate
        network?
    a:
      it: >-
        La DMZ isola i server esposti a Internet (web, mail, DNS pubblico) dalla
        LAN interna tramite firewall: se un attaccante compromette un server in
        DMZ non ha comunque accesso diretto alla rete privata aziendale.
      en: >-
        A DMZ isolates Internet-facing servers (web, mail, public DNS) from the
        internal LAN using firewalls: even if an attacker compromises a DMZ
        server, they still cannot reach the internal private network directly.
---

