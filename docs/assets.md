# 3D 资产说明

## 现役模型

网页只加载：

```text
public/office-assets/models/claworld-office-20250606-compressed.glb
```

该文件来自已确认的 `20250606-claworld office-compressed.glb`，包含完整材质与 3 张内嵌纹理，大小约 24 MB。旧的无材质 GLB 已从现役资产目录删除。

## 历史资产

所有历史 GLB 已删除，项目内只保留上面的现役模型。`legacy/` 中的其他旧工具和静态查看器源码不参与运行，也被 `.gitignore` 排除。

如需发布新的模型版本：

1. 从确认过外观的源模型生成压缩文件。
2. 确保 `public/office-assets/models/` 只保留一个现役模型。
3. 更新 `src/lib/office-scene-layout.ts` 中的 URL 和缓存版本。
4. 运行 `npm run check`。
5. 在 `/office` 完成视觉验收。
