const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'api_freelancer',
    password: process.env.DB_PASSWORD || 'Rahasia123!',
    database: process.env.DB_NAME || 'freelancehub',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;
