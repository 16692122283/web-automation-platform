
require("dotenv").config();

const mysql = require("mysql2");

const connection = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    allowPublicKeyRetrieval: true
});

connection.connect((err) => {
    if (err) {
        console.error("MySQL 连接失败：", err.message);
        return;
    }

    console.log("MySQL 数据库连接成功！");
});

module.exports = connection;
