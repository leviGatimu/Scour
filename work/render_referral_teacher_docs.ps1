param([string[]]$Only = @())
$ErrorActionPreference = 'Stop'
$taskRoot = 'C:\Users\user\OneDrive\Documents\ChatGPT\Scout'
$taskManifest = Get-Content -LiteralPath (Join-Path $taskRoot 'work\Referral-Teacher-Document-QA\manifest.json') -Raw | ConvertFrom-Json
$taskWord = $null
$taskDocument = $null
try {
    $taskWord = New-Object -ComObject Word.Application
    if ($taskWord.Documents.Count -ne 0) { throw 'Isolated Word instance unexpectedly has open documents; no changes made.' }
    $taskWord.Visible = $false
    $taskWord.DisplayAlerts = 0
    foreach ($taskItem in $taskManifest) {
        if ($Only.Count -gt 0 -and [System.IO.Path]::GetFileNameWithoutExtension($taskItem.word) -notin $Only) { continue }
        [System.IO.Directory]::CreateDirectory($taskItem.qa) | Out-Null
        $taskDocument = $taskWord.Documents.Open($taskItem.word, $false, $true)
        $taskDocument.Repaginate()
        $taskPdf = Join-Path $taskItem.qa 'render.pdf'
        $taskDocument.ExportAsFixedFormat($taskPdf, 17)
        $taskDocument.Close(0)
        [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($taskDocument) | Out-Null
        $taskDocument = $null
        Write-Output ([System.IO.Path]::GetFileName($taskItem.word) + ' exported')
    }
} finally {
    if ($null -ne $taskDocument) { $taskDocument.Close(0); [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($taskDocument) | Out-Null }
    if ($null -ne $taskWord) { $taskWord.Quit(0); [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($taskWord) | Out-Null }
}
& 'C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' (Join-Path $taskRoot 'work\verify_referral_teacher_docs.py')
if ($LASTEXITCODE -ne 0) { throw 'Document verification failed.' }
