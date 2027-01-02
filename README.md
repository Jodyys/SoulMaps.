# Soulmaps — Location Companion App & Zero-RAM Static Edge Showcase

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=Jodyys_SoulMaps.&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Jodyys_SoulMaps.)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=Jodyys_SoulMaps.&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=Jodyys_SoulMaps.)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=Jodyys_SoulMaps.&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=Jodyys_SoulMaps.)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=Jodyys_SoulMaps.&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=Jodyys_SoulMaps.)
[![Live Demo](https://img.shields.io/badge/Live-soulmaps.jodyys.web.id-10b981?style=flat)](https://soulmaps.jodyys.web.id)

## Overview

**Soulmaps** is a cross-platform location & companion mobile application built with **React Native (Expo)** and **Supabase**, paired with an interactive **Vite** web showcase served directly from **Caddy** at **0 MB container RAM overhead**.

Web showcase deployments run through an automated **Jenkins DevSecOps pipeline** with **Semgrep SAST** and **SonarCloud Quality Gate (`0/0/0` · `A/A/A/A` · `0.0% Duplications`)**, while Android release APKs and OTA updates are automated via **GitHub Actions**.

---

## Features

- Cross-platform mobile location sharing, route history, driving reports, and companion routines (React Native / Expo)
- Automated Android release APK & OTA update workflows via GitHub Actions (with automatic artifact pruning)
- Zero-RAM static edge delivery: Vite showcase (`web/dist`) mounted read-only into Caddy with Auto-HTTPS
- Jenkins DevSecOps pipeline with Semgrep SAST, SonarCloud Quality Gate (`0/0/0` · `A/A/A/A`), and automatic `node_modules` cleanup
- Telegram deployment notifications & live HTTPS health verification

---

## Tech Stack

- **Mobile App:** React Native, Expo, TypeScript, Supabase, Leaflet
- **Web Showcase:** Vite, JavaScript, CSS
- **CI/CD & DevSecOps:** Jenkins, Semgrep, SonarCloud, HashiCorp Vault (`SONAR_TOKEN`), GitHub Actions (APK & OTA)
- **Infrastructure:** Caddy (Auto-HTTPS Static Edge), Docker, Linux VPS

---

## CI/CD Pipeline

| Stage | Description |
|-------|-------------|
| 1. Checkout | Retrieve source code from GitHub via webhook trigger |
| 2. Sync Repo & Security Audit | Check for tracked secrets, run `npm audit`, **Semgrep SAST** (strict ERROR gate), and **SonarCloud Quality Gate** (`SONAR_TOKEN` pulled from Vault) |
| 3. Build Static Showcase | Build `web/dist` inside `node:22-alpine` and auto-clean `web/node_modules` |
| 4. Live Health Check | Verify `https://soulmaps.jodyys.web.id` returns HTTP 200 and send Telegram notification |

---

## Project Workflow

```text
GitHub (Push to main)
      │
      ├──► GitHub Actions (Mobile: Build Release APK & OTA Update)
      │
      ▼
Jenkins DevSecOps Pipeline (Web Showcase)
      │
      ├── Secret Check & npm audit
      ├── Semgrep SAST (OWASP Top 10 + Secrets)
      ├── SonarCloud Quality Gate (0/0/0 · A/A/A/A)
      ├── Vite Static Build (web/dist) + Auto-Clean node_modules
      └── Live HTTPS Health Check
               │
               ▼
      Caddy Static Edge (0 MB Container RAM, Auto-HTTPS)
               │
               ▼
      https://soulmaps.jodyys.web.id + Telegram Monitoring
```

---

## Author

**Devin Jodiyudanto** — [jodyys.web.id](https://jodyys.web.id)
