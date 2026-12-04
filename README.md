
# Rafitas Games

A business management system designed to digitize the daily operations of a gaming center through desktop and mobile applications.

## Overview

Rafitas Games is an academic software development project created to replace manual, paper-based business management processes with a centralized digital solution.

The system allows employees to manage daily operations while the business owner can remotely monitor and manage the business through a mobile application.

## Features

### Desktop Application

- Gaming session management.
- Gaming time tracking.
- Console registration and management.
- Inventory management.
- Income tracking.
- Cash closing operations.
- Report generation.

### Mobile Application

- Remote business management.
- Monitoring of gaming sessions.
- Access to financial information.
- Business reports.
- Administrative functionality for the business owner.

## Architecture

The project follows Clean Architecture principles and uses a centralized backend that communicates with two independent client applications through a REST API.

```mermaid
flowchart TD
    A[Desktop Application] <--> C[REST API]
    B[Mobile Application] <--> C
    C <--> D[Application and Domain Layers]
    D <--> E[Infrastructure]
    E <--> F[(PostgreSQL)]
```

## Tech Stack

### Backend

![C#](https://img.shields.io/badge/C%23-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![.NET 8](https://img.shields.io/badge/.NET_8-512BD4?style=flat-square&logo=dotnet&logoColor=white)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET_Core-512BD4?style=flat-square)
![REST API](https://img.shields.io/badge/REST_API-005571?style=flat-square)

### Database

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)

### Architecture

- Clean Architecture.
- Client-server architecture.
- Centralized REST API.
- Separation of concerns.

### Version Control

![Git](https://img.shields.io/badge/Git-F05032?style=flat-square&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)

## My Contributions

My main responsibilities in this project included:

- Application planning and functional design.
- User experience and workflow design.
- Definition of application modules.
- Contribution to REST API endpoint development.
- Introduction of a branch-based Git workflow.
- Review and integration of team contributions.

## Project Information

| Property | Details |
| --- | --- |
| Project type | Academic project |
| Development | Collaborative |
| Architecture | Clean Architecture |
| Backend | ASP.NET Core 8 |
| Database | PostgreSQL |
| Communication | REST API |
| Platforms | Desktop and mobile |
| Status | Completed |

## Developer

**César Alejandro Trujillo Maldonado**

Computer Systems student at Universidad Autónoma de Chiapas (UNACH).

[GitHub](https://github.com/Alecssar) |
[LinkedIn](https://www.linkedin.com/in/c%C3%A9sar-alejandro-trujillo-maldonado-90084a433)

---

Developed collaboratively as an academic project to apply software engineering, API development, software architecture and version control concepts to a real-world business problem.
