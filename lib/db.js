const mysql = require('mysql2/promise');
module.exports = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: +(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME || 'rentgo',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true // DATE/DATETIME dikembalikan sebagai teks 'YYYY-MM-DD'
});
