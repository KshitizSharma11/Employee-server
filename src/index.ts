import express from 'express';
import { ApolloServer } from 'apollo-server-express';
import typeDefs from './schema/typeDefs';
import resolvers from './schema/resolvers';
import { verifyToken } from './utils/jwt';
import { createEmployeeLoader } from './utils/dataLoader';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Enable CORS
app.use(cors());
app.use(express.json());

const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: ({ req }) => {
    const token = req.headers.authorization?.replace('Bearer ', '') || '';
    const user = token ? verifyToken(token) : null;
    
    // Create DataLoader for each request (batching and caching per request)
    const loaders = {
      employeeLoader: createEmployeeLoader()
    };
    
    return { user, token, loaders };
  },
});

async function startServer() {
  await server.start();
  server.applyMiddleware({ app: app as any });

  app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}${server.graphqlPath}`);
    console.log(`📝 GraphQL Playground: http://localhost:${PORT}${server.graphqlPath}`);
    console.log(`\n📋 Default credentials:`);
    console.log(`   Admin: admin / admin123`);
    console.log(`   Employee: employee / employee123`);
  });
}

startServer().catch(err => {
  console.error('Server startup error:', err);
});