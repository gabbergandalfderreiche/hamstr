# Deploys Turbo v2 (adds withdrawInKind: exit as WETH + cbBTC without oracle) next to the live v1.
#
#   powershell -ExecutionPolicy Bypass -File contracts\script\deploy-turbo-v2-mainnet.ps1
#
# The old vault stays where it is and is recorded as turboVaultV1 in contracts/deployments/8453.json,
# so the app can still let people withdraw from it. Signs with the encrypted Foundry keystore
# "hamstr-deployer" (asks for its password). Nobody's funds are moved by this script.
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

$forge = Join-Path $env:USERPROFILE ".foundry\bin\forge.exe"
$deployer = "0x1FB9c031D446BF392ea3D92ffB22de90819F711B"

$env:TURBO_CAP = "500000000000000000"        # 0.5 ETH in total
$env:TURBO_USER_CAP = "200000000000000000"   # 0.2 ETH per address
$env:TURBO_HALF_WIDTH_TICKS = "800"          # range about +/- 8 %

Write-Host ""
Write-Host "Hamstr TURBO v2 deployment to Base mainnet (high risk)" -ForegroundColor Red
Write-Host "  New           : withdrawInKind - exit as WETH + cbBTC, no oracle, works while paused"
Write-Host "  Limits        : 0.5 ETH total / 0.2 ETH per address"
Write-Host "  Admin         : existing timelock (2 days), guardian = Phantom, keeper = $deployer"
Write-Host "  Old Turbo     : stays live for withdrawals, saved as turboVaultV1"
Write-Host ""
$answer = Read-Host "Type TURBO2 to send the transactions"
if ($answer -ne "TURBO2") { Write-Host "Cancelled."; exit 1 }

& $forge script script/DeployTurbo.s.sol --rpc-url https://mainnet.base.org --broadcast --account hamstr-deployer --sender $deployer
if ($LASTEXITCODE -ne 0) { Write-Host "Deployment failed." -ForegroundColor Red; exit $LASTEXITCODE }

Write-Host ""
Write-Host "Done. Turbo v2 added to contracts/deployments/8453.json - tell Claude it's deployed." -ForegroundColor Green
