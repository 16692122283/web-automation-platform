
const express = require("express");
const router = express.Router();

const connection = require("../config/db");
const { runCase } = require("../engine/runner");

// 统一处理 MySQL 返回的 steps 数据
function parseSteps(steps) {
    return typeof steps === "string" ? JSON.parse(steps) : steps;
}

// 查询测试用例
router.get("/", (req, res) => {
    const projectId = req.query.projectId;

    let sql = `
        SELECT
            id,
            project_id AS projectId,
            name,
            url,
            steps,
            expected,
            status
        FROM cases
    `;

    const params = [];

    if (projectId) {
        sql += " WHERE project_id = ?";
        params.push(Number(projectId));
    }

    connection.query(sql, params, (err, results) => {
        if (err) {
            console.error("获取测试用例失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "获取测试用例失败"
            });
        }

        const cases = results.map(item => ({
            ...item,
            steps: parseSteps(item.steps)
        }));

        res.json({
            code: 200,
            message: "获取测试用例成功",
            cases: cases
        });
    });
});

// 创建测试用例
router.post("/", (req, res) => {
    const projectId = Number(req.body.projectId);
    const name = req.body.name;
    const url = req.body.url;
    const steps = req.body.steps;
    const expected = req.body.expected;

    if (
        !Number.isInteger(projectId) ||
        typeof name !== "string" || !name.trim() ||
        typeof url !== "string" || !url.trim() ||
        !Array.isArray(steps) ||
        steps.length === 0 ||
        !steps.every(item => {
            if (!item || typeof item !== "object") {
                return false;
            }

            if (item.action === "goto") {
                return typeof item.url === "string" && item.url.trim() !== "";
            }

            if (item.action === "fill") {
                return (
                    typeof item.selector === "string" &&
                    typeof item.value === "string"
                );
            }

            if (item.action === "click") {
                return typeof item.selector === "string";
            }

            if (item.action === "assertText") {
                return (
                    typeof item.selector === "string" &&
                    typeof item.value === "string"
                );
            }

            return false;
        }) ||
        typeof expected !== "string" || !expected.trim()
    ) {
        return res.status(400).json({
            code: 400,
            message: "测试用例信息不完整或格式错误"
        });
    }

    // 检查所属项目是否存在
    const checkSql = "SELECT id FROM projects WHERE id = ?";

    connection.query(checkSql, [projectId], (err, projects) => {
        if (err) {
            console.error("查询所属项目失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "创建测试用例失败"
            });
        }

        if (projects.length === 0) {
            return res.status(404).json({
                code: 404,
                message: "所属项目不存在"
            });
        }

        const newCase = {
            id: Date.now(),
            projectId: projectId,
            name: name.trim(),
            url: url.trim(),
            steps: steps,
            expected: expected.trim(),
            status: "未运行"
        };

        const sql = `
            INSERT INTO cases
            (id, project_id, name, url, steps, expected, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            newCase.id,
            newCase.projectId,
            newCase.name,
            newCase.url,
            JSON.stringify(newCase.steps),
            newCase.expected,
            newCase.status
        ];

        connection.query(sql, params, (err) => {
            if (err) {
                console.error("创建测试用例失败：", err.message);

                return res.status(500).json({
                    code: 500,
                    message: "创建测试用例失败"
                });
            }

            res.status(201).json({
                code: 201,
                message: "测试用例创建成功",
                case: newCase
            });
        });
    });
});

// 修改测试用例
router.put("/:id", (req, res) => {
    const caseId = Number(req.params.id);
    const name = req.body.name;
    const url = req.body.url;
    const steps = req.body.steps;
    const expected = req.body.expected;

    if (
        typeof name !== "string" || !name.trim() ||
        typeof url !== "string" || !url.trim() ||
        !Array.isArray(steps) ||
        steps.length === 0 ||
        !steps.every(item => {
            if (!item || typeof item !== "object") {
                return false;
            }

            if (item.action === "goto") {
                return typeof item.url === "string" && item.url.trim() !== "";
            }

            if (item.action === "fill") {
                return (
                    typeof item.selector === "string" &&
                    typeof item.value === "string"
                );
            }

            if (item.action === "click") {
                return typeof item.selector === "string";
            }

            if (item.action === "assertText") {
                return (
                    typeof item.selector === "string" &&
                    typeof item.value === "string"
                );
            }

            return false;
        }) ||
        typeof expected !== "string" || !expected.trim()
    ) {
        return res.status(400).json({
            code: 400,
            message: "测试用例信息不完整或格式错误"
        });
    }

    const sql = `
        UPDATE cases
        SET name = ?, url = ?, steps = ?, expected = ?
        WHERE id = ?
    `;

    const params = [
        name.trim(),
        url.trim(),
        JSON.stringify(steps),
        expected.trim(),
        caseId
    ];

    connection.query(sql, params, (err, results) => {
        if (err) {
            console.error("修改测试用例失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "修改测试用例失败"
            });
        }

        if (results.affectedRows === 0) {
            // affectedRows 为 0 也可能是数据未发生变化，因此再检查记录是否存在
            connection.query(
                "SELECT id FROM cases WHERE id = ?",
                [caseId],
                (checkErr, rows) => {
                    if (checkErr) {
                        return res.status(500).json({
                            code: 500,
                            message: "查询测试用例失败"
                        });
                    }

                    if (rows.length === 0) {
                        return res.status(404).json({
                            code: 404,
                            message: "测试用例不存在"
                        });
                    }

                    res.json({
                        code: 200,
                        message: "测试用例修改成功",
                        case: {
                            id: caseId,
                            name: name.trim(),
                            url: url.trim(),
                            steps: steps,
                            expected: expected.trim()
                        }
                    });
                }
            );

            return;
        }

        res.json({
            code: 200,
            message: "测试用例修改成功",
            case: {
                id: caseId,
                name: name.trim(),
                url: url.trim(),
                steps: steps,
                expected: expected.trim()
            }
        });
    });
});

// 删除测试用例
router.delete("/:id", (req, res) => {
    const caseId = Number(req.params.id);

    // 检查测试用例是否存在
    connection.query(
        "SELECT id FROM cases WHERE id = ?",
        [caseId],
        (err, cases) => {
            if (err) {
                console.error("查询测试用例失败：", err.message);

                return res.status(500).json({
                    code: 500,
                    message: "删除测试用例失败"
                });
            }

            if (cases.length === 0) {
                return res.status(404).json({
                    code: 404,
                    message: "测试用例不存在"
                });
            }

            // 保留执行历史，存在历史记录时不允许删除
            connection.query(
                "SELECT id FROM results WHERE case_id = ? LIMIT 1",
                [caseId],
                (err, history) => {
                    if (err) {
                        console.error("查询执行历史失败：", err.message);

                        return res.status(500).json({
                            code: 500,
                            message: "删除测试用例失败"
                        });
                    }

                    if (history.length > 0) {
                        return res.status(400).json({
                            code: 400,
                            message: "该测试用例存在执行历史，暂不能删除"
                        });
                    }

                    connection.query(
                        "DELETE FROM cases WHERE id = ?",
                        [caseId],
                        (err) => {
                            if (err) {
                                console.error("删除测试用例失败：", err.message);

                                return res.status(500).json({
                                    code: 500,
                                    message: "删除测试用例失败"
                                });
                            }

                            res.json({
                                code: 200,
                                message: "测试用例删除成功"
                            });
                        }
                    );
                }
            );
        }
    );
});

// 运行指定测试用例
router.post("/:id/run", async (req, res) => {
    try {
        const caseId = Number(req.params.id);

        // 从 MySQL 查询需要执行的测试用例
        const sql = `
            SELECT
                id,
                project_id AS projectId,
                name,
                url,
                steps,
                expected,
                status
            FROM cases
            WHERE id = ?
        `;

        connection.query(sql, [caseId], async (err, cases) => {
            if (err) {
                console.error("读取测试用例失败：", err.message);

                return res.status(500).json({
                    code: 500,
                    message: "读取测试用例失败"
                });
            }

            if (cases.length === 0) {
                return res.status(404).json({
                    code: 404,
                    message: "测试用例不存在"
                });
            }

            const testCase = {
                ...cases[0],
                steps: parseSteps(cases[0].steps)
            };

            try {
                // 执行 Playwright 自动化测试
                const result = await runCase(testCase);

                const status = result.success ? "通过" : "失败";

                // 更新测试用例状态
                connection.query(
                    "UPDATE cases SET status = ? WHERE id = ?",
                    [status, caseId],
                    (err) => {
                        if (err) {
                            console.error("更新测试状态失败：", err.message);

                            return res.status(500).json({
                                code: 500,
                                message: "更新测试状态失败"
                            });
                        }

                        // 保存本次执行历史
                        const resultSql = `
                            INSERT INTO results
                            (id, case_id, case_name, status, message, execute_time)
                            VALUES (?, ?, ?, ?, ?, ?)
                        `;

                        const resultParams = [
                            Date.now(),
                            testCase.id,
                            testCase.name,
                            status,
                            result.message,
                            new Date()
                        ];

                        connection.query(resultSql, resultParams, (err) => {
                            if (err) {
                                console.error("保存执行历史失败：", err.message);

                                return res.status(500).json({
                                    code: 500,
                                    message: "保存执行历史失败"
                                });
                            }

                            res.json({
                                code: 200,
                                message: "测试执行完成",
                                result: result
                            });
                        });
                    }
                );
            } catch (error) {
                console.error("测试执行异常：", error.message);

                res.status(500).json({
                    code: 500,
                    message: "测试执行异常",
                    error: error.message
                });
            }
        });
    } catch (error) {
        res.status(500).json({
            code: 500,
            message: "测试执行异常",
            error: error.message
        });
    }
});

module.exports = router;
