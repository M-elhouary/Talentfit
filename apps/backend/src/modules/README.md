# Backend modules

Add a feature module here when its implementation starts. Keep HTTP handling
thin and put business rules and persistence behind the controller and service
boundaries:

```text
<feature>/
├── <feature>.routes.ts
├── <feature>.controller.ts
├── <feature>.service.ts
├── <feature>.repository.ts
├── <feature>.schema.ts
└── <feature>.types.ts
```

Use repositories for database queries and validate route inputs with the
project's shared schema conventions. The health module is infrastructure-only;
product endpoints should be registered through `src/routes/index.ts`.
