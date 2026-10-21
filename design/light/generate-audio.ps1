Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.SelectVoice('Microsoft Heami Desktop')
$voice.Rate = -1
$items = @{
  busstop = '버스정류장'
  bank = '은행'
  hospital = '병원'
  emergency_exit = '비상구'
  no_smoking = '금연'
  men = '남자'
}
foreach ($item in $items.GetEnumerator()) {
  $destination = Join-Path $PSScriptRoot ('assets/' + $item.Key + '.wav')
  if (-not (Test-Path -LiteralPath $destination)) {
    $voice.SetOutputToWaveFile($destination)
    $voice.Speak($item.Value)
    $voice.SetOutputToNull()
  }
}
$voice.Dispose()
