import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.join(__dirname, '../../data');
const EMPLOYEES_FILE = path.join(DATA_DIR, 'employees.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize files if they don't exist
if (!fs.existsSync(EMPLOYEES_FILE)) {
  // Create sample employee data
  const sampleEmployees = [
    {
      id: '1',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@company.com',
      position: 'Senior Developer',
      department: 'Engineering',
      dateOfJoining: '2020-01-15',
      role: 'employee',
      salary: 85000,
      attendance: 95,
      flagged: false,
      age: 32,
      class: 'Senior',
      subjects: ['JavaScript', 'TypeScript', 'React', 'Node.js']
    },
    {
      id: '2',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@company.com',
      position: 'Product Manager',
      department: 'Product',
      dateOfJoining: '2019-03-20',
      role: 'employee',
      salary: 95000,
      attendance: 98,
      flagged: false,
      age: 29,
      class: 'Senior',
      subjects: ['Product Strategy', 'User Research', 'Agile']
    },
    {
      id: '3',
      firstName: 'Bob',
      lastName: 'Johnson',
      email: 'bob.johnson@company.com',
      position: 'UX Designer',
      department: 'Design',
      dateOfJoining: '2021-06-10',
      role: 'employee',
      salary: 75000,
      attendance: 92,
      flagged: false,
      age: 27,
      class: 'Mid-Level',
      subjects: ['UI Design', 'Prototyping', 'User Testing', 'Figma']
    },
    {
      id: '4',
      firstName: 'Alice',
      lastName: 'Williams',
      email: 'alice.williams@company.com',
      position: 'Engineering Manager',
      department: 'Engineering',
      dateOfJoining: '2018-11-05',
      role: 'admin',
      salary: 120000,
      attendance: 97,
      flagged: false,
      age: 35,
      class: 'Principal',
      subjects: ['Team Management', 'Architecture', 'System Design', 'Leadership']
    },
    {
      id: '5',
      firstName: 'Charlie',
      lastName: 'Brown',
      email: 'charlie.brown@company.com',
      position: 'Data Analyst',
      department: 'Analytics',
      dateOfJoining: '2022-02-14',
      role: 'employee',
      salary: 70000,
      attendance: 94,
      flagged: false,
      age: 26,
      class: 'Junior',
      subjects: ['SQL', 'Python', 'Data Visualization', 'Statistics']
    }
  ];
  fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(sampleEmployees, null, 2));
}

if (!fs.existsSync(USERS_FILE)) {
  // Create default admin user
  const defaultUsers = [
    {
      id: '1',
      username: 'admin',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin'
    },
    {
      id: '2',
      username: 'employee',
      password: bcrypt.hashSync('employee123', 10),
      role: 'employee'
    }
  ];
  fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
}

export const readEmployees = (): any[] => {
  const data = fs.readFileSync(EMPLOYEES_FILE, 'utf-8');
  return JSON.parse(data);
};

export const writeEmployees = (employees: any[]): void => {
  fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(employees, null, 2));
};

export const readUsers = (): any[] => {
  const data = fs.readFileSync(USERS_FILE, 'utf-8');
  return JSON.parse(data);
};

export const writeUsers = (users: any[]): void => {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
};
