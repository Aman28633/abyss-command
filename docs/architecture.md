# Architecture & API Notes

Additional operational reference for **ABYSS Command**.

- OpenAPI 3.0 interactive documentation is served at `GET /api/docs` (raw JSON at `GET /api/docs.json`).
- All WebSocket events are emitted strictly **after** successful Prisma database transactions commit.
- The frontend treats PostgreSQL as the source of truth and executes a full REST reconciliation (`GET /api/equipment` + `GET /api/activity`) whenever Socket.IO reconnects after a drop.
