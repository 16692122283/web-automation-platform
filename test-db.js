const connection = require("./config/db");

connection.connect((err) => {
    if (err) {
        console.error("连接失败：", err.message);
        return;
    }

    console.log("MySQL 数据库连接成功！");

    connection.end();
});