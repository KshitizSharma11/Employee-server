import DataLoader from 'dataloader';
import { readEmployees } from '../data/storage';

// Cache for employees data with TTL
let employeesCache: { data: any[]; timestamp: number } | null = null;
const CACHE_TTL = 5000; // 5 seconds

/**
 * Get employees with caching for performance
 */
export const getEmployeesWithCache = (): any[] => {
  const now = Date.now();
  
  if (employeesCache && (now - employeesCache.timestamp) < CACHE_TTL) {
    return employeesCache.data;
  }
  
  const employees = readEmployees();
  employeesCache = { data: employees, timestamp: now };
  return employees;
};

/**
 * Invalidate cache when data changes
 */
export const invalidateEmployeesCache = () => {
  employeesCache = null;
};

/**
 * DataLoader for batching and caching employee lookups
 */
export const createEmployeeLoader = () => {
  return new DataLoader<string, any>(async (ids: readonly string[]) => {
    const employees = getEmployeesWithCache();
    const employeeMap = new Map(employees.map((emp: any) => [emp.id, emp]));
    
    return ids.map(id => employeeMap.get(id) || null);
  }, {
    // Cache results for the lifetime of the request
    cache: true,
    // Batch multiple requests together
    batchScheduleFn: (callback: () => void) => setTimeout(callback, 10)
  });
};

/**
 * Performance monitoring wrapper
 */
export const measurePerformance = async <T>(
  operation: string,
  fn: () => Promise<T>
): Promise<T> => {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;
    
    if (duration > 100) {
      console.warn(`⚠️  Slow operation detected: ${operation} took ${duration}ms`);
    } else {
      console.log(`✅ ${operation} completed in ${duration}ms`);
    }
    
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    console.error(`❌ ${operation} failed after ${duration}ms:`, error);
    throw error;
  }
};

/**
 * Index employees by commonly queried fields for faster searches
 */
export const createEmployeeIndices = () => {
  const employees = getEmployeesWithCache();
  
  const byClass = new Map<string, any[]>();
  const byName = new Map<string, any>();
  
  employees.forEach((emp: any) => {
    // Index by class
    if (!byClass.has(emp.class)) {
      byClass.set(emp.class, []);
    }
    byClass.get(emp.class)!.push(emp);
    
    // Index by name
    byName.set(emp.name, emp);
  });
  
  return { byClass, byName };
};
