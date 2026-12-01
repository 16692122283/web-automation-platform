
const express = require("express");
const connection = require("../config/db");

const router = express.Router();

// 获取全部测试执行记录
router.get("/", (req, res) => {
    const sql = `
        SELECT
            id,
            case_id AS caseId,
            case_name AS caseName,
            status,
            message,
            execute_time AS executeTime
        FROM results
        ORDER BY execute_time DESC
    `;

    connection.query(sql, (error, results) => {
        if (error) {
            return res.status(500).json({
                code: 500,
                message: "获取执行记录失败",
                error: error.message
            });
        }

        res.json({
            code: 200,
            message: "获取执行记录成功",
            results: results
        });
    });
});

module.exports = router;
