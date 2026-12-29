import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FocusTimer REST API',
      version: '1.0.0',
      description: 'API Documentation for FocusTimer Gamified Workspace & Distraction Blocker',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'opaque session token'
        }
      }
    },
    servers: [
      {
        url: 'http://localhost:5001',
        description: 'Local Express Development Server',
      },
    ],
  },
  apis: ['./src/routes/*.js'], // Path to the API route files with JSDoc annotations
};

const swaggerSpec = swaggerJSDoc(options);

export function setupSwagger(app) {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  console.log('[Swagger Docs] Available at http://localhost:5001/api/docs');
}