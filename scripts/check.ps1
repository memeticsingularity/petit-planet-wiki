# 本地验收：后端接口测试 + 前端类型检查与生产构建。
# 用法（仓库根目录）：.\scripts\check.ps1
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root "backend\.venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
    throw "未找到后端虚拟环境：$python`n请先按 README 创建 backend/.venv 并安装依赖。"
}

Write-Host "==> 种子数据校验" -ForegroundColor Green
& $python (Join-Path $root "scripts\validate_seed.py")
if ($LASTEXITCODE -ne 0) { throw "seed.json 校验失败" }

Write-Host "==> 后端接口测试" -ForegroundColor Green
Push-Location (Join-Path $root "backend")
try {
    & $python -m pytest
    if ($LASTEXITCODE -ne 0) { throw "pytest 失败" }
}
finally {
    Pop-Location
}

Write-Host "==> 前端类型检查与构建" -ForegroundColor Green
Push-Location (Join-Path $root "frontend")
try {
    pnpm typecheck
    if ($LASTEXITCODE -ne 0) { throw "TypeScript 检查失败" }
    pnpm build
    if ($LASTEXITCODE -ne 0) { throw "前端构建失败" }
}
finally {
    Pop-Location
}

Write-Host "全部检查通过。" -ForegroundColor Green
