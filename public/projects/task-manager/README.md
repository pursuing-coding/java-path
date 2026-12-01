# 本地任务管理器

用第 24 关的思路处理输入和边界，再增加文件保存和可重复运行的测试。

## 运行

使用 JDK 25，在解压出的 task-manager 目录执行。启动时会读取随包提供的两条样例。

```sh
java src/main/java/Main.java list
java src/main/java/Main.java add "复习集合"
java src/main/java/Main.java done 3
java src/main/java/Main.java list
```

最后一条结果里，第 3 项应显示「已完成」。再次启动时，状态仍从 data/tasks.tsv 中读回。一次执行一条命令。

## 跑测试

安装 Maven 后，在同一目录运行 `mvn test`。测试使用独立的临时数据文件，覆盖空数据、重新打开后的保存状态、不存在的编号、空标题和损坏的数据文件。

- Main 负责读命令和打印结果。
- Task 描述一条任务。
- TaskStore 负责加载和保存任务。
- TaskStoreTest 检查存储行为。

## 自己加一个功能

实现 `pending` 命令，只显示未完成的任务。先用样例记录预期结果，再为筛选写一条测试。修改代码后，重跑 `mvn test`，最后在终端用 `pending` 检查输出。再试一次空数据。
