---
artifact: timeline-event
status: draft
tags: [workflow]
description: "用户授权检查提交合并后安装当前profile"
---
# merge-install-authorized

## Event

2026-11-19 13:13（Asia/Shanghai）用户明确要求按顺序检查并提交合并本轮代码文档、安装到当前使用profile，然后继续工程并持续记录插件使用与问题。前轮仅源码、不提交安装的边界到此结束；不是用户设计验收。

## Decision

原生委派代码与其文档/完整评审证据单独提交并走PR+squash，追踪设计材料另走文档PR；CI绿后合并。安装采用最终合并提交的独立本地归档，记录commit/hash和当前desktop profile的正式插件管理回执，按application/nextStep核对Host实际加载。包版本保持既有0.7.6，新增行为列Unreleased；这是本地未发布提交构建，不覆盖既有发行资产，不打tag或发布Release。用户在本轮提交前选择明确确认：4个新增回归测试与1个宿主夹具修改共5文件一并随行为提交。

## Evidence

提交前回读45文件与r03快照完全一致；远端origin/main仍b49c9ab。源码全量380项与完整独立审阅/具名复核证据保留。当前profile=desktop，已挂载include:keystone，package.json=0.7.6，Keystone返回旧spawn能力，无新delegation投影。工程用户授权登记decision-274de3ba-c214-4090-b3f9-00ccd1d06010；查询时三Story planned、零Task/attempt、设计active。

检查另发现README安装段两处沿用0.7.5，已登记issue-b4d495dd-82e4-4e9d-b398-d85338e3b098并修正文字，提交前静态/打包复验；原行为代码未新增修改。

暂存57个文件后，git diff --cached --check实际发现两份原始评审报告的行尾空格（方案报告的Markdown硬换行，r02源码回执的单空格行）。前轮git diff --check没有覆盖未跟踪文件，不能沿用为提交门禁结论。新增根.gitattributes仅给这两条精确证据路径设置whitespace=-blank-at-eol，保留原始字节/hash和可读diff；源码、普通文档与其他证据均无豁免。此属性不改变运行逻辑或CI命令，提交前重新实际检查。

提交门禁现已实际通过：静态/生成物exit0，全量380/380（0失败/取消/跳过，24.8s），npm12打包dry-run为28成员且含src/delegation.js、排除测试/变更/缓存。原始输出见reviews/materials/submission-preflight.json；27个所审JS文件逐一与r03 hash相同，仅补记录/说明文字和两证据路径的Git属性。摘要脚本曾误按旧npm数组格式解析当前npm12对象输出，由lead自身假定造成，已保留更正说明并在解析前持久化原始输出。原始审阅报告与design字节未改。

为隔离提交，lead从b49c9ab创建feat/native-delegation，cwd仍为主检出绝对路径，未创建worktree/变更技能目录或profile；追踪设计目录保持未暂存，留给独立文档PR。

## Residual Risk

安装替换Host包可能需要重启，不能把保存/安装成功当作实际激活。真实模型和Electron路径仍按实际证据说明。设计保持active与三Story未实施；本次继续交付实施设计准备及真实使用反馈，不推进/代确认阶段。
