# OpsLab · Linux 运维练习场

面向前端开发者的本地练习。从商城发布后的白屏开始，逐步排查路由、权限、进程、网络与性能问题，练习部署回滚、容器编排和站点交付。后续通过同一商城的值班场景学习服务管理、备份巡检、SSH 远程运维、Nginx 进阶配置和 MySQL 恢复。

## 运行

在项目根目录执行以下命令。本机用 Node.js 24 验证，无第三方依赖，无需安装 Docker。

```powershell
npm start
```

打开 [http://127.0.0.1:4173](http://127.0.0.1:4173)，在网页终端里输入 `pwd` 并回车。用 Ctrl+C 停止本地服务。端口占用时可在 PowerShell 中执行 `$env:PORT=4174; npm start`。

## 练习路线

| 章节 | 场景 | 练习重点 |
| --- | --- | --- |
| 01 文件与目录 · 10 分钟 | 从开发用户的主目录找到商城构建产物 | 用 pwd、cd、ls、cat 区分工作目录、磁盘路径和浏览器请求路径 |
| 02 日志排查 · 15 分钟 | 首页返回 200，用户看到白屏 | 用 tail、grep、ls 关联访问日志、错误日志和实际脚本版本 |
| 03 Nginx 配置 · 20 分钟 | 站内跳转正常，刷新订单页返回 404 | 用 curl -I 复现，用 diff、cp 对比和替换配置，检查、重载并复测 |
| 04 文件权限 · 15 分钟 | CSS 文件存在，站点却返回 403 | 用 grep、ls -l 查明进程身份和权限，用 chmod 补组读权限并复测 |
| 05 进程与端口 · 20 分钟 | 后台页面正常，订单接口返回 502 | 结合网关日志、ss 和 systemctl 找到停止的服务，启动后复查端口和接口 |
| 06 IP 访问 · 20 分钟 | 服务器本机能访问，办公机却提示连接被拒绝 | 检查协议与端口、选路和监听地址，对比回环与网卡访问 |
| 07 防火墙区域 · 25 分钟 | 已登记防火墙规则，请求仍超时 | 查看 firewalld 活动区域、运行时与永久配置，区分 TCP、UDP、服务和富规则 |
| 08 规则顺序 · 25 分钟 | 允许规则存在，却没有命中 | 对照 UFW、iptables-nft 与 nftables，核对来源范围、顺序和计数器 |
| 09 云端策略 · 25 分钟 | 入站放行，回包被拒绝 | 从 NAT 和流量快照还原地址、端口与方向，对照安全组和子网 ACL |
| 10 子网与网关 · 20 分钟 | 地址前三段一样，为什么没有直连 | 读懂 IPv4 前缀和子网掩码，对比不同目标的下一跳 |
| 11 连通性 · 25 分钟 | ping 显示全部丢包，预览站还能用吗 | 对照网关和目标回显、服务监听、实际 HTTP 响应 |
| 12 VPN 选路 · 25 分钟 | 接入 VPN 后只有一个站点超时 | 比较隧道和办公网路由，确认最长匹配前缀和实际出口 |
| 13 代理差异 · 20 分钟 | 浏览器能访问，curl 却收到 403 | 对比浏览器代理决策和终端代理变量，核对直连例外 |
| 14 Hosts 解析 · 20 分钟 | DNS 已更新，仍收到旧站的 200 | 用 dig、getent 区分 DNS 和系统解析，检查 NSS 与 hosts |
| 15 TCP 记录 · 30 分钟 | 等待 30 秒后出现 504 | 阅读历史握手摘要，按请求编号关联上游和健康状态 |
| 16 端口映射 · 25 分钟 | 内部入口能用，外部端口连接被拒绝 | 核对 DNAT 转换前后的端口与监听，回到外部入口复测 |
| 17 访问故障实战 · 30 分钟 | 10:20 后预览站突然超时 | 自由收集四项证据，提交原因，选择处置方案并验收 |
| 18 磁盘空间 · 20 分钟 | 写入构建产物时报 ENOSPC | 用 df 区分容量和 inode 耗尽，用 du 追踪目录占用，检查脚本、释放缓存并重试构建 |
| 19 Shell 脚本 · 20 分钟 | 用脚本拦截缺失主文件的构建版本 | 逐行编写 check.sh，练习参数、引号、重定向、条件判断和退出状态 |
| 20 自动部署 · 25 分钟 | 发布新版本后首页正常，订单页资源加载失败 | 检查版本链接、验证发布中止、切换版本、复测故障资源并回滚 |
| 21 镜像构建 · 20 分钟 | 将商城后台的构建产物和 Nginx 配置打包 | 核对构建上下文和忽略规则，逐行写 Dockerfile，构建镜像并核对标签 |
| 22 容器部署 · 25 分钟 | 启动商城容器，确认订单深链和脚本可用 | 映射端口、验证响应、查访问日志，停止并移除容器 |
| 23 服务编排 · 20 分钟 | 用 Docker Compose 同时启动网页和订单服务 | 读懂服务名、端口与挂载，通过同一入口检查页面和接口，核对日志并回收环境 |
| 24 反向代理 · 25 分钟 | 订单页能打开，详情接口却返回 404 | 比对代理前后的路径，在 web 容器内检查并重载 Nginx，用原请求和后端日志验收 |
| 25 浏览器缓存 · 25 分钟 | 发布 v2 后老用户仍看到 v1 | 对照浏览器快照和源站，调整入口缓存策略，用 ETag 验证 200 和 304，核对哈希脚本的长期缓存 |
| 26 传输压缩 · 25 分钟 | 新用户首次访问时脚本传输量大 | 设置 Nginx 动态 gzip，检查压缩协商和 Vary，用 curl 比较下载量 |
| 27 域名解析 · 25 分钟 | 域名已迁移，部分用户仍看到旧站 | 用 dig 对照默认解析与权威记录，临时指定新地址，等待模拟缓存到期后复测 |
| 28 证书排查 · 25 分钟 | 证书续期完成，访问 HTTPS 仍提示过期 | 对比磁盘与线上证书，检查并重载 Nginx，再用默认校验验收 |
| 29 日志统计 · 25 分钟 | 统计发布后的异常请求，找出最常报 404 的资源 | 用 awk 按列筛选，再用 sort、uniq -c 分组计数和排名 |
| 30 慢请求 · 25 分钟 | 订单页打开很慢，接口却返回 200 | 对照总耗时和上游耗时，用请求编号查应用日志，比较优化前后的样本 |
| 31 CPU 负载 · 25 分钟 | 前端打包时，同机预览服务开始卡顿 | 对照可用处理单元、平均负载和 CPU 空闲时间，追踪父进程，比较两种打包并发数 |
| 32 内存压力 · 25 分钟 | 批量处理图片时构建变慢 | 检查可用内存和换页速率，按常驻内存定位进程，比较缩小批次后的表现 |
| 33 开机自启 · 20 分钟 | 服务器重启后预览站没有启动 | 区分 enable 和 start，分别核对启用状态、运行状态和 HTTP 响应 |
| 34 启动日志 · 25 分钟 | 昨天正常的服务今天启动失败 | 用 journalctl 对比两次开机，追踪应用退出前的报错，补齐配置后验证 |
| 35 配置生效 · 25 分钟 | 单元文件已改，站点仍返回旧版本 | 比较磁盘配置、管理器属性与当前进程，重读单元、重启并复测 |
| 36 重启故障实战 · 30 分钟 | 服务反复启动失败，端口却返回 200 | 自由收集四项证据，处理端口冲突和启动限速，核对进程与站点身份 |
| 37 发布校验 · 20 分钟 | 版本标记正确，订单脚本却被截断 | 用 sha256sum 对照独立保存的可信清单，定位异常文件并复测 |
| 38 归档备份 · 25 分钟 | 发布前为稳定版本准备回退包 | 核对隐藏文件和按需加载的脚本，创建压缩归档并检查成员路径 |
| 39 隔离恢复 · 25 分钟 | 订单脚本被误删，需要保留故障现场 | 在空目录解包，切换校验位置，分别请求隔离站和正式站 |
| 40 恢复实战 · 30 分钟 | 两份备份中有一份也缺少订单脚本 | 自由收集四项证据，挑选恢复点，验证副本并切换正式入口 |
| 41 计划任务 · 20 分钟 | 每天凌晨两点自动备份 | 读懂 crontab 时间字段，安装候选表并保留旧任务 |
| 42 执行环境 · 25 分钟 | 手动能跑，定时任务却找不到程序 | 检查 PATH、程序位置和精简环境下的回放结果 |
| 43 系统计时器 · 25 分钟 | 维护期间关机，如何补跑备份 | 查看日历、激活 timer、试运行一次性 service |
| 44 巡检实战 · 30 分钟 | 任务显示成功，备份却过期三天 | 对齐时间、日志、库存和磁盘，修复后验收副本 |
| 45 用户与组 · 20 分钟 | 已分配发布组，旧会话仍无权写入 | 区分账户记录与实际进程组列表 |
| 46 限定授权 · 20 分钟 | 值班账户仅能重启指定服务 | 核对委派范围、目标命令、进程和版本 |
| 47 文件 ACL · 25 分钟 | 有读权限条目却无法查看报表 | 检查掩码与有效权限，评估并验证单文件变更 |
| 48 服务身份实战 · 30 分钟 | 开发者能读配置，服务返回 503 | 结合进程、单元、日志和 ACL 定位服务身份 |
| 49 SSH 身份 · 25 分钟 | 已登记身份仍不能非交互登录 | 核对别名、代理身份和远端执行账户 |
| 50 SSH 配置 · 20 分钟 | 端口设置被通用规则影响 | 展开实际连接配置，检查规则顺序和目标节点 |
| 51 单文件传输 · 20 分钟 | 上传版本标记到远端暂存区 | 核对 scp 参数、方向、端口，读回远端文件 |
| 52 同步实战 · 30 分钟 | 同步显示完成，订单脚本却放错层级 | 比较 rsync 两种源路径的预演结果，再同步并复查 |
| 53 负载均衡 · 25 分钟 | 同一入口间歇性 502 | 对照节点健康与请求记录，临时摘除故障节点 |
| 54 跨域预检 · 25 分钟 | OPTIONS 返回 204，页面仍报跨域错误 | 核对来源、方法、自定义头和实际 GET 响应 |
| 55 实时推送 · 25 分钟 | 列表正常，WebSocket 握手失败 | 对照代理两端的升级头、101 状态和业务事件 |
| 56 限流实战 · 30 分钟 | 四张卡片同时请求，三条被限流 | 比较瞬时容量和长期速率，按相同条件复测 |
| 57 数据库连接 · 25 分钟 | 3306 有监听，应用仍连接失败 | 比较 Unix 套接字和 TCP，核对目标库和端口 |
| 58 慢查询 · 25 分钟 | 只取十个订单，接口仍耗时 1.5 秒 | 关联应用日志、慢日志、执行计划和现有索引 |
| 59 联合索引 · 25 分钟 | 如何减少订单列表查询的检查行数 | 比较索引列序、访问方式、估算与实际检查行数 |
| 60 数据库恢复实战 · 30 分钟 | 从单表备份中找回订单 | 核对源表和空目标，隔离导入，对比汇总并抽查单行 |

共 15 个阶段、60 章、461 个任务（423 条命令练习和 38 次判断或方案选择），每章末尾有 1 道小测。点左上角的目录按钮查看全部课程、各阶段通关数和当前章节，窄屏也可以用分组下拉框切换。

使用原浏览器和原地址，旧版全部通关后首次加载新版会进入第一个新增章节。已通关 36 章时从第 37 章继续，已通关 40 章时从第 41 章继续。中途学习保留原章节和步骤。更早的 24 章版本中，第 10–24 章顺延为第 18–32 章，已全部通关的用户从第 10 章继续。

- 先自己试，卡住时展开「查看提示」核对命令和选项含义。点示例只填入命令，按回车才执行。完成后仍可回看每步的提示、示例和讲解。
- 输入 `help` 或点「命令速查」查看支持的用法。上下箭头浏览历史，清屏保留进度。
- 浏览器 localStorage 按站点地址保存章节、目录、任务和小测进度。刷新会清空命令历史和输出。「重置」只影响当前章节。

## 范围

终端在浏览器内解释有限的 Linux 命令，目录、文件内容和 Nginx 日志都是教学样例。命令不会发给本地服务，也不会读取或修改电脑上的练习目录。无需联网、账号或真实服务器。

模拟器只支持速查表列出的常见用法。grep 按普通文本匹配，ls -l 的元数据为模拟值。没有真实的 Bash、Nginx 进程、通配符展开或完整权限模型。

- 第 3 章只支持练习中的两份配置。复制后可以用 cat 查看新内容，重载前订单页仍返回 404。nginx -t 演示预设的检查结果，不提供任意配置校验。重载后可额外请求 /assets/missing.js，观察缺失资源与前端路由的区别。
- 第 4 章从已启用路由回退的场景开始，模拟工作进程属于 www-data 组，父目录均可通行。修改只针对 theme.css，支持 g+r、640 或 0640。
- 第 5 章只模拟 orders-api 服务及相关监听信息。启动后可对比 `systemctl status orders-api` 和 `ss -ltnp | grep 3100` 中的进程号。错误日志保留历史记录，验证恢复时需要重新请求接口。命令含义可查 [ss 手册](https://man7.org/linux/man-pages/man8/ss.8.html) 和 [systemctl 手册](https://man7.org/linux/man-pages/man1/systemctl.1.html)。
- 第 18 章的容量和目录大小来自教学快照，模拟清理只移除项目的构建缓存。练习中的 `npm run clean:cache` 仅对虚拟项目有效，不要在本机项目中照搬。对照 [df](https://man7.org/linux/man-pages/man1/df.1.html)、[du](https://man7.org/linux/man-pages/man1/du.1.html) 和 [npm run](https://docs.npmjs.com/cli/v11/commands/npm-run/) 的说明复习。
- curl 仅在内存中模拟 portal.test、练习 IP 和本地容器端口的 HEAD 响应，第 25、26 章还支持指定的 GET 用法。修改操作按步骤开放，重置会恢复该章的场景。练习用的候选配置和文件权限只针对样例站点。

## 第 6–9 章 · 浏览器打不开目标 IP 时怎么查

四章分别模拟四次故障，复用示例地址。终端会随任务在客户端和服务器间切换，也可以点主机名复查。服务器视角已具备只读查询权限。选择正确方案后，练习场回放已审批的变更，再由原客户端复测。重置本章即可重现故障。

### 工作排查表

先在浏览器开发者工具的“网络”面板记录实际请求地址、端口、重定向、时间和错误。HTTP 和 HTTPS 默认端口分别是 80 和 443，预览站的 8080 必须显式写出。确认访问入口是服务器、负载均衡还是代理。依赖域名选择站点或校验证书时，直接访问 IP 可能得到不同结果。

| 现象 | 下一步 | 判断依据 |
| --- | --- | --- |
| 同事能打开，仅自己的浏览器打不开 | 比对同一地址、办公网、VPN、系统代理、浏览器代理和客户端出站规则 | 浏览器和命令行可能经过不同出口，记录各自路径 |
| 连接被拒绝 | 在服务器核对监听地址、端口、容器端口映射和主动拒绝策略 | 回环地址可用只能证明本机访问成功。看服务是否监听目标网卡 |
| 建连超时 | 从客户端选路查到办公出口、网络防火墙、云端和主机，按时间找正反向记录 | 超时不能单独定位丢包点。ping 测的是 ICMP，结果无法代替 TCP 端口测试 |
| 返回 403、404 或 502 | 核对响应来自哪个站点、代理或网关，关联同一时间的访问日志和错误日志 | 已有 HTTP 服务应答。分别参考第 4、3、5 章 |
| HTTPS 证书报错 | 对照浏览器实际域名、证书覆盖范围、有效期和服务端配置 | 参见第 27、28 章，保留证书校验 |

以下是实际工作中的只读检查示例。仅对获准排查的已知服务执行，地址和端口按实际入口替换。练习终端只支持各章提示中的命令子集。

**办公机**在 Windows PowerShell 中可用 [Test-NetConnection](https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection?view=windowsserver2025-ps) 查看 `TcpTestSucceeded`，用 [curl 的连接超时选项](https://curl.se/docs/manpage.html#--connect-timeout) 限制建连等待。Linux 客户端可用 `ip route get 192.0.2.20` 查看本机选路，并将下例中的 `curl.exe` 写成 `curl`。若站点不支持 HEAD，请结合浏览器的实际 GET 请求判断。

```powershell
Test-NetConnection 192.0.2.20 -Port 8080
curl.exe -I --connect-timeout 3 http://192.0.2.20:8080/
```

**Linux 服务器**先核对地址、进程和 TCP 监听范围，再分别请求回环地址和目标网卡地址。两次都成功时，仍要从原客户端验证跨主机路径。

```sh
ip -br addr
ss -ltnp
curl -I --connect-timeout 3 http://127.0.0.1:8080/
curl -I --connect-timeout 3 http://192.0.2.20:8080/
```

**防火墙和网络边界**按实际管理工具选查。无查询权限时请管理员提供对应时段的规则和记录。

| 策略层 | 查什么 |
| --- | --- |
| [firewalld](https://firewalld.org/documentation/man-pages/firewall-cmd.html) | 用 `firewall-cmd --get-active-zones` 确认入口网卡和来源绑定。以 public 为例，比较 `firewall-cmd --zone=public --list-all` 和加上 `--permanent` 的结果。检查服务、协议、端口和富规则，单查 `--query-port=8080/tcp` 会漏掉其他放行方式 |
| [UFW](https://manpages.debian.org/bookworm/ufw/ufw.8.en.html) | 用 `ufw status verbose` 看默认策略，`ufw status numbered` 看方向、来源和顺序。留意先命中的网段拒绝是否覆盖单地址例外 |
| [iptables](https://man7.org/linux/man-pages/man8/iptables.8.html) 与 [nftables](https://netfilter.org/projects/nftables/manpage.html) | 用 `iptables -L INPUT -n -v --line-numbers` 或 `nft list ruleset` 确认实际的链和跳转，比较复测前后计数变化。第 8 章的 `ufw-user-input` 属于该环境的 [iptables-nft 后端](https://man7.org/linux/man-pages/man8/xtables-nft.8.html)，其他系统的链名和后端可能不同 |
| 办公网和云端 | 核对客户端出站、办公出口地址转换、跨网段访问策略和目标绑定。第 9 章采用 AWS VPC 的[有状态安全组](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)和[无状态子网 ACL](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html)模型。回包的目标是转换后的源端口，[临时端口范围](https://docs.aws.amazon.com/vpc/latest/userguide/custom-network-acl.html)按实际环境确认 |

### 交给运维或网络同事的工单模板

```text
复现时间与时区、影响范围、是否能稳定复现
客户端所在网络、代理或 VPN、原始源地址、转换后出口地址和端口
目标域名或 IP、协议、目标端口、路径（移除敏感参数）
浏览器错误、TCP 测试、HTTP 状态、响应站点标识
服务器监听地址、回环与网卡测试结果、对应时段日志
策略绑定对象、方向、匹配规则编号、请求与回包结果、待确认环节
申请范围、负责人、审批与到期时间、回退方案
原客户端复测时间、实际页面与关键资源结果、其他来源的限制是否仍生效
```

只申请业务所需的来源、目标、协议和端口。保留已有访问限制，避免关闭防火墙排障。共享记录前移除 Cookie、令牌和其他敏感信息。

## 第 10–17 章 · 网络排查进阶与实战

七章引导练习采用彼此独立的教学网络，主机地址会复用。每次先看当前章节的地址、前缀和审批条件。所有请求、环境变量和网络记录都来自模拟数据。

- **先核对路径。** 第 10–12 章在同一张主路由表中比较目的前缀。用 [ip route](https://man7.org/linux/man-pages/man8/ip-route.8.html) 核对实际出口，再对比 [ping](https://man7.org/linux/man-pages/man8/ping.8.html) 回显与 HTTP 响应。
- **再对照客户端。** 第 13 章按顺序读取练习终端的三个[代理变量](https://everything.curl.dev/usingcurl/proxies/env.html)。第 14 章对比 DNS 答案和 [getent](https://man7.org/linux/man-pages/man1/getent.1.html) 返回的系统地址，结合 [nsswitch.conf](https://man7.org/linux/man-pages/man5/nsswitch.conf.5.html) 判断查询顺序。
- **还原请求经过的节点。** 第 15 章用已导出的 [TCP](https://www.rfc-editor.org/rfc/rfc9293.html) 握手和请求时间线定位等待阶段。第 16 章用[地址与端口转换](https://www.rfc-editor.org/rfc/rfc3022.html)记录核对外部入口和实际监听。
- **第 17 章可直接挑战。** 手动切换主机，自行决定先查哪一项。用 `ls` 找服务器提供的记录。需要帮助时再展开单项提示。每份证据只计一次，刷新会保留已收集的项目。四项齐全后才能提交判断。模拟处置只改变当前策略和新的请求，历史日志保持不变。

## 第 19、20 章练习说明

练习目录是 `/srv/release/portal`。两章都在网页终端中完成，无需在电脑上创建目录、安装 Bash 或启动真实站点。

- 第 19 章从空的 `check.sh` 开始。按步骤用 `echo` 写入指定的三行。写错时先看反馈，再用 `cat check.sh` 核对已保存的内容。运行脚本后紧接着输入 `echo $?`。若中途执行了其他命令，请重新运行检查脚本，再读取退出状态。可对照 [Bash 手册](https://man7.org/linux/man-pages/man1/bash.1.html) 复习位置参数、重定向和条件执行。
- 第 20 章自带完整的检查脚本和 `deploy.sh`。模拟站点以 `current` 链接为静态根目录，可用 `readlink current`、`ls -l current` 和 `cat current/index.html` 交叉确认。脚本使用 GNU [ln](https://man7.org/linux/man-pages/man1/ln.1.html) 和 [mv](https://man7.org/linux/man-pages/man1/mv.1.html) 的选项，在同一目录内切换链接。练习只演示单次发布，不处理并发发布和缓存失效。
- 模拟器只识别课程指定的脚本、写入行和版本目录，不执行任意命令。脚本内容和版本链接随步骤恢复，第 19 章还在本地保存上一条命令的模拟退出状态及检查目标。重置本章可从头练习。

通关后想一想，若订单页还依赖其他按需加载的文件，只检查首页和主脚本会漏掉哪些风险？试着把构建产物清单、关键页面访问和回滚验证分别安排到发布前后。

## 第 21、22 章练习说明

两章都在网页终端中完成。模拟器不会调用本机 Docker、拉取镜像或监听 8080 端口。

- 第 21 章从 `/srv/docker/portal` 开始。对照 `.dockerignore` 和 `site.conf`，先判断哪些文件能参与构建、网页要放在哪个目录，再写入三行 Dockerfile。可随时用 `cat Dockerfile` 核对内容。构建后用 `docker image ls portal` 查看镜像。可对照 Docker 的[构建上下文](https://docs.docker.com/build/concepts/context/)和 [Dockerfile 指令](https://docs.docker.com/reference/dockerfile/)复习。
- 第 22 章自带 `portal:1.0` 模拟镜像。按[端口映射](https://docs.docker.com/reference/cli/docker/container/run/)将本机 8080 映射到容器的 80 端口，分别请求订单页和脚本，再核对[容器日志](https://docs.docker.com/reference/cli/docker/container/logs/)。本地仅保留最近 20 条模拟访问记录，刷新后可继续查看。若日志中缺少目标请求，可重新请求这两个地址。
- 停止容器前，试试 `curl -I http://127.0.0.1:8080/assets/missing.js`，与订单页的响应对比。停止后再请求一次，观察 404 和连接失败的区别。移除容器后，再用 `docker image ls portal` 检查镜像是否还在。

## 第 23、24 章练习说明

练习目录是 `/srv/compose/portal`。两章使用独立的模拟环境，网页终端扮演宿主机。所有请求都在浏览器内处理，无需安装 Docker Compose。

- 第 23 章先读 `compose.yaml`，用 [docker compose config --services](https://docs.docker.com/reference/cli/docker/compose/config/) 查看配置中声明的服务，再对比启动前后 `docker compose ps` 的输出。浏览器通过本机 8080 端口访问 web，web 通过 [Compose 默认网络](https://docs.docker.com/compose/how-tos/networking/)访问 api:3100。试着对比两个服务的日志，看看哪些请求到达了后端。用 [docker compose down](https://docs.docker.com/reference/cli/docker/compose/down/) 回收本章的容器和默认网络。
- 第 24 章自带运行中的 web 和 api。先请求 `/api/orders/42`，再对照 `docker compose logs web` 和 `docker compose logs api` 中的路径。比较 [proxy_pass](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass) 指令末尾有无斜杠时的转发规则。复制配置后用 [docker compose exec](https://docs.docker.com/reference/cli/docker/compose/exec/) 在 web 内[检查并重载 Nginx](https://nginx.org/en/docs/switches.html)。复测时保持请求地址不变。
- 仅模拟课程指定的项目、接口和两份配置。每章保留最近 20 次模拟请求，日志按服务筛选，刷新后可继续核对。查询参数和自定义路径不写入记录。第 23 章回收环境或重置本章会清空该章记录。

## 第 25、26 章练习说明

两章从 `/etc/nginx/conf.d` 开始，各自提供一份 `portal.conf` 和一份候选配置。复制文件后可以用 `cat portal.conf` 检查改动，只有完成配置检查和重载，模拟站点才使用新规则。

- 第 25 章用 `cat ~/browser-cache.txt` 查看教学快照，比较缓存时长、有效期和 ETag。用 [If-None-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-None-Match) 分别携带旧标签和当前标签，注意保留标签两侧的双引号。对照 [HTTP 缓存指南](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) 理解为什么入口需要重新验证，而内容变化就更换地址的脚本可以长期缓存。练习不会读取或清除真实浏览器缓存。
- 第 26 章用 GET 对比同一脚本在开启 [Nginx 动态 gzip](https://nginx.org/en/docs/http/ngx_http_gzip_module.html) 前后的传输结果。用 `-D -` 看响应头，`-o /dev/null` 丢弃正文，`-w '%{size_download}'` 查看下载的正文字节数。可对照 [curl 手册](https://curl.se/docs/manpage.html) 复习选项。样例中脚本从 240000 字节压缩到 72000 字节，节省 70%。这些数字是模拟数据，真实项目的压缩效果取决于文件内容和配置。
- 课后可以比较 `curl -I --compressed http://portal.test/assets/app.6f2c.js` 和 `curl -s --compressed -D - -o /dev/null http://portal.test/assets/app.6f2c.js`。本章模拟的动态 gzip 过滤器会跳过 HEAD 请求，判断是否实际压缩要看 GET 结果。

## 第 27、28 章练习说明

两章只使用模拟站点 `portal.test`，地址取自 [RFC 5737 文档示例网段](https://www.rfc-editor.org/rfc/rfc5737.html)。操作不会发出 DNS 查询、建立 TLS 连接、读取真实证书或重载本机服务。

- 第 27 章从 `/home/dev` 开始，先读迁移记录。用 [dig](https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility) 比较默认解析器与指定权威服务器的回答。用 [curl --resolve](https://curl.se/docs/manpage.html#--resolve) 临时指定本次请求的地址，然后去掉该选项再请求。模拟器只在完成 `sleep 120` 时推进时钟，立即跳过剩余的 120 秒。真实终端中的 sleep 会等待，这个时长仅适用于本次模拟快照。
- 第 28 章从 `/etc/nginx/conf.d` 开始，时间固定为 2026 年 12 月 14 日 08:00 UTC。用 [openssl x509](https://docs.openssl.org/3.5/man1/openssl-x509/) 查看磁盘证书，再用 [openssl s_client](https://docs.openssl.org/3.5/man1/openssl-s_client/) 取得新连接收到的证书。示例选项按 OpenSSL 3.5 编写。模拟的 [Nginx HTTPS 配置](https://nginx.org/en/docs/http/configuring_https_servers.html) 只有一个站点，证书文件已更新。练习不包含真实私钥，也不执行证书签发或续期。
- 验收时保留原域名和证书校验。第一次请求的 [curl 退出码 60](https://curl.se/libcurl/c/libcurl-errors.html) 表示证书验证失败，具体原因见错误文本。重载后重新读取线上证书，并用相同的 HTTPS 请求复测。模拟器仅演示本次过期故障，不进行真实的证书链验证。

## 第 29、30 章练习说明

两章都从 `/var/log/nginx` 开始。先用 `cat format.txt` 确认字段。两份访问日志各有 16 行，采用为教学简化的格式，列号只适用于这组样本。

- 第 29 章用 `awk '{print $4}' performance.log` 取出状态码，分别接上 `| uniq -c` 和 `| sort | uniq -c`，比较两次结果。[uniq](https://man7.org/linux/man-pages/man1/uniq.1.html) 只合并相邻的重复行。计数后再用 [sort -nr](https://man7.org/linux/man-pages/man1/sort.1.html) 按次数从高到低排列。
- 第 30 章把至少 1 秒的请求作为慢请求。第 5 列是 [Nginx 请求总耗时](https://nginx.org/en/docs/http/ngx_http_log_module.html#log_format)，第 6 列是[上游响应耗时](https://nginx.org/en/docs/http/ngx_http_upstream_module.html#var_upstream_response_time)，均以秒计。样例中每条记录最多涉及一次上游请求。用第 7 列的编号关联 `orders.log`，其中 `query_ms` 以毫秒计。最后用相同命令比较 `performance.log` 与 `after.log`，不修改任何文件。
- 模拟终端仅支持按空白分列、单个字段条件和 `print` 字段列表。数字支持常用比较，双引号字符串支持相等和不等判断。排序按文本或行首数字比较。练习不会执行任意 awk 程序，也不读取电脑上的真实日志。

## 第 31、32 章练习说明

两章从模拟项目 `/srv/bench/portal` 开始，各自提供两轮运行期间的快照。先记录原始数据，读过 `package.json` 后再运行对应脚本，用相同的命令复测。刷新会保留当前快照，重置本章可回到第一轮。

- 第 31 章用 [nproc](https://man7.org/linux/man-pages/man1/nproc.1.html) 和 [uptime](https://man7.org/linux/man-pages/man1/uptime.1.html) 对照可用处理单元数与平均负载。用 [top](https://man7.org/linux/man-pages/man1/top.1.html) 看空闲比例，再用 [ps](https://man7.org/linux/man-pages/man1/ps.1.html) 从工作进程找到父进程及其启动参数。运行 `npm run bench:cpu` 后，对比并发数、空闲时间和负载。真实项目还需记录构建总时长和服务延迟。
- 第 32 章比较 [free](https://man7.org/linux/man-pages/man1/free.1.html) 的 free 和 available 两列。用 [vmstat](https://man7.org/linux/man-pages/man8/vmstat.8.html) 查看换页速率时，注意区分第一行的历史平均值与后两行的间隔采样。运行 `npm run bench:memory` 后复测，观察交换空间仍有占用时，当前换页速率能否为零。
- 两条 npm 脚本只存在于网页终端的模拟项目中。练习不运行真实构建、不读取主机进程，也不修改系统配置。top、ps、vmstat 仅展示教学所需的部分字段和进程。模拟采样立即返回，数据不随真实时间变化。

## 第 33–36 章 · 服务管理与排障

四章各自模拟一台预览主机，服务名为 `portal-preview`，也可写成 `portal-preview.service`。所有管理操作仅改变本章的教学状态，不调用真实 systemd，不读写本机服务文件。日志和限速窗口按练习步骤回放。

- 第 33 章先读 [systemctl](https://man7.org/linux/man-pages/man1/systemctl.1.html) 的 status 和 cat 输出。单独执行 enable 后先查 is-active，再执行 start，观察启用状态和运行状态分别在什么时候改变。
- 第 34 章用 [journalctl](https://man7.org/linux/man-pages/man1/journalctl.1.html) 的 `-u portal-preview` 限定服务，比较 `-b -1` 与 `-b`。只看最后两行可能截掉应用报错。先查完整时间线，恢复后再用 `-n 2` 核对最新启动记录。
- 第 35 章分别在重读单元前后执行 `systemctl show -p WorkingDirectory portal-preview`，对比同一时刻的 `curl -I http://127.0.0.1:5173/`。检查服务重启后哪个响应头发生了变化。
- 第 36 章可按任意顺序取证。记录失败结果、最早的应用错误、监听进程号和响应站点。排除端口冲突后再重置失败计数，启动并用同一组证据验收。

## 第 37–40 章 · 备份与恢复

四章都从 `/srv/recovery` 开始，各有独立的教学现场。可直接进入任意章节，无需先在上一章生成备份。练习使用预先计算的样例摘要和模拟归档成员，文件内容按 UTF-8 编码并以换行结束。不会操作真实压缩包、发布目录或网络入口。

- 第 37 章用 [sha256sum](https://man7.org/linux/man-pages/man1/sha256sum.1.html) 比较单个文件的摘要，再执行 `sha256sum -c SHA256SUMS` 逐项检查。保留构建系统提供的原清单，重新同步后用它复测。
- 第 38 章用 [GNU tar](https://man7.org/linux/man-pages/man1/tar.1.html) 的 `-czf` 把整个 dist 目录打包，用 `-tzf` 查看成员。对比 `ls dist` 和 `ls -la dist`，找出归档中的隐藏版本标记，检查订单脚本是否也在包中。
- 第 39 章用 `tar -xzf backups/portal-0900.tar.gz -C restore` 在空目录解包。进入 restore 后执行 `sha256sum -c ../SHA256SUMS`，再对照隔离站与正式站的响应。刷新时保留当前工作目录，迷路时可用 `pwd` 确认位置。
- 第 40 章比较两个时间点的归档。核对入口脚本和按需加载的模块，选择恢复点。切换后回到正式站复测原始请求和订单深链，保留故障目录供复盘。

## 第 41–60 章 · 五组值班练习

各章从独立的 `/srv/workshop/` 子目录开始，输入 `help` 或点击「命令速查」查看本章用法。命令读取教学快照，修改仅在对应步骤回放。第 44、48、52、56、60 章可先按任意顺序收集四项证据，再选择处置方案或执行恢复。无需真实账号、私钥、数据库或远程连接。不要在模拟终端输入凭据。

- **第 41–44 章** 从 [crontab](https://man7.org/linux/man-pages/man5/crontab.5.html) 的时间字段和环境变量开始，比较 [systemd.timer](https://man7.org/linux/man-pages/man5/systemd.timer.5.html) 的下次触发时间、服务执行结果和最新备份时间。
- **第 45–48 章** 比较当前身份与账户记录，检查限定授权。结合 [ACL 掩码](https://man7.org/linux/man-pages/man5/acl.5.html) 和 [systemd 进程身份](https://man7.org/linux/man-pages/man5/systemd.exec.5.html) 判断真正读取文件的进程具有什么权限。
- **第 49–52 章** 先核对 [SSH 配置](https://man.openbsd.org/ssh) 和远程账户，再用 [scp](https://man.openbsd.org/scp) 传输单个文件。用 [rsync](https://download.samba.org/pub/rsync/rsync.1) 比较源路径 dist 和 dist/ 的预演结果，再核实远端文件层级。
- **第 53–56 章** 分别检查上游、[跨域预检](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)、[WebSocket 升级头](https://nginx.org/en/docs/http/websocket.html)和[请求限流](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)。选择变更后先检查配置，再重载并按原条件复测。配置片段和探针都是演练数据。
- **第 57–60 章** 在模拟 MySQL 8.4 环境中对比[连接协议](https://dev.mysql.com/doc/refman/8.4/en/connecting.html)、[慢日志](https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html)和 [EXPLAIN](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html)。仅支持课内列出的 SQL 和 [mysqldump](https://dev.mysql.com/doc/refman/8.4/en/mysqldump.html) 用法。最后一章用独立的三行样例表回放单表导出和隔离导入，验收记录数、最大编号、金额合计与指定订单。

## 项目架构

```text
package.json           启动与测试脚本
server.js              只向 127.0.0.1 提供页面和静态资源
index.html             练习区、终端和对话框结构
src/
  app.js               处理输入、渲染结果、切换章节和保存进度
  lessons.js           章节、任务、提示、判题条件和小测
  connectivity.js      IP 访问与防火墙场景、方案选择和复测判题
  field.js             网络进阶课程和自由取证实战
  paths.js             模拟客户端选路、回显、代理、解析和不同入口的响应
  access.js            模拟客户端、服务器、端口监听与分层策略
  reports.js           访问日志统计与慢请求练习、管道判题
  diagnostics.js       CPU 负载与内存压力练习、提示和复测判题
  resources.js         模拟主机资源、进程列表和两轮构建快照
  service.js           服务管理引导练习和重启故障自由排查
  systemd.js           模拟单元状态、启动日志、预览进程和响应版本
  recovery.js          发布校验、归档备份、隔离恢复和自由取证实战
  archive.js           模拟发布文件、摘要清单、归档成员和入口切换
  practice.js          现场任务、命令参数匹配、状态变化与判题
  workshops.js         汇总五组课程、虚拟文件和速览
  schedule.js          定时任务、执行环境和备份巡检
  identity.js          账户、委派权限、ACL 和服务身份
  remote.js            SSH 配置、远程传输和同步验收
  gateway.js           上游、跨域、实时推送和限流
  database.js          MySQL 连接、查询计划与隔离恢复
  tasks.js             渲染当前任务和已完成步骤的提示
  files.js             虚拟文件树、站点配置和日志数据
  lab.js               根据任务进度重建站点状态，模拟响应头、配置操作和权限变化
  operations.js        模拟服务状态、端口、文件系统容量和构建脚本
  release.js           模拟逐行写入、退出状态、版本链接和发布响应
  docker.js            模拟镜像构建、容器状态、端口映射和访问日志
  compose.js           模拟项目生命周期、按服务查看日志、接口转发和配置重载
  delivery.js          模拟条件请求、缓存响应头、动态压缩协商和传输字节数
  network.js           模拟 DNS 回答、单次地址指定、证书检查和 HTTPS 访问
  text.js              模拟 awk 字段筛选、sort 排序和 uniq 相邻计数
  shell.js             解析命令、解析路径、执行管道、返回结构化结果
  visuals.js           本地图标和像素插画
  style.css            桌面双栏、窄屏单栏与终端放大布局
test/lab.test.js       通关、等价写法、错误处理和判题边界
test/practice.test.js  现场隔离、取证顺序、变更限制与复测结果
```

执行流程为 `app.js → labFor(lesson, step, previous, requests, host) → execute(line, cwd, lab) → task.check(result) → 更新界面与进度`。命令层不依赖 DOM。刷新时根据章节和步骤重建文件和服务状态，另行恢复脚本退出状态和容器访问记录。

## 如何扩章

1. 在 `src/files.js` 增补练习文件，父目录会自动生成。使用教学数据，避免放入真实日志。
2. 在 `src/lessons.js` 追加章节，设置唯一 id、icon、起始目录、任务和小测。命令任务的 example 要能从上一步结束的位置执行，check 应同时核对操作对象与结果。方案选择任务设置 choices、correct 和 check。 新阶段在 groups 中登记首章 id。
3. 复用现有命令。通用命令在 `src/shell.js` 中扩展，场景命令及状态变化在 `src/lab.js` 中扩展。同步更新速查说明和失败用例。
4. 执行 `node --test`。通关测试会自动遍历每章的示例命令。再在浏览器检查提示、进度恢复和重置。

后续可继续练习 Redis 缓存、持久化和连接排查。
