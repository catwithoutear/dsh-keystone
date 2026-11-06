# task-18：真实 DSH 候选验证

正常 GUI、设置保存回读、旧库迁移与数据保留检查已完成。最终主要截图来自完整 r03 包；Lead 已实际读首屏并确认主要布局可接受。额外 F2 清理告警没有触发真实故障，GUI 异常路径仍标为未验证。

完整机器证据见 [task-18-evidence.json](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/task-18-evidence.json)。所有缓存归属 docker-scout，用于本次测试复核与后续归档。

## 实际运行

使用 DSH 0.2.2-alpha.2，精确 image `sha256:16bbe7fe036cff0b5b111722037e85dbbf12e794b0ea06ecd7405be0d3799d81`。完整 r03 包为 [dsh-keystone-0.2.0-candidate-r03.tgz](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/dist/dsh-keystone-0.2.0-candidate-r03.tgz)，135821 bytes、22 files，SHA256 `a703fcd48827d1682174e7fa124a77c7bac4082393990fa54365b9235b01626a`；Client SHA256 `3ae09532a3a4956ee468b58fb25f618a3c89f0e966271cd1865ae1eabbab1e45`。

每阶段均由正式离线 CLI 安装，使用独立 HOME/profile/workspace，Docker network none、无宿主端口、只读根文件系统、UID1000、cap-drop ALL。截图和表单交互使用 agent-browser。浏览器导航到实际 DSH 注入 BOOT 的页面，没有替换 HTML、API 响应或样式；没有配置凭据、调用模型或 dispatch。

隔离 `/tmp` 显式 exec 以支持镜像原生缓存；无网卡 Chromium 的 loopback 连接通过标准 online 事件恢复，未覆盖 navigator 属性。整页刷新后需要在 Client 初始化完成时再次发送该事件。

## 迁移与持久化证据

先用原版 0.1.1 真实 UI 创建工程、Story 和 planned/read-only Task，再对在线只读源执行 node:sqlite backup。源 schema1、quick_check=ok，requirements/history/requests 为 1/3/3；备份与源的逻辑内容相等。

源 [keystone.sqlite](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r01/source-v1/legacy-workspace-0.1.1/keystone.sqlite) 为65536 bytes，SHA256 `9aa307c064447469a8b2e2775fe9cee294a92b508d00d1e9c135d4f9be875ffc`；[source-fingerprint.json](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r01/source-v1/legacy-workspace-0.1.1/source-fingerprint.json) 保存标识、revision、version、三表哈希与原回执响应哈希。源没有执行输出。

r01、r02 均走真实界面检查、确认、显式导入。接管前，三表每行原始字符串及列序哈希精确相等；源 schema1 迁入 HOME schema2，工程目录只有一份。详见 [r02 导入核验](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r02/normal/import-integrity-before-takeover.json)。

r03 按授权仅恢复 r02 在线一致控制库及空工程目录，然后由真实 UI 向新 root session 移交。恢复的 DB 字节哈希与备份精确相等，见 [restore-evidence.json](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/restore-evidence.json)。没有复制 DSH profile、auth 或会话 store；r03 正常阶段没有重复宣称执行旧库导入。

[最终完整性核验](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/final-integrity.json) 的 allChecked=true：schema2、revision5、version1；增加的两个 revision 分别来自 r02、r03 的真实 UI 移交。Story 和 Task 整对象仍与 v1 相等；原3条历史及3份原回执、r02新增的第4条历史和回执全部保留，最终为5/5。工程与导入绑定相等，源 DB 字节不变。

最终已测 [控制库快照](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/final-control-r03.sqlite) 也通过在线 backup 留存：131072 bytes，SHA256 `ea0858328ff3af21c81185ba48c65e4c2efef7f8458930468d91a328bdbc6512`。其中仅含隔离测试的 Keystone 控制数据。

## 设置与功能

真实 settings namespace 为 `keystone`，served/writable=true。r01 在没有主会话时从工作台入口及 DSH 独立 settings.section 均能保存；一次 UI 原子保存 list/compact，真实响应 HTTP200、ok=true、revision0→1。重新进入及整页刷新后回读一致。

