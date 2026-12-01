
const express = require("express");
const path = require("path");

const app = express();

// 导入路由
const projectRoutes = require("./routes/projectRoutes");
const caseRoutes = require("./routes/caseRoutes");
const resultRoutes = require("./routes/resultRoutes");

// 中间件
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// API 路由
app.use("/api/projects", projectRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/results", resultRoutes);

// 首页
app.get("/", (req, res) => {
    res.send("Web 自动化测试平台启动成功！");
});

// 平台状态
app.get("/api/status", (req, res) => {
    res.json({
        code: 200,
        message: "平台运行正常",
        status: "running"
    });
});

// 启动服务器
app.listen(3000, () => {
    console.log("服务器启动成功：http://localhost:3000");
});
