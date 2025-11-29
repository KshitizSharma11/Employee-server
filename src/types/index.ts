export interface Employee {
    id: string;
    name: string;
    age: number;
    class: string;
    subjects: string[];
    attendance: number;
}

export interface User {
    id: string;
    username: string;
    role: 'admin' | 'user';
}

export interface AuthPayload {
    token: string;
    user: User;
}

export interface Context {
    user?: User;
}