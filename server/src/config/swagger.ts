export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'ABYSS Command API',
    version: '1.0.0',
    description:
      'Real-Time Equipment Readiness and Operational Intelligence API for EyeROV underwater robotics operations.',
  },
  servers: [
    {
      url: '/api',
      description: 'API base path',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      EquipmentStatus: {
        type: 'string',
        enum: ['OPERATIONAL', 'STANDBY', 'UNDER_MAINTENANCE', 'OFFLINE'],
      },
      Equipment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'EyeROV Tuna MK-IV' },
          code: { type: 'string', example: 'ROV-001' },
          type: { type: 'string', example: 'Underwater ROV' },
          status: { $ref: '#/components/schemas/EquipmentStatus' },
          location: { type: 'string', example: 'Kochi Test Basin — Bay A' },
          description: { type: 'string' },
          lastMaintenanceDate: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EquipmentCreateInput: {
        type: 'object',
        required: ['name', 'code', 'type', 'location'],
        properties: {
          name: { type: 'string' },
          code: { type: 'string' },
          type: { type: 'string' },
          status: { $ref: '#/components/schemas/EquipmentStatus' },
          location: { type: 'string' },
          description: { type: 'string' },
          lastMaintenanceDate: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'API and PostgreSQL health check',
        tags: ['System'],
        responses: {
          '200': { description: 'Service healthy' },
          '503': { description: 'Database unavailable' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a new user account',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User registered and JWT issued' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate and obtain JWT token',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get authenticated user profile',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Current user profile' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/equipment': {
      get: {
        summary: 'List equipment with optional search, status filter, and sorting',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { $ref: '#/components/schemas/EquipmentStatus' } },
          { name: 'type', in: 'query', schema: { type: 'string' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string' } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: {
          '200': { description: 'Equipment list' },
        },
      },
      post: {
        summary: 'Create a new equipment record',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/EquipmentCreateInput' },
            },
          },
        },
        responses: {
          '201': { description: 'Equipment created' },
          '400': { description: 'Validation error' },
          '409': { description: 'Duplicate code' },
        },
      },
    },
    '/equipment/{id}': {
      get: {
        summary: 'Get equipment by ID',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Equipment details' }, '404': { description: 'Not found' } },
      },
      patch: {
        summary: 'Update equipment fields',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Updated equipment' }, '404': { description: 'Not found' } },
      },
      delete: {
        summary: 'Delete equipment record',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Deleted' }, '404': { description: 'Not found' } },
      },
    },
    '/equipment/{id}/status': {
      patch: {
        summary: 'Change equipment status and record history',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { $ref: '#/components/schemas/EquipmentStatus' },
                  note: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { '200': { description: 'Status updated' } },
      },
    },
    '/equipment/{id}/history': {
      get: {
        summary: 'Get equipment status history',
        tags: ['Equipment'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Status history entries' } },
      },
    },
    '/activity': {
      get: {
        summary: 'Get fleet activity timeline',
        tags: ['Activity'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Activity list' } },
      },
    },
    '/dashboard/summary': {
      get: {
        summary: 'Get Fleet Readiness Index and dashboard summary',
        tags: ['Dashboard'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Dashboard metrics' } },
      },
    },
  },
};
