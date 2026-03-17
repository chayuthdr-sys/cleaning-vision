param (
    [Parameter(Mandatory=$false)]
    [string]$Username = "ubuntu",

    [Parameter(Mandatory=$false)]
    [string]$RemotePath = "/home/ubuntu/cleaning-vision",

    [Parameter(Mandatory=$false)]
    [string]$CommitMessage
)

# 1. Prompt for commit message if not provided
if (-not $CommitMessage) {
    $CommitMessage = Read-Host "Enter commit message"
    if (-not $CommitMessage) {
        $CommitMessage = "Update at $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    }
}

Write-Host "`n[1/3] Committing local changes..." -ForegroundColor Cyan
git add .
git commit -m "$CommitMessage"

Write-Host "`n[2/3] Pushing to GitHub (origin master)..." -ForegroundColor Cyan
git push origin master

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to push to GitHub. Aborting remote update."
    exit $LASTEXITCODE
}

Write-Host "`n[3/3] Updating remote server (172.26.10.199)..." -ForegroundColor Cyan
$RemoteCommand = "cd $RemotePath && git pull origin master && docker compose up -d --build"

Write-Host "Connecting as $Username..." -ForegroundColor Gray
ssh "${Username}@172.26.10.199" "$RemoteCommand"

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ Deployment completed successfully!" -ForegroundColor Green
    Write-Host "App URL: http://172.26.10.199:3002" -ForegroundColor Green
} else {
    Write-Error "Failed to update remote server. Check SSH connection and project path."
}
