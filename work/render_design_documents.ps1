$ErrorActionPreference = 'Stop'
$taskRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$qaRoot = Join-Path $PSScriptRoot 'Design-Document-QA'
$docs = @(
    @('Blueprint', 'Docs/03-Design/Word/Scour_Application_Design_Blueprint_v2.docx'),
    @('Research', 'Docs/03-Design/Word/Scour_Design_Research_and_Direction_v2.docx'),
    @('Architecture', 'Docs/03-Design/Technical-Background/Word/Scour_System_Architecture_and_Flows.docx'),
    @('API', 'Docs/03-Design/Technical-Background/Word/Scour_Database_and_API_Design.docx')
)
$wordTask = New-Object -ComObject Word.Application
if ($wordTask.Documents.Count -ne 0) { throw 'Renderer did not receive an isolated empty Word instance; refusing to affect open documents.' }
$wordTask.Visible = $false
$wordTask.DisplayAlerts = 0
try {
    foreach ($entry in $docs) {
        $source = Join-Path $taskRoot $entry[1]
        $folder = Join-Path $qaRoot $entry[0]
        New-Item -ItemType Directory -Force -Path $folder | Out-Null
        $pdf = Join-Path $folder 'render.pdf'
        $docTask = $wordTask.Documents.Open($source, $false, $true, $false)
        try {
            $docTask.Repaginate()
            $docTask.ExportAsFixedFormat($pdf, 17)
            Write-Output ($entry[0] + ': native Word PDF export complete')
        } finally {
            $docTask.Close(0)
            [System.Runtime.InteropServices.Marshal]::ReleaseComObject($docTask) | Out-Null
        }
    }
} finally {
    $wordTask.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($wordTask) | Out-Null
}
