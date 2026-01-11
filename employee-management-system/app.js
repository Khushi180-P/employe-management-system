// app.js
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Database initialization
const db = new sqlite3.Database('./employees.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        initializeDatabase();
    }
});

// Initialize database table
function initializeDatabase() {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS employees (
            employee_id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            department TEXT NOT NULL,
            designation TEXT NOT NULL,
            salary REAL NOT NULL,
            joining_date TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `;
    
    db.run(createTableQuery, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Employees table ready.');
        }
    });
}

// Validation functions
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validateDate(dateString) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateString)) return false;
    
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
}

// API Routes

// Get all employees
app.get('/api/employees', (req, res) => {
    const query = 'SELECT * FROM employees ORDER BY employee_id';
    
    db.all(query, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ employees: rows });
    });
});

// Get employee by ID
app.get('/api/employees/:id', (req, res) => {
    const id = req.params.id;
    
    db.get('SELECT * FROM employees WHERE employee_id = ?', [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: 'Employee not found' });
            return;
        }
        res.json({ employee: row });
    });
});

// Add new employee
app.post('/api/employees', (req, res) => {
    const { name, department, designation, salary, joining_date, email } = req.body;
    
    // Validation
    if (!name || !department || !designation || !salary || !joining_date || !email) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (!validateEmail(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
    }
    
    if (!validateDate(joining_date)) {
        return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }
    
    if (isNaN(salary) || salary <= 0) {
        return res.status(400).json({ error: 'Salary must be a positive number' });
    }
    
    const query = `
        INSERT INTO employees (name, department, designation, salary, joining_date, email)
        VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    db.run(query, [name, department, designation, salary, joining_date, email], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                res.status(400).json({ error: 'Email already exists' });
            } else {
                res.status(500).json({ error: err.message });
            }
            return;
        }
        res.json({ 
            message: 'Employee added successfully', 
            employee_id: this.lastID 
        });
    });
});

// Update employee
app.put('/api/employees/:id', (req, res) => {
    const id = req.params.id;
    const { name, department, designation, salary, joining_date, email } = req.body;
    
    // Validation
    if (!name || !department || !designation || !salary || !joining_date || !email) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (!validateEmail(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
    }
    
    if (!validateDate(joining_date)) {
        return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }
    
    if (isNaN(salary) || salary <= 0) {
        return res.status(400).json({ error: 'Salary must be a positive number' });
    }
    
    const query = `
        UPDATE employees 
        SET name = ?, department = ?, designation = ?, salary = ?, joining_date = ?, email = ?
        WHERE employee_id = ?
    `;
    
    db.run(query, [name, department, designation, salary, joining_date, email, id], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                res.status(400).json({ error: 'Email already exists' });
            } else {
                res.status(500).json({ error: err.message });
            }
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Employee not found' });
            return;
        }
        res.json({ message: 'Employee updated successfully' });
    });
});

// Delete employee
app.delete('/api/employees/:id', (req, res) => {
    const id = req.params.id;
    
    db.run('DELETE FROM employees WHERE employee_id = ?', [id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Employee not found' });
            return;
        }
        res.json({ message: 'Employee deleted successfully' });
    });
});

// Search employees
app.get('/api/employees/search/:query', (req, res) => {
    const query = req.params.query;
    
    const searchQuery = `
        SELECT * FROM employees 
        WHERE name LIKE ? OR employee_id = ? OR department LIKE ? OR email LIKE ?
        ORDER BY employee_id
    `;
    
    const searchTerm = `%${query}%`;
    const numericQuery = isNaN(query) ? -1 : parseInt(query);
    
    db.all(searchQuery, [searchTerm, numericQuery, searchTerm, searchTerm], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ employees: rows });
    });
});

// Get statistics
app.get('/api/statistics', (req, res) => {
    const queries = {
        totalEmployees: 'SELECT COUNT(*) as count FROM employees',
        avgSalary: 'SELECT AVG(salary) as average FROM employees',
        maxSalary: 'SELECT MAX(salary) as maximum FROM employees',
        minSalary: 'SELECT MIN(salary) as minimum FROM employees',
        deptCount: 'SELECT department, COUNT(*) as count FROM employees GROUP BY department'
    };
    
    db.get(queries.totalEmployees, [], (err, totalResult) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        db.get(queries.avgSalary, [], (err, avgResult) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            db.get(queries.maxSalary, [], (err, maxResult) => {
                if (err) {
                    res.status(500).json({ error: err.message });
                    return;
                }
                
                db.get(queries.minSalary, [], (err, minResult) => {
                    if (err) {
                        res.status(500).json({ error: err.message });
                        return;
                    }
                    
                    db.all(queries.deptCount, [], (err, deptResults) => {
                        if (err) {
                            res.status(500).json({ error: err.message });
                            return;
                        }
                        
                        res.json({
                            total_employees: totalResult.count,
                            average_salary: avgResult.average ? parseFloat(avgResult.average).toFixed(2) : 0,
                            highest_salary: maxResult.maximum ? parseFloat(maxResult.maximum).toFixed(2) : 0,
                            lowest_salary: minResult.minimum ? parseFloat(minResult.minimum).toFixed(2) : 0,
                            department_counts: deptResults
                        });
                    });
                });
            });
        });
    });
});

// Export to CSV
app.get('/api/export/csv', (req, res) => {
    const query = 'SELECT * FROM employees ORDER BY employee_id';
    
    db.all(query, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        let csv = 'Employee ID,Name,Department,Designation,Salary,Joining Date,Email\n';
        
        rows.forEach(employee => {
            csv += `"${employee.employee_id}","${employee.name}","${employee.department}","${employee.designation}","${employee.salary}","${employee.joining_date}","${employee.email}"\n`;
        });
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=employees.csv');
        res.send(csv);
    });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Employee Management System running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed.');
        process.exit(0);
    });
});