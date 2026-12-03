# Run with Windows PowerShell and an installed English SAPI voice.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$root = Split-Path -Parent $PSScriptRoot
$output = Join-Path $root 'public/assets/audio/voice'
[void][IO.Directory]::CreateDirectory($output)
$source = [IO.File]::ReadAllText((Join-Path $root 'src/ui/AdvisorSystem.tsx'))
$lines = @{orders = 'Orders confirmed, commander.'}
foreach ($match in [regex]::Matches($source, "\['([^']+)','(?:Vane|Kira|Aurelius)','([^']+)'")) {
    $lines[$match.Groups[1].Value] = $match.Groups[2].Value
}
$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    foreach ($line in $lines.GetEnumerator()) {
        $speaker.SetOutputToWaveFile((Join-Path $output ($line.Key + '.wav')))
        $speaker.Speak($line.Value)
        $speaker.SetOutputToNull()
    }
} finally { $speaker.Dispose() }
