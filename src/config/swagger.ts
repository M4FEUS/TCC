import swaggerJSDoc, { Options } from 'swagger-jsdoc';

const swaggerOptions: Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Ame Farms Headless',
      version: '1.0.0',
      description:
        'Documentação interativa da API Ame Farms Headless - Sistema de Desintermediação e Rastreabilidade na Cadeia Bovina.',
    },
    servers: [
      {
        url: '/api/v1',
        description: 'Servidor Principal (v1)',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Insira o token JWT (Bearer Token) obtido no fluxo de login.',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerDocs = swaggerJSDoc(swaggerOptions);
export default swaggerDocs;
