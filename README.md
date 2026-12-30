# Smart Blood Donation Network (SBDN)

Smart Blood Donation Network (SBDN) is a web-based platform designed to improve blood donation coordination by connecting blood donors with hospitals that need blood. It provides a shared environment where hospitals can create blood requests, donors can discover and respond to requests, and administrators can oversee platform activity.

![SBDN Homepage](screenshots/01-homepage.png)

## Live demo
Explore the deployed application: [SBDN - Smart Blood Donation Network](https://blood-donation-network-two.vercel.app/)

## Table of contents

- [Project overview](#project-overview)
- [Key features](#key-features)
- [System Architecture](#system-architecture)
- [Repository structure](#repository-structure)
- [Technology and dependencies](#technology-stack)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Usage](#usage)
- [API Documentation](#api-documentation)
- [Environment configuration](#environment-configuration)
- [Testing and Development](#testing-and-development)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Team and contributors](#team-and-contributors)
- [Security](#security)
- [Roadmap](#roadmap)
- [License](#license)

## Project overview

Finding suitable blood donors during an emergency can be challenging, particularly when hospitals need to reach people with a specific blood group within a limited time. SBDN aims to make this process more organized by bringing donors and healthcare facilities together through a centralized platform.

The system provides separate interfaces for three main user roles:

- **Donors:** Donors can manage their profiles, view relevant blood requests, respond to donation requests, and keep track of their donation activity.

![Donor Dashboard](screenshots/02-donor-dashboard.png)

- **Hospitals:** Hospitals can create blood requests, review their requests, search for suitable donors, and manage the donation coordination process.

![Hospital Dashboard](screenshots/03-hospital-dashboard.png)

- **Administrators:** Administrators have an overview of platform activity and can monitor the network and emergency request notifications.

![Admin Dashboard](screenshots/04-admin-dashboard.png)

### How The Platform Works

The general donation coordination process follows these steps:

1. A hospital submits a blood request specifying the required blood group and other relevant details.
2. The system identifies potential matching donors based on the available matching criteria.
3. Matching donors are notified and can respond to the request.
4. The hospital coordinates with responding donors.
5. Donation activity is recorded to support request tracking and donor history.

The matching service source also includes proximity batching and a 56-day donation cooldown rule.

## Key features

- Role-based dashboards: Separate interfaces for donors, hospitals, and administrators.

- Donor management: Donor registration, authentication, profiles, and donation activity tracking.

- Blood request management: Hospitals can create and manage emergency blood requests.

- Donor discovery: Search and identify potential donors based on blood group and proximity.

- Request responses: Donors can respond to available blood requests.

- Donation tracking: Record completed donation activities and maintain donor statistics.

- Matching logic: Includes proximity-based donor grouping and a 56-day donation cooldown rule.

- Administrative overview: Provides administrators with platform activity and emergency request notifications.

- Multilingual interface: Language context for supporting multiple languages.


## System Architecture

SBDN follows a client-server architecture. The frontend provides the user interface for donors, hospitals, and administrators, while the backend handles application requests, business logic, donor matching, and communication with the database.

### Frontend

The frontend is built around React and provides separate interfaces based on user roles. It handles user interaction, navigation, form submissions, and communication with the backend API.

- Its main responsibilities include:
- Rendering donor, hospital, and administrator dashboards.
- Managing authentication and protected routes.
- Displaying blood requests and donor information.
- Supporting donor search and request responses.
- Providing notifications and multilingual interface support.

### Backend

The backend uses Node.js and Express to handle application logic and API requests. It is responsible for processing blood requests, managing donor-related operations, and coordinating the matching process.

The main backend responsibilities include:
- Handling authentication and authorization.
- Managing blood requests and donor responses.
- Searching for potential donors.
- Applying donor matching and cooldown rules.
- Managing donation records and related statistics.
- Communicating with the PostgreSQL database.

## Database

PostgreSQL is used as the relational database technology for storing and managing application data, including user accounts, donor information, blood requests, and donation records.

## System Data Flow

The following diagram illustrates the general interaction between the main system components:
The following diagram illustrates the general interaction between the main system components:

```text
    A[Donor / Hospital / Administrator] --> B[React Frontend]
    B -->|API Requests| C[Express Backend]
    C --> D[Authentication and Controllers]
    D --> E[Matching Service]
    D --> F[(PostgreSQL Database)]
    E --> F
    F --> D
    D -->|API Responses| B
    B --> G[Role-based Dashboard]

```

## Repository structure

```text
SBDN/
├── client/                  # Intended React/Vite frontend
│   ├── src/                 # Main entry and App router
│   ├── pages/               # Intended page components
│   ├── components/          # Intended shared components
│   ├── context/             # Intended language/application context
│   ├── services/            # Intended API/service modules
│   ├── public/              # Static public assets
│   └── vercel.json          # SPA rewrite for Vercel
├── server/                  # Intended Express/PostgreSQL backend
│   ├── api/                 # Intended serverless entry point
│   ├── config/              # Intended database configuration
│   ├── controllers/         # Blood/donor request handlers
│   ├── middleware/          # Intended authentication middleware
│   ├── models/              # Intended database models
│   ├── routes/              # Confirmed route definitions
│   ├── services/            # Matching service
│   └── uploads/             # Intended upload storage
├── database/                # Intended database scripts/schema
├── docs/                    # Intended project documentation
├── package.json             # Root dependency manifest
├── package-lock.json        # Root npm lockfile
└── README.md                # Project documentation
```

### Main directories

| Directory             | Purpose                                                  |
| --------------------- | -------------------------------------------------------- |
| `client/`             | Frontend application and client-side configuration.      |
| `client/src/`         | Main React entry point and application routing.          |
| `client/pages/`       | Application pages and role-specific views.               |
| `client/components/`  | Reusable interface components.                           |
| `client/context/`     | Shared application and language context.                 |
| `client/services/`    | Frontend service and API communication modules.          |
| `client/public/`      | Static assets used by the frontend.                      |
| `server/`             | Backend application and API-related code.                |
| `server/controllers/` | Handles application operations and request processing.   |
| `server/routes/`      | Defines API endpoints.                                   |
| `server/services/`    | Contains application services, including donor matching. |
| `server/models/`      | Database-related models.                                 |
| `server/config/`      | Backend configuration.                                   |
| `server/middleware/`  | Middleware for authentication and request handling.      |
| `database/`           | Database-related resources.                              |
| `docs/`               | Additional project documentation.                        |

## Technology Stack

SBDN uses a combination of frontend, backend, database, and deployment technologies.

| Category           | Technology                | Purpose                                                 |
| ------------------ | ------------------------- | ------------------------------------------------------- |
| Frontend           | React                     | Building the user interface and role-based dashboards.  |
| Frontend tooling   | Vite                      | Frontend development and build tooling.                 |
| Routing            | React Router              | Managing application navigation and routes.             |
| Notifications      | React Hot Toast           | Displaying application feedback and notifications.      |
| Maps               | Leaflet and React Leaflet | Map-related functionality and geographic visualization. |
| Backend            | Node.js                   | JavaScript runtime for backend operations.              |
| API framework      | Express.js                | Handling backend routes and HTTP requests.              |
| Database           | PostgreSQL                | Relational data storage and management.                 |
| Deployment         | Vercel                    | Hosting and deployment configuration.                   |
| Code quality       | Oxlint                    | JavaScript and JSX linting configuration.               |
| Package management | npm                       | Managing project dependencies.                          |



## Getting Started

### Prerequisites

For the current repository:

- Node.js
- npm
- Git
- PostgreSQL

For the intended complete project, the following would also be required:

- A client package manifest and Vite setup
- A server package manifest and Express entry point
- A PostgreSQL database
- Database schema/migrations
- Authentication secrets
- Database connection variables
- Any notification provider credentials used by the completed server

## Accessing the Application

The easiest way to explore SBDN is through the deployed application: [SBDN - Smart Blood Donation Network](https://blood-donation-network-two.vercel.app/)

The application provides different interfaces for donors, hospitals, and administrators.

## Local Development

To work on the project locally, clone the repository:

```bash
git clone <https://github.com/Fonkaa/Smart-Blood-Donation-Network-SBDN-.>
cd SBDN
npm install
```

The current repository snapshot does not include all the package manifests and application entry files needed to establish a complete local development environment. Once the required client and server configuration files are available, their dependencies and environment settings must be configured before running the application locally.

## Usage

### Current usage
SBDN provides different workflows depending on the user's role.

### Donor
1. Register or log in using a donor account.
2. Access the donor dashboard.
3. Review available blood requests and relevant information.
4. Respond to requests that match the donor's blood group and circumstances.
5. View personal donation activity and profile statistics.

### Hospital

1. Log in using a hospital account.
2. Access the hospital dashboard.
3. Create a blood request with the required details.
4. Review active and previously submitted requests.
5. Search for potential donors.
6. Coordinate with donors who respond to the request and manage the donation process.

### Administrator

1. Log in using an administrator account.
2. Access the administration dashboard.
3. Monitor platform activity.
4. Review emergency request notifications.
5. Oversee relevant platform operations.

## API Documentation

The backend is organized around API routes that handle blood requests and donor-related operations.

The following route-relative endpoints are defined in the available backend route files.

### Blood routes

| Method | Route-relative path | Description |
| --- | --- | --- |
| `POST` | `/request` | Create a blood request |
| `GET` | `/requests` | Get active requests |
| `GET` | `/hospital-requests` | Get hospital-specific requests |
| `POST` | `/respond/:requestId` | Respond to an emergency request |
| `PUT` | `/complete/:appointmentId` | Complete a donation appointment |
| `GET` | `/search-donors` | Search for donors |

### Donor routes

| Method | Route-relative path | Description |
| --- | --- | --- |
| `GET` | `/profile-stats` | Get donor profile statistics |
| `GET` | `/leaderboard` | Get donor leaderboard |

## Authentication

The available route definitions use token verification through authentication middleware. Requests to protected endpoints therefore require valid authentication.

Note: The endpoints above are route-relative paths. The complete API URLs depend on how the routers are mounted in the backend application.

## Environment configuration

Environment variables are used to keep sensitive configuration separate from application source code.

For local and production environments, configuration may include database connection details, authentication secrets, and credentials for external services.

The complete environment variable names and requirements should be documented alongside the corresponding backend configuration files.

Never commit .env files, database credentials, authentication secrets, or other private configuration values to the repository.

## Testing and Development

Testing is important for maintaining the reliability of the platform, particularly for donor matching, blood request handling, authentication, and donation tracking.

Areas that should be covered by tests include:

- Donor matching: Blood group filtering, proximity-based grouping, and cooldown validation.
- Blood requests: Request creation, retrieval, and validation.
- Donor responses: Handling responses to active requests.
- Authentication: Login, token verification, and role-based access.
- Donation tracking: Updating completed donation records and related statistics.
- User interfaces: Dashboard navigation, forms, and role-specific interactions.


## Deployment

SBDN has a live deployment hosted on Vercel.

Live application: https://blood-donation-network-two.vercel.app/

The frontend includes Vercel routing configuration to support client-side navigation within the React application.

For deployment or hosting changes, the frontend and backend configuration should be reviewed together to ensure that application routes, API communication, and environment settings are correctly configured.

## Contributing

Contributions and improvements are welcome. To maintain consistency and make changes easier to review, follow these guidelines:

1. Fork or clone the repository, depending on your access.
2. Create a separate branch for your changes.
3. Keep changes focused on a specific feature, fix, or improvement.
4. Follow the existing project structure and coding conventions.
5. Test the affected functionality before submitting changes.
6. Update the documentation when your changes affect existing features or setup instructions.
7. Submit your changes for review with a clear description of what was changed.

Avoid committing environment files, credentials, or other sensitive information.

## Team and contributors

| Team Member      | Main Contributions                                                                                                     | GitHub                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Abdulbasit Ylkal | Project configuration, repository structure, documentation, dependencies, and Git management.                          | [Fonkaa](https://github.com/Fonkaa)           |
| Samuel Tenkir    | Backend development, server configuration, database integration, mailer functionality, and JWT-related implementation. | [Eva3949](https://github.com/Eva3949)         |
| Tursina Yisehak  | Authentication and administration controllers and routes.                                                              | [tuyy-99](https://github.com/tuyy-99)         |
| Lamrot Gashaw    | Blood request handling, donor management, eligibility-related functionality, and donor matching.                       | [LamrotG](https://github.com/LamrotG)         |
| Elham Seid       | Inventory, transfers, notifications, reports, and SMS/email-related functionality.                                     | [elhamsied](https://github.com/elhamsied)     |
| Samuel Mekonen   | Frontend configuration, React setup, API and Socket integration, and utility functionality.                            | [Samisha7](https://github.com/Samisha7)       |
| Eyosias Fisseha  | Frontend entry point, global styles, and static assets.                                                                | [eyosiyas556](https://github.com/eyosiyas556) |
| Rezan Shemsedin  | Landing page, authentication pages, and donor-facing pages.                                                            | [Kazuno2](https://github.com/Kazuno2)         |
| Reiko Wakbeka    | Hospital and administrator dashboards, reusable components, and protected routes.                                      | [Rai-wak19](https://github.com/Rai-wak19)     |
| Yewengel Mesel   | Multilingual support and translation resources.                                                                        | [yewengel](https://github.com/yewengel)       |

## Security

SBDN handles user accounts and information related to blood donation coordination. Security and responsible handling of this information are therefore important considerations.

The system includes or is designed around the following security considerations:

- **Authentication:** User access is controlled through authentication mechanisms.
- **Authorization:** Role-based access separates donor, hospital, and administrator functionality.
- **Protected routes:** Access to restricted application areas and backend operations requires appropriate authorization.
- **Sensitive configuration:** Database credentials, authentication secrets, and external service credentials should be stored in environment variables rather than committed to source control.
- **Data privacy:** Donor and hospital information should only be accessible for legitimate platform operations.

Users and contributors should avoid sharing private account information or exposing sensitive system configuration.

If a security issue is identified, it should be reported privately to the project maintainers rather than publicly disclosing details that could put users or the system at risk.

## Roadmap

Potential areas for future development and improvement include:

- Expanding donor and healthcare facility verification.
- Improving donor matching and geographic prioritization.
- Enhancing notification delivery and request status tracking.
- Improving donor privacy and access controls.
- Expanding reporting and administrative monitoring.
- Adding automated tests for important application workflows.
- Improving developer documentation and local setup instructions.
- Establishing a more complete API reference and database documentation.
- Introducing continuous integration checks for code quality and reliability.

## License


