// public/app.js

// Global variables
let currentSection = 'add';
let employees = [];

// Show specific section and hide others
function showSection(sectionName) {
    // Hide all sections
    document.getElementById('add-section').classList.add('hidden');
    document.getElementById('view-section').classList.add('hidden');
    document.getElementById('search-section').classList.add('hidden');
    document.getElementById('statistics-section').classList.add('hidden');
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).classList.remove('hidden');
    
    currentSection = sectionName;
    
    // Load data if needed
    if (sectionName === 'view') {
        loadEmployees();
    } else if (sectionName === 'statistics') {
        loadStatistics();
    }
}

// Show alert message
function showAlert(message, type = 'success') {
    const alert = document.getElementById('alert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    alert.classList.remove('hidden');
    
    setTimeout(() => {
        alert.classList.add('hidden');
    }, 5000);
}

// Clear add employee form
function clearForm() {
    document.getElementById('addEmployeeForm').reset();
}

// Add new employee
document.getElementById('addEmployeeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const employeeData = {
        name: formData.get('name'),
        department: formData.get('department'),
        designation: formData.get('designation'),
        salary: parseFloat(formData.get('salary')),
        joining_date: formData.get('joining_date'),
        email: formData.get('email')
    };
    
    try {
        const response = await fetch('/api/employees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(employeeData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert(`Employee added successfully! Employee ID: ${result.employee_id}`);
            clearForm();
            if (currentSection === 'view') {
                loadEmployees();
            }
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error adding employee: ' + error.message, 'error');
    }
});

// Load all employees
async function loadEmployees() {
    try {
        const response = await fetch('/api/employees');
        const result = await response.json();
        
        if (response.ok) {
            employees = result.employees;
            displayEmployees(employees);
        } else {
            showAlert('Error loading employees: ' + result.error, 'error');
        }
    } catch (error) {
        showAlert('Error loading employees: ' + error.message, 'error');
    }
}

// Display employees in table
function displayEmployees(employeesList) {
    const tbody = document.getElementById('employeesTableBody');
    tbody.innerHTML = '';
    
    if (employeesList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No employees found</td></tr>';
        return;
    }
    
    employeesList.forEach(employee => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${employee.employee_id}</td>
            <td>${employee.name}</td>
            <td>${employee.department}</td>
            <td>${employee.designation}</td>
            <td>$${parseFloat(employee.salary).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${employee.joining_date}</td>
            <td>${employee.email}</td>
            <td class="action-buttons">
                <button class="action-btn edit-btn" onclick="openEditModal(${employee.employee_id})">Edit</button>
                <button class="action-btn delete-btn" onclick="deleteEmployee(${employee.employee_id})">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Open edit modal
async function openEditModal(employeeId) {
    try {
        const response = await fetch(`/api/employees/${employeeId}`);
        const result = await response.json();
        
        if (response.ok) {
            const employee = result.employee;
            document.getElementById('edit_employee_id').value = employee.employee_id;
            document.getElementById('edit_name').value = employee.name;
            document.getElementById('edit_department').value = employee.department;
            document.getElementById('edit_designation').value = employee.designation;
            document.getElementById('edit_salary').value = employee.salary;
            document.getElementById('edit_joining_date').value = employee.joining_date;
            document.getElementById('edit_email').value = employee.email;
            
            document.getElementById('editModal').style.display = 'block';
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error loading employee data: ' + error.message, 'error');
    }
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Update employee
document.getElementById('editEmployeeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const employeeId = document.getElementById('edit_employee_id').value;
    const formData = new FormData(e.target);
    const employeeData = {
        name: formData.get('name'),
        department: formData.get('department'),
        designation: formData.get('designation'),
        salary: parseFloat(formData.get('salary')),
        joining_date: formData.get('joining_date'),
        email: formData.get('email')
    };
    
    try {
        const response = await fetch(`/api/employees/${employeeId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(employeeData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Employee updated successfully!');
            closeEditModal();
            loadEmployees();
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error updating employee: ' + error.message, 'error');
    }
});

// Delete employee
async function deleteEmployee(employeeId) {
    if (!confirm('Are you sure you want to delete this employee?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/employees/${employeeId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showAlert('Employee deleted successfully!');
            loadEmployees();
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error deleting employee: ' + error.message, 'error');
    }
}

// Search employees
async function searchEmployees() {
    const query = document.getElementById('searchQuery').value.trim();
    
    if (!query) {
        showAlert('Please enter a search term', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/api/employees/search/${encodeURIComponent(query)}`);
        const result = await response.json();
        
        if (response.ok) {
            displaySearchResults(result.employees);
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error searching employees: ' + error.message, 'error');
    }
}

// Display search results
function displaySearchResults(employeesList) {
    const tbody = document.getElementById('searchResultsBody');
    tbody.innerHTML = '';
    
    if (employeesList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No employees found</td></tr>';
        return;
    }
    
    employeesList.forEach(employee => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${employee.employee_id}</td>
            <td>${employee.name}</td>
            <td>${employee.department}</td>
            <td>${employee.designation}</td>
            <td>$${parseFloat(employee.salary).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>${employee.joining_date}</td>
            <td>${employee.email}</td>
        `;
        tbody.appendChild(row);
    });
}

// Load statistics
async function loadStatistics() {
    try {
        const response = await fetch('/api/statistics');
        const result = await response.json();
        
        if (response.ok) {
            displayStatistics(result);
        } else {
            showAlert(result.error, 'error');
        }
    } catch (error) {
        showAlert('Error loading statistics: ' + error.message, 'error');
    }
}

// Display statistics
function displayStatistics(stats) {
    // Main statistics cards
    const statsGrid = document.getElementById('statsGrid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <h3>${stats.total_employees}</h3>
            <p>Total Employees</p>
        </div>
        <div class="stat-card">
            <h3>$${stats.average_salary}</h3>
            <p>Average Salary</p>
        </div>
        <div class="stat-card">
            <h3>$${stats.highest_salary}</h3>
            <p>Highest Salary</p>
        </div>
        <div class="stat-card">
            <h3>$${stats.lowest_salary}</h3>
            <p>Lowest Salary</p>
        </div>
    `;
    
    // Department statistics
    const deptStatsBody = document.getElementById('deptStatsBody');
    deptStatsBody.innerHTML = '';
    
    if (stats.department_counts.length === 0) {
        deptStatsBody.innerHTML = '<tr><td colspan="2" style="text-align: center;">No department data available</td></tr>';
        return;
    }
    
    stats.department_counts.forEach(dept => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${dept.department}</td>
            <td>${dept.count} employees</td>
        `;
        deptStatsBody.appendChild(row);
    });
}

// Export to CSV
function exportToCSV() {
    window.open('/api/export/csv', '_blank');
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    showSection('add');
    // Set today's date as default for joining date
    document.getElementById('joining_date').valueAsDate = new Date();
    document.getElementById('edit_joining_date').valueAsDate = new Date();
});