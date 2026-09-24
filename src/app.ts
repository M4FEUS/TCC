import express, { Application } from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import swaggerDocs from './config/swagger';
import routes from './routes';

const app: Application = express();

// Middlewares globais
app.use(cors());
app.use(express.json());

// Documentação da API via Swagger (Rota Pública)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Rotas prefixadas
app.use('/api/v1', routes);

export default app;
