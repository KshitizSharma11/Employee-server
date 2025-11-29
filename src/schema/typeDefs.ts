import { gql } from 'apollo-server-express';

const typeDefs = gql`
  type Employee {
    id: ID!
    name: String!
    age: Int!
    class: String!
    subjects: [String!]!
    attendance: Int!
  }

  type User {
    id: ID!
    username: String!
    role: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  input EmployeeInput {
    name: String!
    age: Int!
    class: String!
    subjects: [String!]!
    attendance: Int!
  }

  input LoginInput {
    username: String!
    password: String!
  }

  type Query {
    employees(limit: Int, offset: Int, sortBy: String, sortOrder: String): [Employee!]!
    employee(id: ID!): Employee
    searchEmployees(query: String!, limit: Int, offset: Int): EmployeeSearchResult!
    users: [User!]!
    user(id: ID!): User
    me: User
  }

  type EmployeeSearchResult {
    employees: [Employee!]!
    total: Int!
    hasMore: Boolean!
  }

  type Mutation {
    createEmployee(input: EmployeeInput!): Employee!
    updateEmployee(id: ID!, input: EmployeeInput!): Employee!
    deleteEmployee(id: ID!): String!
    login(input: LoginInput!): AuthPayload!
    createUser(username: String!, password: String!, role: String!): User!
  }
`;

export default typeDefs;