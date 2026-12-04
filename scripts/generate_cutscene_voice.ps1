# Run in Windows PowerShell with an installed English SAPI voice.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root 'public/assets/audio/vo/cutscenes'
[void][IO.Directory]::CreateDirectory($output)
Push-Location $root
try {
    $json = node --input-type=module -e "import {crownActs,cinematicCallouts} from './src/data/aethelgard.ts'; console.log(JSON.stringify(Object.fromEntries([...crownActs.map((act,i)=>['crown-'+(i+1),act.lines]),...Object.entries(cinematicCallouts)])));"
    if ($LASTEXITCODE -ne 0) { throw 'Unable to read the cutscene dialogue' }
    $lines = $json | ConvertFrom-Json
    $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
    try {
        $speaker.Rate = 4
        foreach ($entry in $lines.PSObject.Properties) {
            for ($i = 0; $i -lt $entry.Value.Count; $i++) {
                $path = Join-Path $output ($entry.Name + '-' + $i + '.wav')
                $speaker.SetOutputToWaveFile($path)
                $speaker.Speak($entry.Value[$i])
                $speaker.SetOutputToNull()
            }
        }
    } finally {
        $speaker.Dispose()
    }
} finally {
    Pop-Location
}
