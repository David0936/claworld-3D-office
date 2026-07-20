# 3D 资产说明

## 现役模型

网页只加载：

```text
public/office-assets/models/claworld-office-optimized.glb
```

该文件由 `chloe-claworld-office-3.glb` 使用 glTF Transform 4.2.1 和 Meshopt 压缩生成，保留白色模型外观，大小约 35 MB。

生成命令：

```bash
npx -y @gltf-transform/cli@4.2.1 optimize \
  input.glb \
  public/office-assets/models/claworld-office-optimized.glb \
  --compress meshopt \
  --meshopt-level high \
  --simplify false \
  --palette false \
  --texture-compress false
```

## 历史资产

本地 `legacy/model-variants/` 保存了未压缩模型和旧版本；`legacy/static-viewer/` 保存旧的静态查看器。它们不参与运行，也被 `.gitignore` 排除。

如需发布新的模型版本：

1. 从确认过外观的源模型生成压缩文件。
2. 确保 `public/office-assets/models/` 只保留一个现役模型。
3. 更新 `src/lib/office-scene-layout.ts` 中的 URL 和缓存版本。
4. 运行 `npm run check`。
5. 在 `/office` 完成视觉验收。
