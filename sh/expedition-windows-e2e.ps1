# End to end on a CI desktop: a stand-in window named like the game shows a reward list,
# the real program is started, Alt+E is pressed and its log and screen are checked.
param([Parameter(Mandatory)][string]$App, [ValidateSet('en', 'ru')][string]$Client = 'en')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Win {
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr window);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string name, string title);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint x, uint y, uint data, UIntPtr extra);
}
'@
function Wait-Seconds($seconds) {
  $until = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $until) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 50 }
}
$log = Join-Path $env:LOCALAPPDATA 'Expedition\logs\scan.log'
Remove-Item $log -ErrorAction SilentlyContinue

$game = New-Object System.Windows.Forms.Form
$game.Text = 'Path of Exile 2'
$game.BackColor = [System.Drawing.Color]::FromArgb(20, 16, 12)
$game.ClientSize = New-Object System.Drawing.Size(900, 600)
$game.StartPosition = 'Manual'
$game.Location = New-Object System.Drawing.Point(20, 20)
$y = 40
$list = if ($Client -eq 'ru') {
  # No title: the rows alone must be enough.
  'Сфера царей (3)', 'Сфера хаоса (1)', 'Божественная сфера (1)', 'Сфера возвышения (2)'
} else {
  'Runeshape Combinations', '3x Regal Orb', '1x Chaos Orb', '1x Divine Orb', '2x Exalted Orb'
}
foreach ($text in $list) {
  $label = New-Object System.Windows.Forms.Label
  $label.Text = $text
  $label.Font = New-Object System.Drawing.Font('Segoe UI', 18)
  $label.ForeColor = [System.Drawing.Color]::FromArgb(220, 205, 170)
  $label.AutoSize = $true
  $label.Location = New-Object System.Drawing.Point(80, $y)
  $game.Controls.Add($label)
  $y += 70
}
$game.Show()

$program = Start-Process -FilePath $App -PassThru
try {
  # The window arms the hotkey and the first price download takes a moment.
  Wait-Seconds 15
  $game.TopMost = $true
  # Only a real click reliably takes the focus from the program that was just started.
  $inside = $game.PointToScreen((New-Object System.Drawing.Point(600, 500)))
  [void][Win]::SetCursorPos($inside.X, $inside.Y)
  [Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
  [Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
  Wait-Seconds 1
  Write-Output "game is focused: $([Win]::GetForegroundWindow() -eq $game.Handle)"
  # On a cold runner the window may not have armed the hotkey yet: press until it answers.
  foreach ($attempt in 1..4) {
    [Win]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
    [Win]::keybd_event(0x45, 0, 0, [UIntPtr]::Zero)
    [Win]::keybd_event(0x45, 0, 2, [UIntPtr]::Zero)
    [Win]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
    Wait-Seconds 4
    if (Test-Path $log) { break }
  }
  Wait-Seconds 4

  # A plain $null would reach the API as an empty class name.
  $overlay = [Win]::FindWindow([NullString]::Value, 'Экспедиция · цены')
  $shown = $overlay -ne [IntPtr]::Zero -and [Win]::IsWindowVisible($overlay)
  if (-not (Test-Path $log)) { throw 'Alt+E left no scan log' }
  $text = Get-Content $log -Raw -Encoding utf8
  Write-Output $text
  Write-Output "overlay visible: $shown"
  if ($text -notmatch '4 строк наград') { throw 'Rewards were not read and priced' }
  if (-not $shown) { throw 'Price overlay is not on screen while the list is open' }
  if ($text -match 'цены убраны') { throw 'Prices left while the list was still open' }

  # Closing the list removes the prices.
  $game.Controls.Clear()
  Wait-Seconds 6
  if ([Win]::IsWindowVisible($overlay)) { throw 'Prices stayed after the list closed' }
  Write-Output 'e2e passed'
}
finally {
  $out = New-Item -ItemType Directory -Force (Join-Path $PWD "e2e-$Client")
  Copy-Item (Join-Path (Split-Path $log) '*') -Destination $out -ErrorAction SilentlyContinue
  Stop-Process -Id $program.Id -ErrorAction SilentlyContinue
  $game.Close()
}
