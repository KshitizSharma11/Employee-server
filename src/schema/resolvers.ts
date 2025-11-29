import { IResolvers } from '@graphql-tools/utils';
import { readEmployees, writeEmployees, readUsers, writeUsers } from '../data/storage';
import bcrypt from 'bcryptjs';
import { generateToken, verifyToken } from '../utils/jwt';
import { getEmployeesWithCache, invalidateEmployeesCache, measurePerformance, createEmployeeIndices } from '../utils/dataLoader';

const resolvers: IResolvers = {
  Query: {
    employees: async (_: any, { limit = 100, offset = 0, sortBy = 'name', sortOrder = 'asc' }: any, context: any) => {
      return measurePerformance('Query.employees', async () => {
        let employees = getEmployeesWithCache();
        
        // Sorting with order
        employees = [...employees].sort((a: any, b: any) => {
          const aVal = a[sortBy];
          const bVal = b[sortBy];
          
          if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
          if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
          return 0;
        });
        
        // Pagination
        return employees.slice(offset, offset + limit);
      });
    },
    employee: async (_: any, { id }: { id: string }, context: any) => {
      return measurePerformance('Query.employee', async () => {
        // Use DataLoader if available in context
        if (context.loaders?.employeeLoader) {
          return context.loaders.employeeLoader.load(id);
        }
        const employees = getEmployeesWithCache();
        return employees.find((emp: any) => emp.id === id);
      });
    },
    searchEmployees: async (_: any, { query, limit = 20, offset = 0 }: any, context: any) => {
      return measurePerformance('Query.searchEmployees', async () => {
        const employees = getEmployeesWithCache();
        const searchLower = query.toLowerCase();
        
        // Search across multiple fields
        const filtered = employees.filter((emp: any) => {
          return (
            emp.name.toLowerCase().includes(searchLower) ||
            emp.class.toLowerCase().includes(searchLower) ||
            (emp.subjects && emp.subjects.some((s: string) => s.toLowerCase().includes(searchLower)))
          );
        });
        
        const total = filtered.length;
        const paginated = filtered.slice(offset, offset + limit);
        
        return {
          employees: paginated,
          total,
          hasMore: offset + limit < total
        };
      });
    },
    me: async (_: any, __: any, context: any) => {
      if (!context.user) {
        throw new Error('Not authenticated');
      }
      const users = readUsers();
      const user = users.find((u: any) => u.id === context.user.userId);
      if (user) {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      }
      return null;
    },
    users: async (_: any, __: any, context: any) => {
      // Only admins can view all users
      if (!context.user || context.user.role !== 'admin') {
        throw new Error('Unauthorized: Only admins can view users');
      }
      return readUsers().map(({ password, ...user }) => user);
    },
    user: async (_: any, { id }: { id: string }, context: any) => {
      // Only admins or the user themselves can view user details
      if (!context.user || (context.user.role !== 'admin' && context.user.userId !== id)) {
        throw new Error('Unauthorized');
      }
      const users = readUsers();
      const user = users.find((u: any) => u.id === id);
      if (user) {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      }
      return null;
    },
  },
  Mutation: {
    createEmployee: async (_: any, { input }: { input: any }, context: any) => {
      return measurePerformance('Mutation.createEmployee', async () => {
        // Check authorization
        if (!context.user || context.user.role !== 'admin') {
          throw new Error('Unauthorized: Only admins can create employees');
        }

        const employees = readEmployees();
        const newEmployee = {
          id: Date.now().toString(),
          ...input,
        };
        employees.push(newEmployee);
        writeEmployees(employees);
        
        // Invalidate cache after mutation
        invalidateEmployeesCache();
        
        return newEmployee;
      });
    },
    updateEmployee: async (_: any, { id, input }: { id: string; input: any }, context: any) => {
      return measurePerformance('Mutation.updateEmployee', async () => {
        // Check if user is authenticated
        if (!context.user) {
          throw new Error('Not authenticated');
        }

        // If user is an employee (not admin), they can only edit themselves
        if (context.user.role === 'employee') {
          // Find the employee record associated with this user
          const employees = readEmployees();
          const userEmployee = employees.find((emp: any) => emp.id === context.user.userId);
          
          if (!userEmployee || userEmployee.id !== id) {
            throw new Error('Unauthorized: Employees can only edit their own profile');
          }
          
          // Employees can only edit attendance and subjects
          const allowedFields = ['attendance', 'subjects'];
          const hasInvalidFields = Object.keys(input).some(field => !allowedFields.includes(field));
          
          if (hasInvalidFields) {
            throw new Error('Unauthorized: Employees can only modify attendance and subjects');
          }
        } else if (context.user.role !== 'admin') {
          throw new Error('Unauthorized: Only admins can update other employees');
        }

        const employees = readEmployees();
        const index = employees.findIndex((emp: any) => emp.id === id);
        if (index === -1) {
          throw new Error('Employee not found');
        }
        employees[index] = { ...employees[index], ...input };
        writeEmployees(employees);
        
        // Invalidate cache after mutation
        invalidateEmployeesCache();
        
        return employees[index];
      });
    },
    deleteEmployee: async (_: any, { id }: { id: string }, context: any) => {
      return measurePerformance('Mutation.deleteEmployee', async () => {
        // Check authorization
        if (!context.user || context.user.role !== 'admin') {
          throw new Error('Unauthorized: Only admins can delete employees');
        }

        const employees = readEmployees();
        const filteredEmployees = employees.filter((emp: any) => emp.id !== id);
        if (employees.length === filteredEmployees.length) {
          throw new Error('Employee not found');
        }
        writeEmployees(filteredEmployees);
        
        // Invalidate cache after mutation
        invalidateEmployeesCache();
        
        return 'Employee deleted successfully';
      });
    },
    login: async (_: any, { input }: { input: { username: string; password: string } }) => {
      const users = readUsers();
      const user = users.find((u: any) => u.username === input.username);
      
      if (!user) {
        throw new Error('Invalid credentials');
      }

      const validPassword = await bcrypt.compare(input.password, user.password);
      if (!validPassword) {
        throw new Error('Invalid credentials');
      }

      const token = generateToken(user.id, user.role);
      const { password, ...userWithoutPassword } = user;
      
      return {
        token,
        user: userWithoutPassword,
      };
    },
    createUser: async (_parent: any, { username, password, role }: any, context: any) => {
      // Check authorization
      if (!context.user || context.user.role !== 'admin') {
        throw new Error('Unauthorized: Only admins can create users');
      }

      const users = readUsers();
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = {
        id: Date.now().toString(),
        username,
        password: hashedPassword,
        role,
      };
      users.push(newUser);
      writeUsers(users);
      const { password: pwd, ...userWithoutPassword } = newUser;
      return userWithoutPassword;
    },
  },
};

export default resolvers;