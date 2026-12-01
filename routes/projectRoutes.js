const express = require("express");

const router = express.Router();

const connection = require("../config/db");

router.get("/", (req, res) => {
    const sql = "SELECT * FROM projects";

    connection.query(sql, (err, results) => {
        if (err) {
            console.error("获取项目列表失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "获取项目列表失败"
            });
        }

        res.json({
            code: 200,
            message: "获取项目列表成功",
            projects: results
        });
    });
});

router.post("/", (req, res) => {
    const projectName = req.body.name;

    if (!projectName || !projectName.trim()) {
        return res.status(400).json({
            code: 400,
            message: "项目名称不能为空"
        });
    }

    const newProject = {
        id: Date.now(),
        name: projectName.trim(),
        status: "未运行"
    };

    const sql = "INSERT INTO projects (id, name, status) VALUES (?, ?, ?)";

    connection.query(
        sql,
        [newProject.id, newProject.name, newProject.status],
        (err, results) => {
            if (err) {
                console.error("创建项目失败：", err.message);

                return res.status(500).json({
                    code: 500,
                    message: "创建项目失败"
                });
            }

            res.json({
                code: 200,
                message: "项目创建成功",
                name: newProject
            });
        }
    );
});

router.put("/:id", (req, res) => {
    const projectId = Number(req.params.id);
    const newName = req.body.name;

    if (!newName || !newName.trim()) {
        return res.status(400).json({
            code: 400,
            message: "项目名称不能为空"
        });
    }

    const sql = "UPDATE projects SET name = ? WHERE id = ?";

    connection.query(sql, [newName.trim(), projectId], (err, results) => {
        if (err) {
            console.error("修改项目失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "修改项目失败"
            });
        }

        if (results.affectedRows === 0) {
            return res.status(404).json({
                code: 404,
                message: "项目不存在"
            });
        }

        res.json({
            code: 200,
            message: "项目修改成功",
            project: {
                id: projectId,
                name: newName.trim()
            }
        });
    });
});

router.delete("/:id", (req, res) => {
    const projectId = Number(req.params.id);

    // 先检查项目是否存在
    const checkSql = "SELECT id FROM projects WHERE id = ?";

    connection.query(checkSql, [projectId], (err, projects) => {
        if (err) {
            console.error("查询项目失败：", err.message);

            return res.status(500).json({
                code: 500,
                message: "删除项目失败"
            });
        }

        if (projects.length === 0) {
            return res.status(404).json({
                code: 404,
                message: "项目不存在"
            });
        }

        // 检查项目是否关联测试用例
        const caseSql = "SELECT id FROM cases WHERE project_id = ? LIMIT 1";

        connection.query(caseSql, [projectId], (err, cases) => {
            if (err) {
                console.error("查询关联用例失败：", err.message);

                return res.status(500).json({
                    code: 500,
                    message: "删除项目失败"
                });
            }

            if (cases.length > 0) {
                return res.status(400).json({
                    code: 400,
                    message: "该项目下仍有测试用例，请先删除测试用例"
                });
            }

            // 删除项目
            const deleteSql = "DELETE FROM projects WHERE id = ?";

            connection.query(deleteSql, [projectId], (err, results) => {
                if (err) {
                    console.error("删除项目失败：", err.message);

                    return res.status(500).json({
                        code: 500,
                        message: "删除项目失败"
                    });
                }

                res.json({
                    code: 200,
                    message: "项目删除成功",
                    projectId: projectId
                });
            });
        });
    });
});

module.exports = router;