# 3D 资产说明

## 现役模型

网页只加载：

```text
public/office-assets/models/claworld-office-20250606-latest.glb
```

该文件由最新源模型 `20250606-claworld office.glb` 生成，保留有效材质与内嵌纹理，并使用 Meshopt 做网页压缩，大小约 31 MB。186 MB 的源文件不进入仓库，旧的现役 GLB 已删除。

生成命令：

```bash
npx -y @gltf-transform/cli optimize \
  "20250606-claworld office.glb" \
  public/office-assets/models/claworld-office-20250606-latest.glb \
  --compress meshopt \
  --meshopt-level high \
  --simplify false \
  --palette false \
  --texture-compress false
```

## 历史资产

所有历史 GLB 已删除，项目内只保留上面的现役模型。`legacy/` 中的其他旧工具和静态查看器源码不参与运行，也被 `.gitignore` 排除。

如需发布新的模型版本：

1. 从确认过外观的源模型生成压缩文件。
2. 确保 `public/office-assets/models/` 只保留一个现役模型。
3. 更新 `src/lib/office-scene-layout.ts` 中的 URL 和缓存版本。
4. 运行 `npm run check`。
5. 在 `/office` 完成视觉验收。
