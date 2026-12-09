param([string]$File = "SONiC-orchagent-Training.pptx", [string]$OutDir = "png")
$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$pptx = Join-Path $dir $File
$out = Join-Path $dir $OutDir
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out | Out-Null

$ppt = New-Object -ComObject PowerPoint.Application
try { $ppt.AutomationSecurity = 3 } catch {}
try { $ppt.Visible = 1 } catch {}
try { Unblock-File -Path $pptx } catch {}
$pres = $ppt.Presentations.Open($pptx, $true, $false, $true)
$pres.Export($out, "PNG", 1600, 900)
$pres.Close()
$ppt.Quit()
Write-Output "EXPORT_OK"
