import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../types';

// Extend Request interface to include user
declare global {
    namespace Express {
        interface Request {
            user?: User;
        }
    }
}

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'No token provided' });
    }

    try {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        // In a file-based system, you'd load users from JSON and find by id
        // For now, we'll trust the token data
        const user: User = {
            id: decoded.id,
            username: decoded.username,
            role: decoded.role
        };

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};

export default authMiddleware;