# 数据契约冻结声明（pphn-workbench）

- **冻结基准**：`schema/0001_initial.sql`
- **SHA-256**：`42af9fc2874c417539b280a5f43d7d7557e84a80f3bc652e34b6d7893ad1806e`
- **迁移纪律**：只增不改，所有结构变更均以增量迁移文件追加；严禁出现 `diagnosis`、`risk_level`、`eligible` 等判读类列名。
