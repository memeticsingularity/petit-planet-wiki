# 启动万象手账：按需拉起后端 / 前端，然后打开默认浏览器。
# 桌面快捷方式会以隐藏窗口方式调用本脚本。
param(
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$python = Join-Path $backend ".venv\Scripts\python.exe"
$siteUrl = "http://127.0.0.1:5173/"
$healthUrl = "http://127.0.0.1:8000/api/v1/health"

# 优先使用华为浏览器；找不到时退回系统默认浏览器。
$huaweiBrowserCandidates = @(
    "D:\Program Files\Huawei\Browser\HuaweiBrowser.exe",
    (Join-Path $env:ProgramFiles "Huawei\Browser\HuaweiBrowser.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Huawei\Browser\HuaweiBrowser.exe"),
    (Join-Path $env:LOCALAPPDATA "Huawei\Browser\HuaweiBrowser.exe")
)
$huaweiBrowser = $huaweiBrowserCandidates |
    Where-Object { $_ -and (Test-Path -LiteralPath $_) } |
    Select-Object -First 1

function Show-ErrorPopup {
    param([string]$Message)
    try {
        $shell = New-Object -ComObject WScript.Shell
        $shell.Popup($Message, 0, "星布谷地 · 万象手账", 16) | Out-Null
    }
    catch {
        Write-Host $Message
    }
}

function Test-Endpoint {
    param([string]$Url)
    try {
        $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
        return $response.StatusCode -ge 200 -and $response.StatusCode -lt 400
    }
    catch {
        return $false
    }
}

function Wait-Endpoint {
    param(
        [string]$Url,
        [int]$TimeoutSeconds = 45
    )
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Endpoint -Url $Url) { return $true }
        Start-Sleep -Milliseconds 800
    }
    return $false
}

# 使用 .NET Process 而不是 Start-Process：Windows PowerShell 5.1 的
# Start-Process 在某些机器上会等待被启动的子进程，导致快捷方式一直挂着。
function Start-HiddenProcess {
    param(
        [string]$FilePath,
        [string]$Arguments,
        [string]$WorkingDirectory
    )
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $FilePath
    $startInfo.Arguments = $Arguments
    $startInfo.WorkingDirectory = $WorkingDirectory
    $startInfo.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    [System.Diagnostics.Process]::Start($startInfo) | Out-Null
}

try {
    if (-not (Test-Path -LiteralPath $python)) {
        throw "未找到后端虚拟环境：$python`n请先在 backend 目录按 README 安装依赖。"
    }
    if (-not (Test-Path -LiteralPath (Join-Path $frontend "node_modules"))) {
        throw "未找到前端依赖：$frontend`n请先在 frontend 目录执行 pnpm install。"
    }

    $logDir = Join-Path $backend "var"
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null

    if (-not (Test-Endpoint -Url $healthUrl)) {
        $apiLog = Join-Path $logDir "api-server.log"
        $apiCommand = '/d /s /c ""' + $python +
            '" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 >> "' +
            $apiLog + '" 2>&1"'
        Start-HiddenProcess -FilePath $env:ComSpec -Arguments $apiCommand -WorkingDirectory $backend

        if (-not (Wait-Endpoint -Url $healthUrl)) {
            throw "后端启动超时。请查看 backend\var\api-server.log。"
        }
    }

    if (-not (Test-Endpoint -Url $siteUrl)) {
        $pnpm = Get-Command pnpm.cmd -ErrorAction SilentlyContinue
        if (-not $pnpm) { $pnpm = Get-Command pnpm -ErrorAction SilentlyContinue }
        if (-not $pnpm) { throw "未找到 pnpm，请确认 Node.js / pnpm 已加入 PATH。" }

        $webLog = Join-Path $frontend ".dev-server.log"
        $webCommand = '/d /s /c ""' + $pnpm.Source +
            '" dev --host 127.0.0.1 --port 5173 >> "' +
            $webLog + '" 2>&1"'
        Start-HiddenProcess -FilePath $env:ComSpec -Arguments $webCommand -WorkingDirectory $frontend

        if (-not (Wait-Endpoint -Url $siteUrl)) {
            throw "前端启动超时。请查看 frontend\.dev-server.log。"
        }
    }

    if (-not $NoBrowser) {
        if ($huaweiBrowser) {
            $browserInfo = New-Object System.Diagnostics.ProcessStartInfo
            $browserInfo.FileName = $huaweiBrowser
            $browserInfo.Arguments = $siteUrl
            $browserInfo.UseShellExecute = $true
            [System.Diagnostics.Process]::Start($browserInfo) | Out-Null
        }
        else {
            # 没有安装华为浏览器时不要让快捷方式失效，退回默认浏览器。
            Start-Process $siteUrl
        }
    }
}
catch {
    Show-ErrorPopup $_.Exception.Message
    exit 1
}