r02、r03 快速复测均保存成功，刷新后实际控件仍为分组列表/紧凑，namespace revision1。r03 的新返回文案、只读 HOME 路径和保存间距见截图08/09。浏览器 errors=[]。

实际点击验证了工程卡片进入工作台、任务标题键盘展开详情，以及三个顶级快捷入口：待验收选择对应 Task filter，阶段待确认进入汇报与确认，需处理选择对应 filter。这些 shortcut 使用零计数 fixture；没有伪造 submitted/accepted 或阶段批准。

## 最终截图与可量化观察

- [浅色 owner 首屏](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/01-r03-owner-board-zh-light.png)
- [暗色 owner 首屏](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/02-r03-owner-board-zh-dark.png)
- [筛选框键盘 focus](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/03-r03-filter-keyboard-focus-dark.png)
- [任务详情](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/04-r03-task-details-zh-dark.png)
- [窄屏首屏](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/05-r03-narrow-top-zh-dark.png)
- [窄屏滚动后的主动作与详情](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/06-r03-narrow-task-details-zh-dark.png)
- [工程首页](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/07-r03-project-home-zh-dark.png)
- [设置保存成功](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/08-r03-settings-saved-zh-dark.png)
- [设置整页刷新回读](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/09-r03-settings-refreshed-zh-dark.png)

已通过实际 read_image 检查主要看板、详情、窄布局与首页。浅色当前 idle badges 为 rgb(15,17,21) / 白底，对比度18.90:1；暗色 rgb(249,250,251) / rgb(35,35,36)，15.03:1。数值仅覆盖此 planned fixture 实际出现的两枚状态标签。

桌面1440×960、scrollTop0：新建任务 top420.09/bottom455.53；开始执行 top744.33/bottom778.13，完整入屏。开始执行禁用源于真实未启动阶段，原因可见。三个 filter 均34px；输入框键盘 focus-visible=true、2px实线。

390×844 时 documentWidth390/rootWidth334，lanes 为 flex column，无文档横向溢出；新建任务在首屏，单卡开始执行需正常纵向滚动。桌面五列使用看板内部横向滚动，不宣称全部五列同时完整可见。原始测量见 [light](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/visual-light.json)、[dark](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/visual-dark.json)、[focus](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/visual-focus-dark.json)、[narrow](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/normal/visual-narrow-dark.json)。

## F2 额外告警边界

未发生真实 chmod 故障注入，也未捕获 success+warning。第一次监测连接被打开的 JavaScript 确认框阻塞，connectOverCDP 30秒超时；改为先连接后，60秒观察窗在确认提交前结束。遵守 bounded 限制，没有继续反复尝试。

[观察记录](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/fault/fs-fault-attempt.json) 明确 warningObserved=false/chmodApplied=false。确认框已取消；[结束状态](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/.cache/docker-workbench/candidate-r03/fault/final-fault-state.json) 为0工程、无 projects/staging 残留、源哈希不变。这个异常 GUI 路径不计入已通过的正常验证。

## 清理与写入边界

全部10个后台作业已收集，无运行中作业。六个正式 DSH 服务均已主动关闭浏览器、stop 容器并退出0；owner label 下 docker ps --all 为空。唯一非0后台作业是上述 CDP 监测初始化超时，非 Host 导入失败。宿主34645仍由原 PID2320341监听。

本轮写入仅 owned cache。原 [docker-workbench.mjs](/home/scutech-yyh/WORKSPACE/harness/dsh-keystone/scripts/docker-workbench.mjs) SHA256仍为 `393aa2a252e3e90b3cc3b7c74991692c0261306312fcf6798012fb3a0592a362`。r03 cache driver SHA256 `cf20aa2759a9c57c6ca4b71b44ca6a674a1a90502013524898380dc6c977f968`，仅在正式安装之后、Web 启动之前增加可选 Keystone 数据预置；完整脚本哈希和作业退出码均已列入机器证据。
